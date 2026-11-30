import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SERVICES } from "../data/services";
import {
  assignCounterBySahayakAsync,
  releaseEditLockAsync,
  updateApplicationStatusAsync
} from "../store/janSaarthiStore";
import { isFirebaseConfigured } from "../utils/firebaseAuth";
import { downloadApplicationPdf } from "../utils/pdfSlip";

const PIPELINE_STAGES = [
  { id: "DRAFT", label: "Voice Draft" },
  { id: "SUBMITTED", label: "Submitted" },
  { id: "UNDER_REVIEW", label: "Under Review" },
  { id: "APPROVED", label: "Approved" }
];

const FIELD_LABELS = {
  village: "Village / Location",
  annualIncome: "Annual Income (INR)",
  purpose: "Purpose",
  yearsOfStay: "Years at Address",
  familyMembers: "Family Members",
  childName: "Child's Full Name",
  relation: "Applicant Relation"
};

function formatFieldLabel(key) {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return String(key || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}

function inferChannel(app) {
  const firstActor = (app.auditTrail?.[0]?.actor || "").toLowerCase();
  if (firstActor.includes("android")) return "Android App";
  if (firstActor.includes("kiosk")) return "Lobby Kiosk";
  return "Citizen Web App";
}

function formatWaitAge(createdAt, status) {
  if (status === "APPROVED") return { text: "Completed", level: "ok" };
  const mins = Math.max(1, Math.round((Date.now() - (createdAt || Date.now())) / 60000));
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return { text: `${hrs}h ${rem}m wait`, level: hrs >= 1 ? "warn" : "ok" };
  }
  return { text: `${mins}m wait`, level: "ok" };
}

function resolveAuthenticatedRole(user) {
  if (!user) return "Citizen";
  if (user.role === "Counter Officer") return "Counter Officer";
  if (user.role === "Kiosk Sahayak") return "Kiosk Sahayak";
  return "Citizen";
}

