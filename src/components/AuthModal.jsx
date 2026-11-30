import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  isFirebaseConfigured,
  signInDemoGoogleUser,
  signInWithGoogleForRole
} from "../utils/firebaseAuth";
import { IconGoogle } from "./Icons";

export default function AuthModal({
  open,
  firebaseReady: firebaseReadyProp,
  onClose,
  onAuthSuccess
}) {
  const { t } = useTranslation();
  const dialogRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [demoName, setDemoName] = useState("Ayush Mishra");
  const [demoEmail, setDemoEmail] = useState("ayush.citizen@gmail.com");

  const firebaseReady = Boolean(firebaseReadyProp ?? isFirebaseConfigured());

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setErrorMsg("");
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback when closedby="any" is unavailable (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return undefined;

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  async function handleGoogleLogin() {
    setErrorMsg("");
    setLoading(true);
    try {
      const user = await signInWithGoogleForRole({ targetRole: "Citizen" });
      onAuthSuccess(user);
      onClose();
    } catch (err) {
      if (err?.message === "FIREBASE_NOT_CONFIGURED") {
        setErrorMsg("Firebase keys are not set in .env. Use the Demo Mode form below.");
      } else {
        setErrorMsg(err?.message || "Google sign-in popup was cancelled or failed.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleDemoLogin(e) {
    e.preventDefault();
    setErrorMsg("");
    try {
      const user = signInDemoGoogleUser({
        displayName: demoName,
        email: demoEmail,
        role: "Citizen"
      });
      onAuthSuccess(user);
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || "Login verification failed.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="auth-dialog"
      aria-labelledby="auth-dialog-title"
      closedby="any"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
    >
      <div className="dialog-body">
        <div className="dialog-header">
          <h1 id="auth-dialog-title" className="dialog-title">
            {t("auth.citizenModalTitle")}
          </h1>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close sign in dialog"
          >
            Close
          </button>
        </div>

        <p className="muted-sm">{t("auth.citizenDesc")}</p>

        <div className="auth-provider-box">
          <button
            type="button"
            className="btn btn-google"
            onClick={handleGoogleLogin}
            disabled={loading || !firebaseReady}
          >
            <IconGoogle />
            <span>
              {loading
                ? "Connecting to Google..."
                : firebaseReady
                ? t("auth.continueGoogle")
                : "Firebase Auth Key Not Set"}
            </span>
          </button>
        </div>

        {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

        <form className="demo-auth-form" onSubmit={handleDemoLogin}>
          <div className="demo-auth-title">
            {firebaseReady ? "Or Test Without Popup (Demo Mode)" : "Demo Mode (Zero-Key Evaluation)"}
          </div>
          <label className="field-label">
            <span>Display Name</span>
            <input
              type="text"
              value={demoName}
              onChange={(e) => setDemoName(e.target.value)}
              required
            />
          </label>
          <label className="field-label">
            <span>Google Email</span>
            <input
              type="email"
              value={demoEmail}
              onChange={(e) => setDemoEmail(e.target.value)}
              required
            />
          </label>
          <div className="dialog-actions">
            <button type="button" className="btn btn-ghost" onClick={() => dialogRef.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {t("auth.continueDemo")}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
