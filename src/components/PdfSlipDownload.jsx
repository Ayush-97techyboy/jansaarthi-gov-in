import React, { useEffect, useMemo, useRef, useState } from "react";
import { downloadApplicationPdf } from "../utils/pdfSlip";

export default function PdfSlipDownload({ store, onBackToCitizen }) {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const tokenParam = (params.get("token") || "").replace(/\D/g, "");
  const sessionParam = params.get("session") || "";
  const autoDownload = params.get("download") !== "0";

  const matchedRecord = useMemo(() => {
    const list = Object.values(store.applications || {});
    if (tokenParam) {
      const exact = list.find((item) => item.token === tokenParam);
      if (exact) return exact;
    }
    if (params.get("svc") || tokenParam) {
      return {
        token: tokenParam || "482915",
        repCode: params.get("rep") || "REP-7421",
        serviceName: params.get("svc") || "Civic Service Application",
        department: params.get("dept") || "JanSaarthi Civic Desk",
        counter: params.get("counter") || "Counter 1",
        applicantName: params.get("name") || "Citizen Applicant",
        maskedAadhaar: "XXXX-XXXX-XXXX",
        dob: "—",
        requestKind: "NEW",
        verificationMethod: "Desk QR Receipt",
        status: params.get("status") || "SUBMITTED",
        fields: {},
        auditTrail: []
      };
    }
    return list[0] || null;
  }, [store.applications, tokenParam, params]);

  const [downloadedName, setDownloadedName] = useState("");
  const triggeredRef = useRef("");

  useEffect(() => {
    if (!matchedRecord || !autoDownload) return;
    const key = `${matchedRecord.token}::${matchedRecord.status}`;
    if (triggeredRef.current === key) return;
    triggeredRef.current = key;
    try {
      const fname = downloadApplicationPdf(matchedRecord, { sessionId: sessionParam });
      setDownloadedName(fname);
    } catch {
      // Browser blocked auto-download without tap; manual button below stays available
    }
  }, [matchedRecord, autoDownload, sessionParam]);

  function handleManualDownload() {
    if (!matchedRecord) return;
    const fname = downloadApplicationPdf(matchedRecord, { sessionId: sessionParam });
    setDownloadedName(fname);
  }

  return (
    <div className="pdf-download-shell">
      <div className="pdf-download-card">
        <div className="pdf-brand-row">
          <span className="badge">READ-ONLY QR PDF SLIP · jansaarthi.gov.in</span>
          {sessionParam && <code>{sessionParam}</code>}
        </div>

        <h1>JanSaarthi Official Receipt PDF</h1>
        <p className="muted">
          Scanning this QR code only downloads the PDF slip. It never opens or transfers an editable voice intake
          session onto your mobile device or the JanSaarthi phone app.
        </p>

        {matchedRecord ? (
          <>
            <div className="pdf-summary-box">
              <div>
                <span className="muted-sm">Service</span>
                <strong>{matchedRecord.serviceName}</strong>
              </div>
              <div>
                <span className="muted-sm">Desk Token</span>
                <strong className="tabular">#{matchedRecord.token}</strong>
              </div>
              <div>
                <span className="muted-sm">Counter &amp; Status</span>
                <strong>
                  {matchedRecord.counter} · {matchedRecord.status}
                </strong>
              </div>
            </div>

            {downloadedName && (
              <div className="alert alert-info">
                PDF prepared &amp; downloaded: <code>{downloadedName}</code>
              </div>
            )}

            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={handleManualDownload}>
                Download Official PDF ({matchedRecord.token}.pdf)
              </button>
              <button type="button" className="btn btn-ghost" onClick={onBackToCitizen}>
                Go to Citizen Portal
              </button>
            </div>
          </>
        ) : (
          <div className="alert alert-warn">
            No matching application slip found for this QR code.
            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={onBackToCitizen}>
                Go to Citizen Portal
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
