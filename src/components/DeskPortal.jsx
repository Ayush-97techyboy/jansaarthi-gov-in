import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode";
import {
  assignCounterBySahayakAsync,
  lookupByTokenAsync,
  updateApplicationStatusAsync,
  verifyThirdPartyAccess
} from "../store/janSaarthiStore";
import { downloadApplicationPdf } from "../utils/pdfSlip";

function SessionQrCode({ payload }) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      width: 220,
      margin: 4,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff"
      }
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [payload]);

  if (!dataUrl) {
    return <div className="qr-svg" aria-label="Generating QR Code" />;
  }

  return (
    <img
      className="qr-svg"
      src={dataUrl}
      alt={`Session QR Code for ${payload}`}
    />
  );
}

export default function DeskPortal({ store, setStore, prefillToken, user, onOpenPdf }) {
  const { t } = useTranslation();
  const officerLoggedIn = user?.role === "Counter Officer";
  const isSahayakUser = user?.role === "Kiosk Sahayak";
  const isStaff = officerLoggedIn || isSahayakUser;

  const [sessionId, setSessionId] = useState("JS-DESK-901");
  const [otpInput, setOtpInput] = useState(prefillToken || (isStaff ? "482915" : ""));
  const [errorMsg, setErrorMsg] = useState("");
  const [activeRecordKey, setActiveRecordKey] = useState(null);
  const [guardProofType, setGuardProofType] = useState("OTP");
  const [guardProofValue, setGuardProofValue] = useState("");
  const [guardUnlocked, setGuardUnlocked] = useState(false);
  const [printNotice, setPrintNotice] = useState("");
  const [sahayakId, setSahayakId] = useState(user?.sahayakId || "SAH-104");
  const [sahayakPin, setSahayakPin] = useState("");
  const [sahayakCounter, setSahayakCounter] = useState("Counter 2");

  useEffect(() => {
    if (prefillToken) {
      setOtpInput(prefillToken);
    }
  }, [prefillToken]);

  useEffect(() => {
    if (user?.sahayakId) {
      setSahayakId(user.sahayakId);
    }
  }, [user?.sahayakId]);

  const citizenOwnedApps = Object.values(store.applications || {}).filter((app) => {
    if (user?.role !== "Citizen") return false;
    const uLogin = String(user.loginId || "").toLowerCase();
    const uEmail = String(user.email || "").toLowerCase();
    const aLogin = String(app.ownerLoginId || "").toLowerCase();
    const aEmail = String(app.ownerEmail || "").toLowerCase();
    return Boolean((uLogin && aLogin === uLogin) || (uEmail && aEmail === uEmail));
  });

  const activeRecord = activeRecordKey ? store.applications[activeRecordKey] : null;
  const matchedOtpRecord = String(otpInput || "").replace(/\D/g, "").length === 6
    ? Object.values(store.applications || {}).find(
        (item) => item.token === String(otpInput || "").replace(/\D/g, "")
      ) || null
    : null;

  const qrRecord = isStaff
    ? activeRecord || matchedOtpRecord || Object.values(store.applications || {})[0] || null
    : activeRecord || matchedOtpRecord || citizenOwnedApps[0] || null;
  const qrPayload = qrRecord
    ? `${window.location.origin}/pdf?token=${encodeURIComponent(qrRecord.token)}&session=${encodeURIComponent(
        sessionId
      )}&svc=${encodeURIComponent(qrRecord.serviceName || "")}&dept=${encodeURIComponent(
        qrRecord.department || ""
      )}&counter=${encodeURIComponent(qrRecord.counter || "")}&rep=${encodeURIComponent(
        qrRecord.repCode || ""
      )}&status=${encodeURIComponent(qrRecord.status || "SUBMITTED")}&download=1`
    : "";

  useEffect(() => {
    if (activeRecord?.counter) {
      setSahayakCounter(activeRecord.counter);
    }
  }, [activeRecord?.key, activeRecord?.counter]);

  async function handleFetchByOtp(tokenOverride) {
    setErrorMsg("");
    setPrintNotice("");
    const res = await lookupByTokenAsync(store, tokenOverride ?? otpInput);
    setStore(res.state);
    if (!res.ok) {
      setErrorMsg(res.error);
      setActiveRecordKey(null);
      return;
    }
    setActiveRecordKey(res.record.key);
    setGuardUnlocked(true);
  }

  function handleDownloadQrPdf() {
    setErrorMsg("");
    if (!qrRecord) {
      setErrorMsg("No active citizen submissions yet to export as PDF.");
      return;
    }
    const filename = downloadApplicationPdf(qrRecord, { sessionId });
    setPrintNotice(`Downloaded read-only PDF receipt: ${filename} (no mobile session opened).`);
  }

  async function handlePrintAndWipe() {
    if (!activeRecord) return;
    window.print();
    const res = await updateApplicationStatusAsync(
      store,
      activeRecord.key,
      activeRecord.status,
      officerLoggedIn ? "Counter Officer" : "Jan Seva Kendra / Cyber Café",
      "Printed form (print-only mode, zero local file saved)",
      officerLoggedIn ? "Counter Officer" : user?.role || "Citizen"
    );
    setStore(res.state);
    if (!officerLoggedIn) {
      setActiveRecordKey(null);
      setGuardUnlocked(false);
      setPrintNotice("Form printed and session auto-wiped from Cyber Café / Jan Seva Kendra screen for privacy.");
    }
  }

  async function handleOfficerAction(nextStatus, note) {
    if (!activeRecord) return;
    setErrorMsg("");
    const res = await updateApplicationStatusAsync(
      store,
      activeRecord.key,
      nextStatus,
      "Officer Counter 2",
      note,
      "Counter Officer"
    );
    setStore(res.state);
    if (!res.ok) {
      setErrorMsg(res.error);
    }
  }

  async function handleSahayakAssignCounter() {
    if (!activeRecord) return;
    setErrorMsg("");
    setPrintNotice("");
    const res = await assignCounterBySahayakAsync(store, {
      key: activeRecord.key,
      counter: sahayakCounter,
      sahayakId,
      sahayakPin
    });
    setStore(res.state);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSahayakPin("");
    setPrintNotice(`Sahayak ${sahayakId.trim().toUpperCase()} approved counter routing to ${sahayakCounter}.`);
  }

  function handleThirdPartyGuardCheck() {
    if (!activeRecord) return;
    if (verifyThirdPartyAccess(activeRecord, guardProofType, guardProofValue)) {
      setGuardUnlocked(true);
      setErrorMsg("");
    } else {
      setErrorMsg("Verification failed. Enter citizen OTP, Representative Code (e.g., REP-7421), or Sahayak PIN (1234).");
    }
  }

  return (
    <div className="panel desk-shell">
      <div className="panel-header">
        <div>
          <span className="badge">UNIFIED DESK PORTAL · jansaarthi.gov.in/desk</span>
          <h2>{t("desk.title")}</h2>
          <p className="muted">{t("desk.subtitle")}</p>
        </div>
        <div className="header-actions">
          {isSahayakUser ? (
            <span className="badge">
              Kiosk Sahayak · {user?.sahayakId || "SAH-104"} (Helper Only — No Certificate Approval)
            </span>
          ) : officerLoggedIn ? (
            <span className="badge">Counter Officer Verified (.gov.in)</span>
          ) : (
            <span className="badge">Citizen Print &amp; PDF Receipt Kiosk</span>
          )}
        </div>
      </div>

      <div className="desk-split">
        <div className="desk-card">
          <h3>{t("desk.qrHeading")}</h3>
          <p className="muted-sm">
            Scanning this QR downloads only the PDF receipt — it does not open a live session on mobile or the
            JanSaarthi phone app.
          </p>
          <div className="qr-box">
            {qrRecord ? (
              <>
                <SessionQrCode payload={qrPayload} />
                <code>
                  PDF Slip QR · Token #{qrRecord.token} ({sessionId})
                </code>
                <span className="muted-sm">
                  Encodes: <code>{`${window.location.origin}/pdf?token=${qrRecord.token}&download=1`}</code>
                </span>
              </>
            ) : (
              <div className="empty-wallet-card" style={{ width: "100%" }}>
                <strong>Your Slip QR Appears After Submitting or Entering OTP</strong>
                <span className="muted-sm">
                  Apply at Voice App / Kiosk or fetch your slip with your 6-digit Desk OTP on the right. Other citizens’ slips remain private.
                </span>
              </div>
            )}
          </div>
          {qrRecord && (
            <div className="btn-row">
              <button type="button" className="btn btn-secondary" onClick={handleDownloadQrPdf}>
                Download Slip PDF
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  if (onOpenPdf && qrRecord) {
                    onOpenPdf(qrRecord.token, sessionId);
                  } else {
                    handleDownloadQrPdf();
                  }
                }}
              >
                Open PDF Page
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setSessionId(`JS-DESK-${Math.floor(100 + Math.random() * 899)}`)}
              >
                Refresh QR
              </button>
            </div>
          )}
        </div>

        <div className="desk-card">
          <h3>{t("desk.otpHeading")}</h3>
          <p className="muted-sm">
            {isStaff
              ? "Look up any citizen kiosk slip by 6-digit Desk OTP (sample: 482915, max 5 failed tries)."
              : "Enter the 6-digit Desk OTP from your Voice App or Kiosk slip to print or download your PDF receipt."}
          </p>
          <div className="input-group">
            <input
              type="text"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder={isStaff ? "6-digit OTP (e.g. 482915)" : "Enter your 6-digit Desk OTP"}
            />
            <button type="button" className="btn btn-primary" onClick={() => handleFetchByOtp()}>
              {t("desk.fetchPrint")}
            </button>
          </div>
          {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
          {printNotice && <div className="alert alert-info">{printNotice}</div>}
        </div>
      </div>

      {activeRecord && (
        <div className="print-modal-card">
          <div className="panel-header">
            <div>
              <span className="badge">{activeRecord.status}</span>
              <h3>
                {activeRecord.serviceName} — Token #{activeRecord.token}
              </h3>
              <p className="muted-sm">
                Print-only mode enabled (no file download). Rep Code: <code>{activeRecord.repCode}</code>
              </p>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => setActiveRecordKey(null)}>
              Close & Wipe Screen
            </button>
          </div>

          {!guardUnlocked ? (
            <div className="alert alert-warn">
              <strong>Different-Person Security Guard:</strong> Status is visible, but editing/printing requires
              citizen permission.
              <div className="input-group">
                <select value={guardProofType} onChange={(e) => setGuardProofType(e.target.value)}>
                  <option value="OTP">Citizen 6-Digit OTP</option>
                  <option value="REP_CODE">Representative / Family Code</option>
                  <option value="SAHAYAK_PIN">Sahayak Staff PIN</option>
                </select>
                <input
                  type="text"
                  value={guardProofValue}
                  onChange={(e) => setGuardProofValue(e.target.value)}
                  placeholder="Enter proof code"
                />
                <button type="button" className="btn btn-primary" onClick={handleThirdPartyGuardCheck}>
                  Unlock Form
                </button>
              </div>
            </div>
          ) : (
            <>
              <table className="preview-table printable-sheet">
                <tbody>
                  <tr>
                    <th>Department / Counter</th>
                    <td>{activeRecord.department} ({activeRecord.counter})</td>
                  </tr>
                  <tr>
                    <th>Applicant Name (Aadhaar e-KYC)</th>
                    <td>{activeRecord.applicantName} ({activeRecord.maskedAadhaar})</td>
                  </tr>
                  <tr>
                    <th>Date of Birth</th>
                    <td>{activeRecord.dob}</td>
                  </tr>
                  <tr>
                    <th>Request Type</th>
                    <td>{activeRecord.requestKind} · Verified via {activeRecord.verificationMethod}</td>
                  </tr>
                  {Object.entries(activeRecord.fields || {}).map(([k, v]) => (
                    <tr key={k}>
                      <th>{k}</th>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="btn-row">
                <button type="button" className="btn btn-primary" onClick={handlePrintAndWipe}>
                  {officerLoggedIn ? "Print Official Copy" : "Print & Auto-Wipe Cyber Café Session"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => downloadApplicationPdf(activeRecord, { sessionId })}
                >
                  Download PDF Receipt
                </button>
                {officerLoggedIn && !isSahayakUser && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleOfficerAction("UNDER_REVIEW", "Forwarded to Tehsildar Counter 4")}
                    >
                      Forward to Next Counter
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleOfficerAction("APPROVED", "Approved & digitally signed by Counter Officer")}
                    >
                      Approve Application
                    </button>
                  </>
                )}
              </div>

              {isSahayakUser && (
                <div className="sahayak-routing-box" style={{ marginTop: "14px" }}>
                  <div className="sahayak-box-title">Sahayak Helper — Approve Counter Number Using Unique ID</div>
                  <p className="muted-sm">
                    Sahayaks cannot approve certificates. Confirm your Unique Sahayak ID &amp; PIN to route this citizen to a counter.
                  </p>
                  <div className="sahayak-grid">
                    <label className="field-label">
                      <span>Unique Sahayak ID</span>
                      <input
                        type="text"
                        value={sahayakId}
                        onChange={(e) => setSahayakId(e.target.value)}
                        placeholder="SAH-104"
                      />
                    </label>
                    <label className="field-label">
                      <span>Sahayak PIN (1234)</span>
                      <input
                        type="password"
                        value={sahayakPin}
                        onChange={(e) => setSahayakPin(e.target.value)}
                        placeholder="1234"
                      />
                    </label>
                    <label className="field-label">
                      <span>Counter Number</span>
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
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleSahayakAssignCounter}>
                      Approve Counter Routing ({sahayakCounter})
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="audit-box">
            <h4>Timestamped Audit Trail</h4>
            <ul>
              {activeRecord.auditTrail.map((entry, idx) => (
                <li key={`${entry.at}-${idx}`}>
                  <code>{entry.at}</code> — <strong>{entry.actor}:</strong> {entry.action}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {(isStaff || citizenOwnedApps.length > 0) && (
        <div className="registry-box">
          <h4>
            {isStaff
              ? "Active Applications Registry (All Channels & Days)"
              : "Your Submitted Applications"}
          </h4>
          <div className="registry-list">
            {(isStaff ? Object.values(store.applications) : citizenOwnedApps).map((app) => (
              <div key={app.key} className="registry-item">
                <div>
                  <strong>{app.applicantName}</strong> — {app.serviceName} (<code>#{app.token}</code>)
                  <span className="muted-sm"> · {app.status} · Rep: {app.repCode}</span>
                </div>
                <div className="btn-row">
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      setActiveRecordKey(app.key);
                      setGuardUnlocked(true);
                    }}
                  >
                    Open
                  </button>
                  {isStaff && (
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => {
                        setActiveRecordKey(app.key);
                        setGuardUnlocked(false);
                      }}
                    >
                      Test 3rd-Party Guard
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
