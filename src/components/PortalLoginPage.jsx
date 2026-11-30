import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { LANGUAGE_OPTIONS } from "../i18n";
import { signInDemoGoogleUser, signInWithGoogleForRole } from "../utils/firebaseAuth";
import { IconGoogle } from "./Icons";

export default function PortalLoginPage({
  portalRole = "Counter Officer",
  firebaseReady = false,
  suggestedSahayakId = "",
  onAuthSuccess,
  onBackToCitizen
}) {
  const { t, i18n } = useTranslation();
  const isOfficer = portalRole === "Counter Officer";

  const [activeTab, setActiveTab] = useState("signin");
  const [identifier, setIdentifier] = useState(
    isOfficer ? "" : suggestedSahayakId || "SAH-104"
  );
  const [secretPin, setSecretPin] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  function handleLanguageChange(nextCode) {
    i18n.changeLanguage(nextCode);
    try {
      window.localStorage.setItem("jansaarthi_lang", nextCode);
    } catch {
      // Ignore storage error
    }
  }

  function handleCredentialsSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    try {
      if (isOfficer) {
        const cleanEmail = identifier.trim();
        if (!cleanEmail && secretPin.trim() !== "0000") {
          throw new Error("Enter a @*.gov.in / @*.nic.in email (or Department PIN 0000).");
        }
        const user = signInDemoGoogleUser({
          displayName: cleanEmail ? cleanEmail.split("@")[0].replace(/[._-]+/g, " ") : "Tehsildar Verma",
          email: cleanEmail || "officer.tehsil@up.gov.in",
          role: "Counter Officer",
          deptPin: secretPin
        });
        onAuthSuccess(user);
        return;
      }

      const cleanId = identifier.trim().toUpperCase();
      const user = signInDemoGoogleUser({
        displayName: `Kiosk Sahayak (${cleanId || "SAH-104"})`,
        email: `${(cleanId || "sah-104").toLowerCase()}@jansaarthi.local`,
        role: "Kiosk Sahayak",
        sahayakId: cleanId,
        sahayakPin: secretPin
      });
      onAuthSuccess(user);
    } catch (err) {
      setErrorMsg(err?.message || "Verification failed.");
    }
  }

  async function handleGoogleClick() {
    setErrorMsg("");
    setLoading(true);
    try {
      const cleanId = identifier.trim().toUpperCase() || "SAH-104";
      const user = await signInWithGoogleForRole({
        targetRole: portalRole,
        sahayakId: isOfficer ? "" : cleanId,
        sahayakPin: isOfficer ? "" : secretPin,
        deptPin: isOfficer ? secretPin : ""
      });
      onAuthSuccess(user);
    } catch (err) {
      if (err?.message === "FIREBASE_NOT_CONFIGURED") {
        setErrorMsg("Firebase Auth keys are not set on this host. Use Offline Demo Mode below.");
      } else {
        setErrorMsg(err?.message || "Google sign-in popup was cancelled or rejected.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleOfflineDemo() {
    setErrorMsg("");
    try {
      if (isOfficer) {
        const cleanEmail = identifier.trim();
        const user = signInDemoGoogleUser({
          displayName: "Tehsildar Verma",
          email: cleanEmail.endsWith(".gov.in") || cleanEmail.endsWith(".nic.in")
            ? cleanEmail
            : "officer.tehsil@up.gov.in",
          role: "Counter Officer",
          deptPin: "0000"
        });
        onAuthSuccess(user);
        return;
      }

      const cleanId = /^SAH-[A-Z0-9]{2,12}$/i.test(identifier.trim())
        ? identifier.trim().toUpperCase()
        : "SAH-104";
      const user = signInDemoGoogleUser({
        displayName: `Kiosk Sahayak (${cleanId})`,
        email: `${cleanId.toLowerCase()}@jansaarthi.local`,
        role: "Kiosk Sahayak",
        sahayakId: cleanId,
        sahayakPin: "1234"
      });
      onAuthSuccess(user);
    } catch (err) {
      setErrorMsg(err?.message || "Demo sign-in failed.");
    }
  }

  return (
    <div className="portal-auth-page">
      <div className="portal-auth-topbar">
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
      </div>

      <div className="portal-auth-card">
        <div className="portal-emblem" aria-hidden="true">
          <span>JS</span>
        </div>

        <h1 className="portal-auth-title">
          {isOfficer ? t("portal.officerTitle") : t("portal.sahayakTitle")}
        </h1>
        <p className="portal-auth-sub">
          {isOfficer ? t("portal.officerSubtitle") : t("portal.sahayakSubtitle")}
        </p>

        <div className="portal-pill-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "signin"}
            className={`portal-pill-tab ${activeTab === "signin" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("signin");
              setErrorMsg("");
            }}
          >
            {t("portal.tabSignIn")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "access"}
            className={`portal-pill-tab ${activeTab === "access" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("access");
              setErrorMsg("");
            }}
          >
            {t("portal.tabAccessInfo")}
          </button>
        </div>

        {activeTab === "signin" ? (
          <form className="portal-auth-form" onSubmit={handleCredentialsSubmit}>
            <label className="portal-input-wrap">
              <span className="portal-input-icon" aria-hidden="true">
                {isOfficer ? "✉" : "ID"}
              </span>
              <input
                type={isOfficer ? "email" : "text"}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  isOfficer
                    ? "Government email (officer.tehsil@up.gov.in)"
                    : "Unique Sahayak ID (e.g. SAH-104)"
                }
                aria-label={isOfficer ? "Government email address" : "Unique Sahayak ID"}
              />
            </label>

            <label className="portal-input-wrap">
              <span className="portal-input-icon" aria-hidden="true">
                🔒
              </span>
              <input
                type="password"
                value={secretPin}
                onChange={(e) => setSecretPin(e.target.value)}
                placeholder={
                  isOfficer
                    ? "Dept PIN (optional for @*.gov.in, demo: 0000)"
                    : "Sahayak PIN (required without Google, demo: 1234)"
                }
                aria-label={isOfficer ? "Department Verification PIN" : "Sahayak PIN"}
              />
            </label>

            {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

            <button type="submit" className="btn-portal-primary">
              {t("portal.signInBtn")}
            </button>

            <div className="portal-dual-row">
              <button
                type="button"
                className="btn-portal-primary btn-portal-google"
                onClick={handleGoogleClick}
                disabled={loading || !firebaseReady}
              >
                <IconGoogle />
                <span>{loading ? "..." : firebaseReady ? "Google" : "Google (No Key)"}</span>
              </button>
              <button
                type="button"
                className="btn-portal-primary"
                onClick={onBackToCitizen}
              >
                Citizen Portal
              </button>
            </div>

            <button type="button" className="btn-portal-demo" onClick={handleOfflineDemo}>
              {t("portal.offlineDemoBtn")}
            </button>
          </form>
        ) : (
          <div className="portal-info-panel">
            {isOfficer ? (
              <>
                <p className="muted-sm">
                  Counter Officer access requires an official <code>.gov.in</code> or <code>.nic.in</code> Google
                  account (or Department PIN <code>0000</code> for evaluation).
                </p>
                <ul className="portal-rules-list">
                  <li>Only Counter Officers can approve certificates and issue digital sign-offs.</li>
                  <li>Signed-in officers land at <code>/officer/desk</code> with <code>/officer/app</code> and <code>/officer/kiosk</code> routes.</li>
                </ul>
              </>
            ) : (
              <>
                <p className="muted-sm">
                  Kiosk Sahayak helper portal opens under your Unique ID (e.g. <code>/sahayak/SAH-104</code>) whether
                  signing in with PIN (<code>1234</code>) or Google Auth.
                </p>
                <ul className="portal-rules-list">
                  <li>Sahayaks verify physical IDs and route citizens to counter numbers.</li>
                  <li>Certificate approvals stay locked exclusively to verified Counter Officers.</li>
                </ul>
              </>
            )}
            <button type="button" className="btn-portal-primary" onClick={() => setActiveTab("signin")}>
              {t("portal.backToForm")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
