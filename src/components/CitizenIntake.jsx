import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode";
import { SERVICES, VOICE_PRESETS, detectServiceMatches } from "../data/services";
import { getSpeechLangForCode } from "../i18n";
import {
  acquireEditLockAsync,
  checkExistingApplication,
  lookupAadhaarProfile,
  releaseEditLockAsync,
  upsertApplicationAsync
} from "../store/janSaarthiStore";
import { downloadApplicationPdf } from "../utils/pdfSlip";
import { formatSpokenDigits, isSpeechRecognitionSupported, speakText, startListening } from "../utils/voice";

function TokenPdfQr({ payload }) {
  const [dataUrl, setDataUrl] = useState("");
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, { width: 170, margin: 3, errorCorrectionLevel: "M" })
      .then((url) => active && setDataUrl(url))
      .catch(() => active && setDataUrl(""));
    return () => {
      active = false;
    };
  }, [payload]);
  if (!dataUrl) return null;
  return <img className="qr-svg" style={{ width: 160, height: 160 }} src={dataUrl} alt={`PDF Download QR for ${payload}`} />;
}

export default function CitizenIntake({ mode, store, setStore, user, onOpenDeskWithToken }) {
  const { t, i18n } = useTranslation();
  const speechLang = getSpeechLangForCode(i18n.language);
  const isKiosk = mode === "kiosk";
  const holderName = isKiosk
    ? "Lobby Kiosk #1"
    : user
    ? `Citizen App (${user.displayName})`
    : "Citizen Mobile App";

  const [step, setStep] = useState(1);
  const [selectedService, setSelectedService] = useState(SERVICES[0]);
  const [ambiguousMatches, setAmbiguousMatches] = useState([]);
  const [transcript, setTranscript] = useState("");
  const [manualSpeechInput, setManualSpeechInput] = useState("");
  const [listening, setListening] = useState(false);
  const [noiseWarning, setNoiseWarning] = useState("");
  const [aadhaarInput, setAadhaarInput] = useState("555566667777");
  const [verificationMethod, setVerificationMethod] = useState("Aadhaar OTP");
  const [sahayakId, setSahayakId] = useState("SAH-104");
  const [sahayakPin, setSahayakPin] = useState("");
  const [showSahayakModal, setShowSahayakModal] = useState(false);
  const [existingMatch, setExistingMatch] = useState(null);
  const [lockConflict, setLockConflict] = useState(null);
  const [requestKind, setRequestKind] = useState("NEW");
  const [fields, setFields] = useState({});
  const [lowConfidenceKey, setLowConfidenceKey] = useState(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [idleSeconds, setIdleSeconds] = useState(15);
  const [idlePaused, setIdlePaused] = useState(false);

  const recRef = useRef(null);
  const activeLockKeyRef = useRef(null);

  // Kiosk 15-second idle auto-wipe after token is generated
  useEffect(() => {
    if (!isKiosk || step !== 5 || idlePaused) return undefined;
    const timer = setInterval(() => {
      setIdleSeconds((prev) => {
        if (prev <= 1) {
          handleResetSession();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isKiosk, step, idlePaused]);

  async function handleResetSession() {
    if (activeLockKeyRef.current) {
      const nextState = await releaseEditLockAsync(store, activeLockKeyRef.current, holderName);
      setStore(nextState);
      activeLockKeyRef.current = null;
    }
    setStep(1);
    setAmbiguousMatches([]);
    setTranscript("");
    setManualSpeechInput("");
    setNoiseWarning("");
    setExistingMatch(null);
    setLockConflict(null);
    setFields({});
    setActiveQuestionIdx(0);
    setSubmittedRecord(null);
    setIdleSeconds(15);
    setIdlePaused(false);
  }

  function selectServiceAndContinue(svc) {
    setAmbiguousMatches([]);
    setSelectedService(svc);
    setNoiseWarning("");
    const reply = `Aapka ${svc.name} ke liye ${svc.department}, ${svc.counter} lagega. Shuru karne ke liye apna naam aur Aadhaar batayein.`;
    speakText(reply, speechLang);
    setStep(2);
  }

  function handleVoiceIntent(spokenText, confidence = 0.94) {
    setTranscript(spokenText);
    setManualSpeechInput(spokenText);
    setNoiseWarning("");
    const matches = detectServiceMatches(spokenText);

    if (matches.length === 0) {
      setAmbiguousMatches([]);
      const msg = "Samajh nahi aaya—kripya Birth, Death, Income, Residence, ya Ration Certificate mein se kisi ek ka naam bolein ya neeche tile chunein.";
      setNoiseWarning(msg);
      speakText(msg, "hi-IN");
      return;
    }

    if (matches.length > 1) {
      setAmbiguousMatches(matches);
      const names = matches.map((m) => m.name).join(" ya ");
      const msg = `Aapne ek se zyada seva boli hai (${names}). Kripya neeche se sahi seva chunein.`;
      setNoiseWarning(msg);
      speakText(msg, "hi-IN");
      return;
    }

    setAmbiguousMatches([]);
    const detected = matches[0];
    setSelectedService(detected);
    const reply = `Aapka ${detected.name} ke liye ${detected.department}, ${detected.counter} lagega. Shuru karne ke liye apna naam aur Aadhaar batayein.`;
    speakText(reply, "hi-IN");
    if (confidence < 0.72) {
      setNoiseWarning("Low speech confidence detected—please verify highlighted selection.");
    }
    setStep(2);
  }

  function handleMicClick(onTranscript) {
    setNoiseWarning("");
    if (!isSpeechRecognitionSupported()) {
      setNoiseWarning("Browser Web Speech API unavailable here—use a Voice Preset below or type.");
      return;
    }
    setListening(true);
    recRef.current = startListening({
      lang: speechLang,
      onResult: (text, conf) => {
        setListening(false);
        onTranscript(text, conf);
      },
      onError: (err) => {
        setListening(false);
        if (err === "NO_SPEECH") {
          const msg = "Shoor zyada hai ya aawaz nahi aayi, kripya mic ke paas dobara bolein.";
          setNoiseWarning(msg);
          speakText(msg, "hi-IN");
        } else if (err === "NOT_ALLOWED") {
          const hint = !window.isSecureContext
            ? "Open on http://localhost:3000 (or HTTPS) so the browser allows microphone access."
            : "Allow microphone permission in the browser address bar (or open in Chrome if using an embedded preview). Meanwhile, use the Wispr Flow / text box or a Voice Preset below.";
          setNoiseWarning(`Microphone blocked (not-allowed): ${hint}`);
        } else {
          setNoiseWarning(`Mic fallback (${err}): use the dictation box or a Voice Preset button below.`);
        }
      },
      onEnd: () => setListening(false)
    });
  }

  function simulateNoisyLobby() {
    const msg = "Shoor zyada hai, kripya mic ke paas dobara bolein.";
    setNoiseWarning(`Noise Filter Triggered: "${msg}"`);
    speakText(msg, speechLang);
  }

  async function handleVerifyIdentity(method = "Aadhaar OTP") {
    const cleanDigits = aadhaarInput.replace(/\D/g, "");
    if (cleanDigits.length !== 12) {
      setNoiseWarning("Please enter a valid 12-digit Aadhaar number (e.g., 123456789012).");
      return;
    }
    setNoiseWarning("");
    setVerificationMethod(method);

    const lockRes = await acquireEditLockAsync(store, cleanDigits, selectedService.id, holderName);
    setStore(lockRes.state);

    // Layer 1: 20-min short-lived simultaneous edit lock
    if (!lockRes.ok) {
      setLockConflict(lockRes.lock);
      return;
    }

    activeLockKeyRef.current = lockRes.key;
    setLockConflict(null);

    // Layer 2: Persistent application duplicate / renewal check
    if (lockRes.record) {
      setExistingMatch(lockRes.record);
      setFields(lockRes.record.fields || {});
      const msg = `Aapka purana ${selectedService.name} record mila hai (Token ${formatSpokenDigits(lockRes.record.token)}). Kya aap renewal, correction, ya reprint chahte hain?`;
      speakText(msg, speechLang);
    } else {
      setExistingMatch(null);
      setRequestKind("NEW");
      setFields({});
      setActiveQuestionIdx(0);
      setStep(3);
      speakText(selectedService.questions[0].promptHi, speechLang);
    }
  }

  async function handleSimulateCounterConflict() {
    const cleanDigits = aadhaarInput.replace(/\D/g, "");
    const lockRes = await acquireEditLockAsync(store, cleanDigits, selectedService.id, "Officer Desk (Counter 3)");
    setStore(lockRes.state);
    setLockConflict(lockRes.lock);
  }

  async function handleClearSimulatedConflict() {
    const cleanDigits = aadhaarInput.replace(/\D/g, "");
    const { key } = checkExistingApplication(store, cleanDigits, selectedService.id);
    const nextState = await releaseEditLockAsync(store, key, "Officer Desk (Counter 3)");
    setStore(nextState);
    setLockConflict(null);
  }

  function handleAnswerQuestion(qKey, spokenValue, confidence = 0.95) {
    setFields((prev) => ({ ...prev, [qKey]: spokenValue }));
    if (confidence < 0.78) {
      setLowConfidenceKey(qKey);
    } else if (lowConfidenceKey === qKey) {
      setLowConfidenceKey(null);
    }
    if (activeQuestionIdx + 1 < selectedService.questions.length) {
      const nextIdx = activeQuestionIdx + 1;
      setActiveQuestionIdx(nextIdx);
      speakText(selectedService.questions[nextIdx].promptHi, speechLang);
    }
  }

  function handleReadBackConfirm() {
    const profile = lookupAadhaarProfile(aadhaarInput);
    const village = fields.village || "Rampur";
    const msg = `Maine naam ${profile.name} aur gaon ${village} likha hai. Kya yeh sahi hai?`;
    speakText(msg, speechLang);
    setStep(4);
  }

  async function handleFinalizeSubmission() {
    const profile = lookupAadhaarProfile(aadhaarInput);
    const applicantName =
      user?.role === "Citizen" && user?.displayName && aadhaarInput === "555566667777"
        ? user.displayName
        : profile.name;
    const { record, state } = await upsertApplicationAsync(store, {
      aadhaar: aadhaarInput,
      service: selectedService,
      applicantName,
      dob: profile.dob,
      verificationMethod,
      requestKind,
      status: "SUBMITTED",
      fields,
      actorLabel: holderName,
      ownerLoginId: user?.role === "Citizen" ? user.loginId || "" : "",
      ownerEmail: user?.role === "Citizen" ? user.email || "" : ""
    });
    setStore(state);
    activeLockKeyRef.current = null;
    setSubmittedRecord(record);
    setIdleSeconds(15);
    setStep(5);
    speakText(`Aapka code hai ${formatSpokenDigits(record.token)}`, speechLang);
  }

  const profile = lookupAadhaarProfile(aadhaarInput);

  return (
    <div className={`panel ${isKiosk ? "kiosk-shell" : "app-shell"}`}>
      <div className="panel-header">
        <div>
          <span className="badge">{isKiosk ? t("intake.badgeKiosk") : t("intake.badgeApp")}</span>
          <h2>{isKiosk ? t("intake.titleKiosk") : t("intake.titleApp")}</h2>
          <p className="muted">{t("intake.subtitle")}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-ghost" onClick={simulateNoisyLobby}>
            {t("intake.simNoise")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleResetSession}>
            {t("intake.newSession")}
          </button>
        </div>
      </div>

      <div className="stepper">
        {["1. Voice Intent", "2. Aadhaar & Lock", "3. Voice Form", "4. Confirm", "5. 6-Digit Token"].map(
          (label, idx) => (
            <div key={label} className={`step-pill ${step === idx + 1 ? "active" : step > idx + 1 ? "done" : ""}`}>
              {label}
            </div>
          )
        )}
      </div>

      {noiseWarning && <div className="alert alert-warn">{noiseWarning}</div>}

      {step === 1 && (
        <div className="step-body">
          {ambiguousMatches.length > 1 && (
            <div className="alert alert-info">
              <strong>Multiple services detected — choose one to continue:</strong>
              <div className="btn-row">
                {ambiguousMatches.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    className="btn btn-primary"
                    onClick={() => selectServiceAndContinue(svc)}
                  >
                    {svc.icon} {svc.name} ({svc.hindiName})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="tile-grid">
            {SERVICES.map((svc) => (
              <button
                key={svc.id}
                type="button"
                className={`service-tile ${selectedService.id === svc.id ? "selected" : ""}`}
                onClick={() => selectServiceAndContinue(svc)}
              >
                <span className="tile-icon">{svc.icon}</span>
                <strong>{svc.name}</strong>
                <span className="tile-sub">{svc.hindiName}</span>
                <span className="tile-meta">{svc.counter}</span>
              </button>
            ))}
          </div>

          <div className="mic-box">
            <button
              type="button"
              className={`mic-btn ${listening ? "listening" : ""}`}
              onClick={() => handleMicClick(handleVoiceIntent)}
            >
              {listening ? t("intake.listening") : t("intake.tapToSpeak")}
            </button>
            {transcript && <p className="transcript-chip">Heard: “{transcript}”</p>}

            <div className="input-group" style={{ justifyContent: "center", marginTop: "14px" }}>
              <input
                type="text"
                value={manualSpeechInput}
                onChange={(e) => setManualSpeechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && manualSpeechInput.trim()) {
                    handleVoiceIntent(manualSpeechInput.trim(), 0.96);
                  }
                }}
                placeholder={t("intake.dictatePlaceholder")}
                style={{ minWidth: "320px", maxWidth: "480px", flex: "1" }}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (manualSpeechInput.trim()) {
                    handleVoiceIntent(manualSpeechInput.trim(), 0.96);
                  }
                }}
              >
                {t("intake.submitVoice")}
              </button>
            </div>

            <div className="preset-row">
              <span className="muted-sm">Quick Voice Presets (no mic required):</span>
              {VOICE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="chip-btn"
                  onClick={() => handleVoiceIntent(preset.text, 0.96)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="step-body">
          <div className="info-card">
            <h3>
              {selectedService.icon} {selectedService.name} — {selectedService.department} ({selectedService.counter})
            </h3>
            <p className="spoken-quote">
              “Aapka {selectedService.name} ke liye {selectedService.counter} lagega. Shuru karne ke liye apna Aadhaar
              batayein.”
            </p>
            <ul className="checklist">
              {selectedService.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="form-row">
            <label htmlFor="aadhaar-input">
              12-Digit Aadhaar Number (Demo presets: <code>123456789012</code> Ramesh [existing],{" "}
              <code>987654321098</code> Kamla [no linked phone])
            </label>
            <div className="input-group">
              <input
                id="aadhaar-input"
                type="text"
                maxLength={14}
                value={aadhaarInput}
                onChange={(e) => setAadhaarInput(e.target.value)}
                placeholder="123456789012"
              />
              <button type="button" className="btn btn-primary" onClick={() => handleVerifyIdentity("Aadhaar OTP")}>
                Verify via Aadhaar OTP
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowSahayakModal(true)}>
                Sahayak Staff Override
              </button>
            </div>
          </div>

          <div className="demo-tools">
            <button type="button" className="chip-btn" onClick={() => setAadhaarInput("123456789012")}>
              Use Ramesh (Existing Record)
            </button>
            <button type="button" className="chip-btn" onClick={() => setAadhaarInput("987654321098")}>
              Use Kamla (No Linked Phone)
            </button>
            <button type="button" className="chip-btn" onClick={() => setAadhaarInput("555566667777")}>
              Use Suresh (New Applicant)
            </button>
            <button type="button" className="chip-btn" onClick={handleSimulateCounterConflict}>
              Simulate Same-Day Counter 3 Lock
            </button>
          </div>

          {lockConflict && (
            <div className="alert alert-error">
              <strong>Simultaneous Edit Lock Active:</strong> Active session in progress at{" "}
              <strong>{lockConflict.holder}</strong> (20-min TTL). Duplicate edits blocked.{" "}
              <button type="button" className="link-btn" onClick={handleClearSimulatedConflict}>
                Release Demo Lock
              </button>
            </div>
          )}

          {existingMatch && (
            <div className="alert alert-info">
              <strong>Existing Record Found (No Duplicate Created):</strong> Token <code>#{existingMatch.token}</code>{" "}
              — Status: <strong>{existingMatch.status}</strong> ({existingMatch.applicantName}).
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setRequestKind("RENEWAL");
                    setStep(3);
                  }}
                >
                  Apply Renewal
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setRequestKind("CORRECTION");
                    setStep(3);
                  }}
                >
                  Request Correction
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setSubmittedRecord(existingMatch);
                    setStep(5);
                  }}
                >
                  Reprint Existing Token
                </button>
              </div>
            </div>
          )}

          {showSahayakModal && (
            <div className="modal-backdrop">
              <div className="modal-card">
                <h3>Sahayak Staff Override (No Aadhaar-Linked Phone)</h3>
                <p>
                  Help-desk staff verifies citizen’s physical ID card (Aadhaar / Voter ID / Ration Card) in person and
                  enters their Unique Sahayak ID (e.g. <code>SAH-104</code>) and Staff PIN (<code>1234</code>).
                </p>
                <div className="questions-list">
                  <input
                    type="text"
                    value={sahayakId}
                    onChange={(e) => setSahayakId(e.target.value)}
                    placeholder="Unique Sahayak ID (e.g. SAH-104)"
                  />
                  <input
                    type="password"
                    value={sahayakPin}
                    onChange={(e) => setSahayakPin(e.target.value)}
                    placeholder="Enter Sahayak Staff PIN (1234)"
                  />
                </div>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      const cleanId = sahayakId.trim().toUpperCase();
                      if (!/^SAH-[A-Z0-9]{2,12}$/.test(cleanId)) {
                        setNoiseWarning("Enter a valid Unique Sahayak ID (e.g. SAH-104).");
                        return;
                      }
                      if (sahayakPin.trim() === "1234") {
                        setShowSahayakModal(false);
                        setSahayakPin("");
                        handleVerifyIdentity(`Sahayak Override (${cleanId})`);
                      } else {
                        setNoiseWarning("Invalid Sahayak PIN. Use 1234 for demo.");
                      }
                    }}
                  >
                    Confirm Override & Continue
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowSahayakModal(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="step-body split-grid">
          <div>
            <div className="info-card">
              <span className="badge">{requestKind}</span>
              <h3>Spoken Questions ({activeQuestionIdx + 1}/{selectedService.questions.length})</h3>
              <p className="spoken-quote">“{selectedService.questions[activeQuestionIdx].promptHi}”</p>
              <div className="btn-row">
                <button
                  type="button"
                  className={`mic-btn-sm ${listening ? "listening" : ""}`}
                  onClick={() =>
                    handleMicClick((text, conf) =>
                      handleAnswerQuestion(selectedService.questions[activeQuestionIdx].key, text, conf)
                    )
                  }
                >
                  {listening ? "Listening..." : "Speak Answer"}
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() =>
                    handleAnswerQuestion(
                      selectedService.questions[activeQuestionIdx].key,
                      selectedService.questions[activeQuestionIdx].sampleSpeech,
                      0.95
                    )
                  }
                >
                  Use Sample Voice: “{selectedService.questions[activeQuestionIdx].sampleSpeech}”
                </button>
              </div>
            </div>

            <div className="questions-list">
              {selectedService.questions.map((q, idx) => (
                <div
                  key={q.key}
                  className={`q-item ${idx === activeQuestionIdx ? "focused" : ""} ${
                    lowConfidenceKey === q.key ? "low-conf" : ""
                  }`}
                >
                  <label>{q.label}</label>
                  <input
                    type="text"
                    value={fields[q.key] || ""}
                    onFocus={() => setActiveQuestionIdx(idx)}
                    onChange={(e) => setFields((prev) => ({ ...prev, [q.key]: e.target.value }))}
                    placeholder={q.placeholder}
                  />
                </div>
              ))}
            </div>

            <button type="button" className="btn btn-primary" onClick={handleReadBackConfirm}>
              Read Back & Confirm Aloud →
            </button>
          </div>

          <div className="live-form-preview">
            <h4>Live Official English Form (Auto-Filled)</h4>
            <p className="muted-sm">
              Name & DOB pulled directly from Aadhaar e-KYC to prevent noisy ASR spelling errors.
            </p>
            <table className="preview-table">
              <tbody>
                <tr>
                  <th>Service</th>
                  <td>{selectedService.name} ({requestKind})</td>
                </tr>
                <tr>
                  <th>Applicant Name</th>
                  <td>{profile.name}</td>
                </tr>
                <tr>
                  <th>Date of Birth</th>
                  <td>{profile.dob}</td>
                </tr>
                <tr>
                  <th>Verification</th>
                  <td>{verificationMethod}</td>
                </tr>
                {selectedService.questions.map((q) => (
                  <tr key={q.key}>
                    <th>{q.label}</th>
                    <td>{fields[q.key] || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="step-body">
          <div className="info-card">
            <h3>Voice Read-Back Confirmation</h3>
            <p className="spoken-quote">
              “Maine naam <strong>{profile.name}</strong> aur gaon <strong>{fields.village || "Rampur"}</strong> likha
              hai—kya yeh sahi hai?”
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={handleFinalizeSubmission}>
                Haan, Sahi Hai (Generate 6-Digit Token)
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setStep(3)}>
                Edit Answers
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 5 && submittedRecord && (
        <div className="step-body">
          <div className="token-slip">
            <span className="badge">VERIFIED TOKEN SLIP</span>
            <h3>{submittedRecord.serviceName}</h3>
            <div className="big-otp">{submittedRecord.token}</div>
            <p className="spoken-quote">“Aapka code hai {formatSpokenDigits(submittedRecord.token)}”</p>
            <p>
              Applicant: <strong>{submittedRecord.applicantName}</strong> ({submittedRecord.maskedAadhaar})
              <br />
              Department: <strong>{submittedRecord.department}</strong> · <strong>{submittedRecord.counter}</strong>
              <br />
              Representative / Family Code (for Day 1/2 proxy visit): <code>{submittedRecord.repCode}</code>
            </p>

            <div className="qr-box">
              <TokenPdfQr
                payload={`${window.location.origin}/pdf?token=${encodeURIComponent(
                  submittedRecord.token
                )}&svc=${encodeURIComponent(submittedRecord.serviceName)}&dept=${encodeURIComponent(
                  submittedRecord.department
                )}&counter=${encodeURIComponent(submittedRecord.counter)}&rep=${encodeURIComponent(
                  submittedRecord.repCode || ""
                )}&status=${encodeURIComponent(submittedRecord.status || "SUBMITTED")}&download=1`}
              />
              <span className="muted-sm">
                Scan QR to download PDF slip only (after Sahayak approves your Counter, print via Desk QR/OTP or phone app).
              </span>
            </div>

            {isKiosk && (
              <div className="alert alert-info">
                Kiosk privacy auto-wipe in <strong>{idleSeconds}s</strong>{" "}
                <button type="button" className="link-btn" onClick={() => setIdlePaused((p) => !p)}>
                  {idlePaused ? "Resume Timer" : "Pause Timer"}
                </button>
              </div>
            )}

            <div className="btn-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => downloadApplicationPdf(submittedRecord)}
              >
                Download PDF Receipt
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
                Print Token Slip
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onOpenDeskWithToken(submittedRecord.token)}
              >
                Open in Desk Portal →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