export default function DashboardHome({
  store,
  setStore,
  user,
  apiConnected,
  hasExternalVoiceKey,
  firebaseReady,
  onNavigate,
  onOpenDeskWithToken,
  onOpenAuth
}) {
  const { t } = useTranslation();
  const activeRole = resolveAuthenticatedRole(user);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState(null);
  const [channelFilter, setChannelFilter] = useState(null);
  const [selectedAppKey, setSelectedAppKey] = useState(null);
  const [triageMessage, setTriageMessage] = useState("");
  const [triageError, setTriageError] = useState("");
  const [copiedToken, setCopiedToken] = useState(null);

  const [sahayakIdInput, setSahayakIdInput] = useState(user?.sahayakId || "SAH-104");
  const [sahayakPinInput, setSahayakPinInput] = useState("");
  const [sahayakCounter, setSahayakCounter] = useState("Counter 2");

  useEffect(() => {
    if (user?.sahayakId) {
      setSahayakIdInput(user.sahayakId);
    }
  }, [user?.sahayakId]);

  const applications = useMemo(
    () =>
      Object.values(store.applications || {})
        .map((app) => ({ ...app, channel: inferChannel(app) }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
    [store.applications]
  );

  const citizenOwnedApps = useMemo(() => {
    if (!user || activeRole !== "Citizen") return [];
    const userLogin = String(user.loginId || "").toLowerCase();
    const userEmail = String(user.email || "").toLowerCase();
    return applications.filter((app) => {
      const appLogin = String(app.ownerLoginId || "").toLowerCase();
      const appEmail = String(app.ownerEmail || "").toLowerCase();
      if (userLogin && appLogin && appLogin === userLogin) return true;
      if (userEmail && appEmail && appEmail === userEmail) return true;
      return false;
    });
  }, [applications, activeRole, user]);

  const activeLocks = useMemo(() => {
    const now = Date.now();
    return Object.entries(store.editLocks || {}).filter(([, lock]) => lock && lock.expiresAt > now);
  }, [store.editLocks]);

  useEffect(() => {
    if (applications.length === 0) {
      setSelectedAppKey(null);
      return;
    }
    if (!selectedAppKey || !store.applications?.[selectedAppKey]) {
      const firstPending = applications.find((a) => a.status !== "APPROVED") || applications[0];
      setSelectedAppKey(firstPending.key);
    }
  }, [applications, selectedAppKey, store.applications]);

  const metrics = useMemo(() => {
    const total = applications.length;
    const pending = applications.filter((a) => a.status === "SUBMITTED" || a.status === "UNDER_REVIEW").length;
    const approved = applications.filter((a) => a.status === "APPROVED").length;
    const sahayakCount = applications.filter((a) =>
      (a.verificationMethod || "").toLowerCase().includes("sahayak")
    ).length;
    const disposalPct = total > 0 ? Math.round((approved / total) * 100) : 0;
    return {
      total,
      pending,
      approved,
      sahayakCount,
      disposalPct,
      activeLocks: activeLocks.length
    };
  }, [applications, activeLocks]);

  const departmentStats = useMemo(() => {
    const map = {};
    for (const app of applications) {
      const dept = app.department || "General Civic";
      if (!map[dept]) {
        map[dept] = { name: dept, total: 0, pending: 0 };
      }
      map[dept].total += 1;
      if (app.status !== "APPROVED") {
        map[dept].pending += 1;
      }
    }
    return Object.values(map).sort((a, b) => b.pending - a.pending || b.total - a.total);
  }, [applications]);

  const channelStats = useMemo(() => {
    const channels = ["Lobby Kiosk", "Citizen Web App", "Android App"];
    return channels.map((ch) => ({
      name: ch,
      count: applications.filter((a) => a.channel === ch).length
    }));
  }, [applications]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== "ALL" && app.status !== statusFilter) return false;
      if (deptFilter && app.department !== deptFilter) return false;
      if (channelFilter && app.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        app.applicantName?.toLowerCase().includes(q) ||
        app.serviceName?.toLowerCase().includes(q) ||
        app.token?.includes(q) ||
        app.repCode?.toLowerCase().includes(q) ||
        app.department?.toLowerCase().includes(q)
      );
    });
  }, [applications, searchQuery, statusFilter, deptFilter, channelFilter]);

  const inspectedApp = useMemo(
    () => applications.find((a) => a.key === selectedAppKey) || filteredApps[0] || null,
    [applications, filteredApps, selectedAppKey]
  );

  useEffect(() => {
    if (inspectedApp?.counter) {
      setSahayakCounter(inspectedApp.counter);
    }
  }, [inspectedApp?.key, inspectedApp?.counter]);

  const inspectedLock = useMemo(() => {
    if (!inspectedApp) return null;
    const found = activeLocks.find(([k]) => k === inspectedApp.key);
    return found ? found[1] : null;
  }, [inspectedApp, activeLocks]);

  const recentAudit = useMemo(() => {
    const items = [];
    for (const app of applications) {
      for (const entry of app.auditTrail || []) {
        items.push({
          ...entry,
          token: app.token,
          serviceName: app.serviceName,
          applicantName: app.applicantName
        });
      }
    }
    return items.slice(-8).reverse();
  }, [applications]);

  async function handleReleaseLock(key, holder) {
    const nextState = await releaseEditLockAsync(store, key, holder);
    setStore(nextState);
    setTriageMessage(`Released active edit lock held by ${holder}.`);
  }

  async function handleInlineTriage(app, nextStatus, note) {
    setTriageError("");
    setTriageMessage("");
    const actor = user ? `Counter Officer (${user.displayName})` : `Counter Officer (${app.counter})`;
    const res = await updateApplicationStatusAsync(store, app.key, nextStatus, actor, note, activeRole);
    setStore(res.state);
    if (!res.ok) {
      setTriageError(res.error);
      return;
    }
    setTriageMessage(`Updated Token #${app.token} (${app.applicantName}) to ${nextStatus}.`);
  }

  async function handleSahayakRouteCounter(app) {
    setTriageError("");
    setTriageMessage("");
    const res = await assignCounterBySahayakAsync(store, {
      key: app.key,
      counter: sahayakCounter,
      sahayakId: sahayakIdInput,
      sahayakPin: sahayakPinInput
    });
    setStore(res.state);
    if (!res.ok) {
      setTriageError(res.error);
      return;
    }
    setSahayakPinInput("");
    setTriageMessage(
      `Sahayak ${sahayakIdInput.trim().toUpperCase()} approved counter routing for Token #${app.token} -> ${sahayakCounter}.`
    );
  }

  function handleCopyCode(code) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedToken(code);
    setTimeout(() => setCopiedToken(null), 1800);
  }

  const maxDeptCount = Math.max(1, ...departmentStats.map((d) => d.total));
  const maxChannelCount = Math.max(1, ...channelStats.map((c) => c.count));

  if (activeRole === "Citizen") {
    return (
      <div className="dashboard-view">
        <section className="dash-header-card">
          <div className="dash-header-copy">
            <h1 className="dash-title">
              {user ? t("dash.citizenWelcome", { name: user.displayName }) : t("dash.citizenHeading")}
            </h1>
            <p className="muted">{t("dash.citizenSub")}</p>
          </div>

          <div className="dash-header-controls">
            <div className="dash-actions">
              <button type="button" className="btn btn-primary" onClick={() => onNavigate("app")}>
                {t("dash.newVoiceIntake")}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate("kiosk")}>
                {t("dash.launchKiosk")}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onNavigate("desk")}>
                {t("dash.openDesk")}
              </button>
              {!user && (
                <button type="button" className="btn btn-ghost" onClick={onOpenAuth}>
                  {t("auth.tabCitizen")}
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="panel" aria-label="How JanSaarthi works">
          <div className="panel-header compact-header">
            <div>
              <h2 className="section-title">How JanSaarthi Works</h2>
              <p className="muted-sm">
                Apply in your language, get counter approval from a Kiosk Sahayak, and print via QR PDF or Desk OTP.
              </p>
            </div>
          </div>
          <div className="overview-steps-grid">
            <div className="overview-step-card">
              <span className="overview-step-num">1</span>
              <strong>Apply via Voice App or Lobby Kiosk</strong>
              <p className="muted-sm">
                Speak in English, Hindi, Tamil, Telugu, or Marathi. No manual form typing needed.
              </p>
            </div>
            <div className="overview-step-card">
              <span className="overview-step-num">2</span>
              <strong>Kiosk Sahayak Approves Counter</strong>
              <p className="muted-sm">
                For kiosk visitors, a Kiosk Sahayak verifies physical ID and approves your assigned Counter Number.
              </p>
            </div>
            <div className="overview-step-card">
              <span className="overview-step-num">3</span>
              <strong>Download PDF Receipt via QR / Mobile</strong>
              <p className="muted-sm">
                Take a printout using your 6-digit Desk OTP or scan the QR code to download a read-only PDF slip.
              </p>
            </div>
          </div>
        </section>

        <section className="panel" aria-label="Personal certificate wallet">
          <div className="panel-header">
            <div>
              <h2 className="section-title">{t("dash.walletTitle")}</h2>
              <p className="muted-sm">
                {user
                  ? "Showing only the certificate applications you have applied for under your Citizen account."
                  : "Sign in as Citizen to view only your submitted applications. Nothing is shown before login."}
              </p>
            </div>
            {user ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("app")}>
                {t("dash.applyNew")}
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                {t("auth.tabCitizen")}
              </button>
            )}
          </div>

          {!user ? (
            <div className="empty-wallet-card">
              <strong>No Application Data Shown Without Login</strong>
              <p className="muted-sm">
                Citizen records remain private. Sign in with Citizen Login to track certificates you have applied
                for, or apply at a Lobby Kiosk and receive a printable token and QR PDF slip directly.
              </p>
              <div className="btn-row">
                <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                  {t("auth.tabCitizen")}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate("kiosk")}>
                  {t("dash.launchKiosk")}
                </button>
              </div>
            </div>
          ) : citizenOwnedApps.length === 0 ? (
            <div className="empty-wallet-card">
              <strong>No Applications Applied Yet</strong>
              <p className="muted-sm">
                You have not applied for any certificate under <strong>{user.email}</strong> yet. Submit an
                application via Voice App or Kiosk to see your live status, assigned counter, and PDF slip here.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("app")}>
                {t("dash.applyNew")}
              </button>
            </div>
          ) : (
            <div className="wallet-grid">
              {citizenOwnedApps.map((app) => {
                const stageIdx = Math.max(
                  1,
                  PIPELINE_STAGES.findIndex((s) => s.id === app.status)
                );
                return (
                  <article key={app.key} className="wallet-card">
                    <div className="wallet-top">
                      <div>
                        <span className="wallet-dept">
                          {app.department} · {app.counter}
                          {app.assignedBySahayak ? ` (Counter approved by ${app.assignedBySahayak})` : ""}
                        </span>
                        <h3 className="wallet-title">{app.serviceName}</h3>
                        <p className="muted-sm">
                          {app.applicantName} ({app.maskedAadhaar}) · {app.channel}
                        </p>
                      </div>
                      <span className={`status-badge status-${(app.status || "SUBMITTED").toLowerCase()}`}>
                        {app.status}
                      </span>
                    </div>

                    <div className="pipeline-track" aria-label="Application progress">
                      {PIPELINE_STAGES.map((stage, idx) => (
                        <div
                          key={stage.id}
                          className={`pipeline-step ${
                            idx < stageIdx ? "done" : idx === stageIdx ? "current" : ""
                          }`}
                        >
                          <span className="pipeline-dot" aria-hidden="true" />
                          <span>{stage.label}</span>
                        </div>
                      ))}
                    </div>

                    <div className="wallet-codes">
                      <div className="code-pill">
                        <span className="muted-sm">Desk OTP</span>
                        <strong className="tabular">#{app.token}</strong>
                      </div>
                      <div className="code-pill">
                        <span className="muted-sm">Family / Rep Code</span>
                        <strong className="tabular">{app.repCode}</strong>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleCopyCode(app.repCode)}
                      >
                        {copiedToken === app.repCode ? t("dash.copied") : t("dash.copyRep")}
                      </button>
                    </div>

                    <div className="wallet-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => downloadApplicationPdf(app)}
                      >
                        Download PDF Slip
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onOpenDeskWithToken(app.token)}
                      >
                        {t("dash.openPrintQr")}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel" aria-label="Available citizen services">
          <div className="panel-header compact-header">
            <div>
              <h2 className="section-title">Available Civic Certificate Services</h2>
              <p className="muted-sm">Select any service to apply via Citizen Voice App or Lobby Kiosk.</p>
            </div>
          </div>
          <div className="services-catalog-grid">
            {SERVICES.map((svc) => (
              <div key={svc.id} className="service-catalog-card">
                <div className="service-catalog-head">
                  <span className="service-catalog-icon" aria-hidden="true">
                    {svc.icon}
                  </span>
                  <div>
                    <strong>{svc.name}</strong>
                    <div className="muted-sm">{svc.hindiName}</div>
                    <div className="muted-sm">
                      {svc.department} · {svc.counter}
                    </div>
                  </div>
                </div>
                <div className="btn-row">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("app")}>
                    Apply via Voice
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate("kiosk")}>
                    Kiosk
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="dashboard-view">
      <section className="dash-header-card">
        <div className="dash-header-copy">
          <h1 className="dash-title">
            {user ? t("dash.citizenWelcome", { name: user.displayName }) : t("dash.citizenHeading")}
          </h1>
          <p className="muted">
            {activeRole === "Kiosk Sahayak" ? t("dash.sahayakSub") : t("dash.officerSub")}
          </p>
        </div>

        <div className="dash-header-controls">
          <div className="dash-actions">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate("app")}>
              {t("dash.newVoiceIntake")}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate("kiosk")}>
              {t("dash.launchKiosk")}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate("desk")}>
              {t("dash.openDesk")}
            </button>
          </div>
        </div>
      </section>

      {activeRole === "Counter Officer" && (
        <>
          <section className="metrics-grid" aria-label="Operations summary">
            <div className="metric-card">
              <span className="metric-label">{t("dash.metricTotal")}</span>
              <strong className="metric-value tabular">{metrics.total}</strong>
              <span className="metric-sub">Deduplicated via (aadhaar_hash, service)</span>
            </div>
            <div className="metric-card">
              <span className="metric-label">{t("dash.metricPending")}</span>
              <strong className="metric-value tabular">{metrics.pending}</strong>
              <span className="metric-sub">Submitted &amp; Under Review queues</span>
            </div>
            <div className="metric-card">
              <span className="metric-label">{t("dash.metricDisposal")}</span>
              <strong className="metric-value tabular">{metrics.disposalPct}%</strong>
              <span className="metric-sub">
                {metrics.approved} of {metrics.total} approved
              </span>
            </div>
            <div className="metric-card">
              <span className="metric-label">{t("dash.metricLocks")}</span>
              <strong className="metric-value tabular">{metrics.activeLocks}</strong>
              <span className="metric-sub">Prevents same-day counter collisions</span>
            </div>
          </section>

          <section className="telemetry-grid" aria-label="Department and channel telemetry">
            <div className="panel">
              <div className="panel-header compact-header">
                <div>
                  <h2 className="section-title">{t("dash.deptTitle")}</h2>
                  <p className="muted-sm">Click any department bar to cross-filter the queue below.</p>
                </div>
                {deptFilter && (
                  <button type="button" className="chip-btn active-chip" onClick={() => setDeptFilter(null)}>
                    Clear Dept Filter ×
                  </button>
                )}
              </div>

              <div className="telemetry-list">
                {departmentStats.map((dept) => {
                  const isSelected = deptFilter === dept.name;
                  const widthPct = Math.max(12, Math.round((dept.total / maxDeptCount) * 100));
                  return (
                    <button
                      key={dept.name}
                      type="button"
                      className={`telemetry-row ${isSelected ? "selected" : ""}`}
                      onClick={() => setDeptFilter(isSelected ? null : dept.name)}
                    >
                      <div className="telemetry-row-top">
                        <span className="telemetry-name">{dept.name}</span>
                        <span className="telemetry-stats tabular">
                          {dept.pending} pending / {dept.total} total
                        </span>
                      </div>
                      <div className="telemetry-bar-track">
                        <div className="telemetry-bar-fill dept-fill" style={{ width: `${widthPct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header compact-header">
                <div>
                  <h2 className="section-title">{t("dash.channelTitle")}</h2>
                  <p className="muted-sm">Live submissions across Kiosk, Web App, and Android Studio client.</p>
                </div>
                {channelFilter && (
                  <button type="button" className="chip-btn active-chip" onClick={() => setChannelFilter(null)}>
                    Clear Channel ×
                  </button>
                )}
              </div>

              <div className="telemetry-list">
                {channelStats.map((ch) => {
                  const isSelected = channelFilter === ch.name;
                  const widthPct = ch.count === 0 ? 4 : Math.max(14, Math.round((ch.count / maxChannelCount) * 100));
                  return (
                    <button
                      key={ch.name}
                      type="button"
                      className={`telemetry-row ${isSelected ? "selected" : ""}`}
                      onClick={() => setChannelFilter(isSelected ? null : ch.name)}
                    >
                      <div className="telemetry-row-top">
                        <span className="telemetry-name">{ch.name}</span>
                        <span className="telemetry-stats tabular">
                          {ch.count} {ch.count === 1 ? "submission" : "submissions"}
                        </span>
                      </div>
                      <div className="telemetry-bar-track">
                        <div className="telemetry-bar-fill channel-fill" style={{ width: `${widthPct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      <section className={`queue-workspace-grid ${inspectedApp ? "with-inspector" : ""}`}>
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="section-title">{t("dash.queueTitle")}</h2>
              <p className="muted-sm">{t("dash.queueSub")}</p>
            </div>
            <div className="table-controls">
              <input
                type="search"
                className="queue-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("dash.searchPlaceholder")}
                aria-label="Search applications"
              />
              <div className="filter-pills" role="group" aria-label="Filter by status">
                {["ALL", "SUBMITTED", "UNDER_REVIEW", "APPROVED"].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`chip-btn ${statusFilter === status ? "active-chip" : ""}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(deptFilter || channelFilter) && (
            <div className="active-filters-bar">
              <span className="muted-sm">Active cross-filters:</span>
              {deptFilter && (
                <button type="button" className="chip-btn active-chip" onClick={() => setDeptFilter(null)}>
                  Dept: {deptFilter} ×
                </button>
              )}
              {channelFilter && (
                <button type="button" className="chip-btn active-chip" onClick={() => setChannelFilter(null)}>
                  Channel: {channelFilter} ×
                </button>
              )}
            </div>
          )}

          {triageMessage && <div className="alert alert-info">{triageMessage}</div>}
          {triageError && <div className="alert alert-error">{triageError}</div>}

          <div tabIndex={0} role="region" aria-labelledby="apps-table-caption" className="table-wrapper">
            <table className="apps-table">
              <caption id="apps-table-caption" className="sr-only">
                Active JanSaarthi citizen applications across mobile app, lobby kiosk, and desk portal
              </caption>
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Service &amp; Channel</th>
                  <th>Token</th>
                  <th>SLA / Wait</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredApps.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-cell">
                      No applications match your current filter. Start a voice application or clear filters.
                    </td>
                  </tr>
                ) : (
                  filteredApps.map((app) => {
                    const sla = formatWaitAge(app.createdAt, app.status);
                    const isSelected = inspectedApp?.key === app.key;
                    return (
                      <tr
                        key={app.key}
                        className={`queue-row ${isSelected ? "selected-row" : ""}`}
                        onClick={() => setSelectedAppKey(app.key)}
                      >
                        <th>
                          <div className="cell-primary">{app.applicantName}</div>
                          <div className="muted-sm masked-aadhaar tabular">{app.maskedAadhaar}</div>
                        </th>
                        <td>
                          <div>{app.serviceName}</div>
                          <div className="muted-sm">
                            {app.counter} · {app.channel}
                          </div>
                        </td>
                        <td className="tabular">
                          <code>#{app.token}</code>
                        </td>
                        <td>
                          <span className={`sla-chip sla-${sla.level} tabular`}>{sla.text}</span>
                        </td>
                        <td>
                          <span className={`status-badge status-${(app.status || "SUBMITTED").toLowerCase()}`}>
                            {app.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAppKey(app.key);
                            }}
                          >
                            {isSelected ? "Inspecting" : "Inspect"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {inspectedApp && (
          <aside className="panel inspector-panel" aria-label="Application triage inspector">
            <div className="inspector-head">
              <div>
                <span className="badge">{inspectedApp.requestKind || "NEW"} · {inspectedApp.channel}</span>
                <h2 className="inspector-title">{inspectedApp.applicantName}</h2>
                <p className="muted-sm">
                  {inspectedApp.serviceName} · {inspectedApp.department} ({inspectedApp.counter})
                </p>
              </div>
              <span className={`status-badge status-${(inspectedApp.status || "SUBMITTED").toLowerCase()}`}>
                {inspectedApp.status}
              </span>
            </div>

            <div className="inspector-meta-strip">
              <div>
                <span className="muted-sm">Desk OTP</span>
                <strong className="tabular">#{inspectedApp.token}</strong>
              </div>
              <div>
                <span className="muted-sm">Rep Code</span>
                <strong className="tabular">{inspectedApp.repCode}</strong>
              </div>
              <div>
                <span className="muted-sm">Verification</span>
                <strong>{inspectedApp.verificationMethod}</strong>
              </div>
            </div>

            <div className="pipeline-track compact-pipeline" aria-label="Stage pipeline">
              {PIPELINE_STAGES.map((stage, idx) => {
                const currentIdx = Math.max(
                  1,
                  PIPELINE_STAGES.findIndex((s) => s.id === inspectedApp.status)
                );
                return (
                  <div
                    key={stage.id}
                    className={`pipeline-step ${
                      idx < currentIdx ? "done" : idx === currentIdx ? "current" : ""
                    }`}
                  >
                    <span className="pipeline-dot" aria-hidden="true" />
                    <span>{stage.label}</span>
                  </div>
                );
              })}
            </div>

            <dl className="inspector-fields">
              <div className="health-row">
                <dt>Aadhaar e-KYC</dt>
                <dd className="tabular">{inspectedApp.maskedAadhaar}</dd>
              </div>
              <div className="health-row">
                <dt>Date of Birth</dt>
                <dd className="tabular">{inspectedApp.dob}</dd>
              </div>
              {Object.entries(inspectedApp.fields || {}).map(([k, v]) => (
                <div key={k} className="health-row">
                  <dt>{formatFieldLabel(k)}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>

            {inspectedLock && activeRole !== "Citizen" && (
              <div className="lock-row">
                <span>
                  20-min edit lock held by <strong>{inspectedLock.holder}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleReleaseLock(inspectedApp.key, inspectedLock.holder)}
                >
                  Release Lock
                </button>
              </div>
            )}

            {activeRole === "Kiosk Sahayak" && (
              <div className="sahayak-routing-box">
                <div className="sahayak-box-title">Sahayak Helper — Approve Counter Number Only</div>
                <p className="muted-sm">
                  Helper access only: Sahayaks cannot approve certificates. Verify your Unique Sahayak ID &amp; PIN to route the citizen to the right counter.
                </p>
                <div className="sahayak-grid">
                  <label className="field-label">
                    <span>Unique Sahayak ID</span>
                    <input
                      type="text"
                      value={sahayakIdInput}
                      onChange={(e) => setSahayakIdInput(e.target.value)}
                      placeholder="SAH-104"
                    />
                  </label>
                  <label className="field-label">
                    <span>Sahayak PIN (1234)</span>
                    <input
                      type="password"
                      value={sahayakPinInput}
                      onChange={(e) => setSahayakPinInput(e.target.value)}
                      placeholder="1234"
                    />
                  </label>
                  <label className="field-label">
                    <span>Target Counter</span>
                    <select value={sahayakCounter} onChange={(e) => setSahayakCounter(e.target.value)}>
                      <option value="Counter 1">Counter 1 (Municipal / Birth)</option>
                      <option value="Counter 2">Counter 2 (Tehsil / Income)</option>
                      <option value="Counter 3">Counter 3 (Tehsil / Residence)</option>
                      <option value="Counter 4">Counter 4 (Municipal / Death)</option>
                      <option value="Counter 5">Counter 5 (Civil Supplies / Ration)</option>
                    </select>
                  </label>
                </div>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSahayakRouteCounter(inspectedApp)}
                  >
                    Approve Counter Routing ({sahayakCounter})
                  </button>
                </div>
              </div>
            )}

            <div className="inspector-actions">
              {activeRole === "Counter Officer" && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={inspectedApp.status === "APPROVED"}
                    onClick={() =>
                      handleInlineTriage(
                        inspectedApp,
                        "UNDER_REVIEW",
                        `Forwarded to ${inspectedApp.counter} for counter verification`
                      )
                    }
                  >
                    Forward to Next Counter
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={inspectedApp.status === "APPROVED"}
                    onClick={() =>
                      handleInlineTriage(
                        inspectedApp,
                        "APPROVED",
                        "Approved & digitally signed by Counter Officer"
                      )
                    }
                  >
                    {inspectedApp.status === "APPROVED" ? "Approved" : "Approve Certificate"}
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onOpenDeskWithToken(inspectedApp.token)}
              >
                Open Print / QR in Desk →
              </button>
            </div>

            <div className="inspector-audit">
              <h3 className="sub-heading">Record Audit Trail</h3>
              <ul className="audit-list">
                {(inspectedApp.auditTrail || []).slice().reverse().map((entry, idx) => (
                  <li key={`${entry.at}-${idx}`} className="audit-item">
                    <div className="audit-meta">
                      <span className="tabular">{entry.at}</span>
                      <span>{entry.actor}</span>
                    </div>
                    <div className="audit-detail">{entry.action}</div>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </section>

      {activeRole === "Counter Officer" && (
        <section className="dash-bottom-grid">
          <div className="panel">
            <h2 className="section-title">{t("dash.activityTitle")}</h2>
            {recentAudit.length === 0 ? (
              <p className="muted-sm">No activity events recorded yet.</p>
            ) : (
              <ul className="audit-list">
                {recentAudit.map((item, idx) => (
                  <li key={`${item.at}-${item.token}-${idx}`} className="audit-item">
                    <div className="audit-meta">
                      <span className="tabular">{item.at}</span>
                      <span>Token #{item.token}</span>
                    </div>
                    <div className="audit-detail">
                      <strong>{item.actor}:</strong> {item.action}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="panel">
            <h2 className="section-title">{t("dash.healthTitle")}</h2>
            <dl className="health-list">
              <div className="health-row">
                <dt>Google Auth (Firebase)</dt>
                <dd>
                  {user
                    ? `${user.email} · ${user.role} (${user.provider === "firebase-google" ? "Live Firebase" : "Demo Mode"})`
                    : firebaseReady || isFirebaseConfigured()
                    ? "Configured — Citizen public mode"
                    : "Key not set (Demo Auth available)"}
                </dd>
              </div>
              <div className="health-row">
                <dt>Shared Backend API</dt>
                <dd>{apiConnected ? "Connected (Live sync across Web & Android)" : "Local browser storage fallback"}</dd>
              </div>
              <div className="health-row">
                <dt>External Voice Key</dt>
                <dd>{hasExternalVoiceKey ? "Configured" : "Not set — Web Speech & Presets active"}</dd>
              </div>
              <div className="health-row">
                <dt>OTP Rate Limiter</dt>
                <dd className="tabular">
                  {store.otpFailures?.count || 0} / 5 failed lookup attempts
                </dd>
              </div>
            </dl>

            {activeLocks.length > 0 && (
              <div className="locks-section">
                <h3 className="sub-heading">Active Simultaneous Edit Locks</h3>
                {activeLocks.map(([key, lock]) => (
                  <div key={key} className="lock-row">
                    <span>
                      <code>{key}</code> held by <strong>{lock.holder}</strong>
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleReleaseLock(key, lock.holder)}
                    >
                      Release
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
