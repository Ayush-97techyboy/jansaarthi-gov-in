import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import AuthModal from "./components/AuthModal";
import CitizenIntake from "./components/CitizenIntake";
import DashboardHome from "./components/DashboardHome";
import DeskPortal from "./components/DeskPortal";
import PdfSlipDownload from "./components/PdfSlipDownload";
import PortalLoginPage from "./components/PortalLoginPage";
import {
  IconDashboard,
  IconDesk,
  IconGoogle,
  IconKiosk,
  IconLogout,
  IconMenu,
  IconMic
} from "./components/Icons";
import { LANGUAGE_OPTIONS } from "./i18n";
import { loadStore, resetDemoStoreAsync, syncStateFromApi } from "./store/janSaarthiStore";
import {
  isFirebaseConfigured,
  loadRuntimeAuthConfig,
  logoutAuthUser,
  subscribeToAuth
} from "./utils/firebaseAuth";
import { buildPortalPath, parsePortalPath } from "./utils/routes";

const NAV_ITEMS = [
  { id: "dashboard", labelKey: "nav.dashboard", icon: IconDashboard },
  { id: "app", labelKey: "nav.app", icon: IconMic },
  { id: "kiosk", labelKey: "nav.kiosk", icon: IconKiosk },
  { id: "desk", labelKey: "nav.desk", icon: IconDesk }
];

