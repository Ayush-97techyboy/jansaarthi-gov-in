export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function speakText(text, lang = "hi-IN") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore TTS failures in headless/restricted browsers
  }
}

export function formatSpokenDigits(code) {
  return String(code || "")
    .split("")
    .join("-");
}

export function startListening({ lang = "hi-IN", onResult, onError, onEnd }) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    onError?.("Web Speech Recognition is not supported in this browser. Use a voice preset or type below.");
    onEnd?.();
    return null;
  }

  const recognition = new SpeechRec();
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || "";
    const confidence = event.results?.[0]?.[0]?.confidence ?? 0.9;
    onResult?.(transcript, confidence);
  };

  recognition.onerror = (event) => {
    const reason =
      event.error === "no-speech"
        ? "NO_SPEECH"
        : event.error === "audio-capture"
        ? "NO_MIC"
        : event.error === "not-allowed" || event.error === "service-not-allowed"
        ? "NOT_ALLOWED"
        : event.error;
    onError?.(reason);
  };

  recognition.onend = () => {
    onEnd?.();
  };

  recognition.start();
  return recognition;
}