export default function App() {
  const { t, i18n } = useTranslation();
  const [routeState, setRouteState] = useState(() => parsePortalPath(window.location.pathname));
  const [store, setStore] = useState(() => loadStore());
  const [apiConnected, setApiConnected] = useState(false);
  const [prefillToken, setPrefillToken] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [firebaseReady, setFirebaseReady] = useState(() => isFirebaseConfigured());

  const hasExternalVoiceKey = Boolean(import.meta.env.VITE_VOICE_API_KEY);

  // Canonicalize "/" -> "/citizen" (or "/citizen/<id>" once signed in)
  useEffect(() => {
    const parsed = parsePortalPath(window.location.pathname);
    if (window.location.pathname === "/") {
      const target = buildPortalPath({ portal: "citizen", section: "dashboard", user: authUser });
      window.history.replaceState({}, "", target);
      setRouteState(parsePortalPath(target));
    } else if (
      parsed.portal === "citizen" &&
      authUser?.role === "Citizen" &&
      authUser?.loginId &&
      !parsed.urlId
    ) {
      const target = buildPortalPath({ portal: "citizen", section: parsed.section, user: authUser });
      window.history.replaceState({}, "", target);
      setRouteState(parsePortalPath(target));
    } else if (
      parsed.portal === "sahayak" &&
      authUser?.role === "Kiosk Sahayak" &&
      authUser?.sahayakId &&
      parsed.urlId !== authUser.sahayakId
    ) {
      const target = buildPortalPath({ portal: "sahayak", section: parsed.section, user: authUser });
      window.history.replaceState({}, "", target);
      setRouteState(parsePortalPath(target));
    }
  }, [authUser]);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    loadRuntimeAuthConfig().then((ready) => {
      if (!active) return;
      setFirebaseReady(ready);
      unsubscribe = subscribeToAuth(setAuthUser);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    let timerId;
    const pull = async () => {
      const res = await syncStateFromApi();
      if (!active) return;
      setApiConnected(res.connected);
      setStore(res.state);
      timerId = setTimeout(pull, res.connected ? 3000 : 15000);
    };
    pull();
    return () => {
      active = false;
      clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRouteState(parsePortalPath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function navigatePortal(nextPortal, nextSection = "dashboard", userOverride = authUser, search = "") {
    const path = buildPortalPath({ portal: nextPortal, section: nextSection, user: userOverride });
    const fullUrl = search ? `${path}${search}` : path;
    if (`${window.location.pathname}${window.location.search}` !== fullUrl) {
      window.history.pushState({}, "", fullUrl);
    }
    setRouteState(parsePortalPath(path));

    const mobileMenu = document.getElementById("mobile-nav-menu");
    if (mobileMenu && typeof mobileMenu.hidePopover === "function" && mobileMenu.matches(":popover-open")) {
      mobileMenu.hidePopover();
    }
  }

  function navigate(nextSection) {
    navigatePortal(routeState.portal === "pdf" ? "citizen" : routeState.portal, nextSection, authUser);
  }

  function handleCitizenAuthSuccess(signedInUser) {
    setAuthUser(signedInUser);
    navigatePortal("citizen", routeState.section === "pdf" ? "dashboard" : routeState.section, signedInUser);
  }

  function handleStaffAuthSuccess(targetPortal, signedInUser) {
    setAuthUser(signedInUser);
    const defaultSection =
      targetPortal === "officer"
        ? routeState.section === "dashboard"
          ? "desk"
          : routeState.section
        : routeState.section;
    navigatePortal(targetPortal, defaultSection, signedInUser);
  }

  function handleLanguageChange(nextCode) {
    i18n.changeLanguage(nextCode);
    try {
      window.localStorage.setItem("jansaarthi_lang", nextCode);
    } catch {
      // Ignore storage error
    }
  }

  async function handleLogout() {
    await logoutAuthUser();
    setAuthUser(null);
    if (routeState.portal === "officer") {
      navigatePortal("officer", "dashboard", null);
    } else if (routeState.portal === "sahayak") {
      navigatePortal("sahayak", "dashboard", null);
    } else {
      navigatePortal("citizen", "dashboard", null);
    }
  }

  // Standalone QR PDF Download route — never opens mobile session
  if (routeState.portal === "pdf") {
    return (
      <PdfSlipDownload
        store={store}
        onBackToCitizen={() => navigatePortal("citizen", "dashboard", authUser)}
      />
    );
  }

  // Dedicated Edwid-style login screens for Officer & Sahayak routes
  if (routeState.portal === "officer" && authUser?.role !== "Counter Officer") {
    return (
      <PortalLoginPage
        portalRole="Counter Officer"
        firebaseReady={firebaseReady}
        onAuthSuccess={(u) => handleStaffAuthSuccess("officer", u)}
        onBackToCitizen={() => navigatePortal("citizen", "dashboard", authUser)}
      />
    );
  }

  if (routeState.portal === "sahayak" && authUser?.role !== "Kiosk Sahayak") {
    return (
      <PortalLoginPage
        portalRole="Kiosk Sahayak"
        firebaseReady={firebaseReady}
        suggestedSahayakId={routeState.urlId}
        onAuthSuccess={(u) => handleStaffAuthSuccess("sahayak", u)}
        onBackToCitizen={() => navigatePortal("citizen", "dashboard", authUser)}
      />
    );
  }

  // Role isolation per portal route
  const portalUser =
    routeState.portal === "officer"
      ? authUser
      : routeState.portal === "sahayak"
      ? authUser
      : authUser?.role === "Citizen"
      ? authUser
      : null;

  const initials = (portalUser?.displayName || "G")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const currentNav = NAV_ITEMS.find((i) => i.id === routeState.section);

  function renderNavItems(onSelect) {
    return (
      <ul className="sidebar-nav-list">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = routeState.section === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`sidebar-nav-item ${isActive ? "active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelect(item.id)}
              >
                <span className="nav-indicator" aria-hidden="true" />
                <Icon />
                <span>{t(item.labelKey)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="app-shell-grid">
      <aside className="sidebar" aria-label="Workspace navigation">
        <div className="sidebar-brand">
          <span className="brand-dot" aria-hidden="true" />
          <div>
            <strong className="brand-name">{t("brandName")}</strong>
            <span className="brand-sub">jansaarthi.gov.in</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          {renderNavItems(navigate)}
        </nav>

        <div className="sidebar-footer">
          <div className="status-stack">
            <span className={`status-dot-pill ${apiConnected ? "online" : "offline"}`}>
              {apiConnected ? "API Sync Online" : "Offline Local Mode"}
            </span>
            <span className="status-dot-pill neutral">
              {firebaseReady ? "Firebase Auth Ready" : "Firebase Key Not Set"}
            </span>
          </div>

          {portalUser ? (
            <div className="account-card">
              <div className="account-row">
                {portalUser.photoURL ? (
                  <img className="avatar-img" src={portalUser.photoURL} alt={portalUser.displayName} />
                ) : (
                  <span className="avatar-fallback" aria-hidden="true">
                    {initials}
                  </span>
                )}
                <div className="account-meta">
                  <strong className="account-name">{portalUser.displayName}</strong>
                  <span className="account-email">{portalUser.email}</span>
                </div>
              </div>
              <div className="account-role-row">
                <span className="role-pill">
                  {portalUser.role}
                  {portalUser.sahayakId ? ` · ${portalUser.sahayakId}` : ""}
                </span>
                <button type="button" className="btn btn-dark-ghost btn-sm" onClick={handleLogout}>
                  <IconLogout className="btn-icon" />
                  <span>{t("auth.logout")}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="sidebar-auth-stack">
              <button type="button" className="btn btn-google-sidebar" onClick={() => setAuthModalOpen(true)}>
                <IconGoogle />
                <span>{t("auth.tabCitizen")}</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="workspace-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-button"
              popovertarget="mobile-nav-menu"
              popovertargetaction="toggle"
              aria-controls="mobile-nav-menu"
            >
              <IconMenu />
              <span>Menu</span>
            </button>

            <div id="mobile-nav-menu" className="mobile-nav-popover" popover="auto">
              <nav aria-label="Mobile navigation">{renderNavItems(navigate)}</nav>
            </div>

            <span className="topbar-route-title">
              {currentNav ? t(currentNav.labelKey) : t("nav.dashboard")}
            </span>
          </div>

          <div className="topbar-right">
            <label className="lang-picker">
              <span className="sr-only">Language</span>
              <select
                className="lang-select"
                aria-label="Select language"
                value={i18n.language}
                onChange={(e) => handleLanguageChange(e.target.value)}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <span className="env-pill">
              {hasExternalVoiceKey ? "External Voice API Active" : "Web Speech Mode"}
            </span>

            {portalUser ? (
              <div className="topbar-user">
                <span className="topbar-user-name">
                  {portalUser.displayName} ({portalUser.role}
                  {portalUser.sahayakId ? ` · ${portalUser.sahayakId}` : ""})
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                  {t("auth.logout")}
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setAuthModalOpen(true)}>
                {t("auth.tabCitizen")}
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={async () => setStore(await resetDemoStoreAsync())}
            >
              {t("dash.resetDemo")}
            </button>
          </div>
        </header>

        <main className="main-content">
          {routeState.section === "dashboard" && (
            <DashboardHome
              store={store}
              setStore={setStore}
              user={portalUser}
              apiConnected={apiConnected}
              hasExternalVoiceKey={hasExternalVoiceKey}
              firebaseReady={firebaseReady}
              onNavigate={navigate}
              onOpenDeskWithToken={(token) => {
                setPrefillToken(token);
                navigate("desk");
              }}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {routeState.section === "desk" && (
            <DeskPortal
              store={store}
              setStore={setStore}
              prefillToken={prefillToken}
              user={portalUser}
              onOpenPdf={(token, session) => {
                navigatePortal(
                  "pdf",
                  "pdf",
                  authUser,
                  `?token=${encodeURIComponent(token)}&session=${encodeURIComponent(session)}&download=0`
                );
              }}
            />
          )}

          {(routeState.section === "app" || routeState.section === "kiosk") && (
            <CitizenIntake
              mode={routeState.section}
              store={store}
              setStore={setStore}
              user={portalUser}
              onOpenDeskWithToken={(token) => {
                setPrefillToken(token);
                navigate("desk");
              }}
            />
          )}
        </main>
      </div>

      <AuthModal
        open={authModalOpen}
        firebaseReady={firebaseReady}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleCitizenAuthSuccess}
      />
    </div>
  );
}
