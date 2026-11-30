const STORAGE_KEY = "jansaarthi_state_v1";
const EDIT_LOCK_TTL_MS = 20 * 60 * 1000; // 20 minutes
const OTP_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_OTP_ATTEMPTS = 5;

export function hashAadhaar(aadhaarRaw) {
  const digits = String(aadhaarRaw || "").replace(/\D/g, "");
  let hash = 2166136261;
  for (let i = 0; i < digits.length; i += 1) {
    hash ^= digits.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ADH_${(hash >>> 0).toString(16).toUpperCase().padStart(8, "0")}`;
}

export function maskAadhaar(aadhaarRaw) {
  const digits = String(aadhaarRaw || "").replace(/\D/g, "");
  if (digits.length < 4) return "XXXX-XXXX-XXXX";
  return `XXXX-XXXX-${digits.slice(-4)}`;
}

// Simulated Aadhaar e-KYC lookup so proper nouns/DOBs come from Aadhaar, not noisy ASR
const MOCK_AADHAAR_DIRECTORY = {
  "123456789012": { name: "Ramesh Kumar", dob: "1961-04-12", hasLinkedPhone: true },
  "987654321098": { name: "Kamla Devi", dob: "1958-08-20", hasLinkedPhone: false },
  "555566667777": { name: "Suresh Yadav", dob: "1984-01-09", hasLinkedPhone: true },
  "444433332222": { name: "Geeta Devi", dob: "1972-11-03", hasLinkedPhone: true },
  "777788889999": { name: "Meena Verma", dob: "1991-06-18", hasLinkedPhone: true }
};

export function lookupAadhaarProfile(aadhaarRaw) {
  const digits = String(aadhaarRaw || "").replace(/\D/g, "");
  if (MOCK_AADHAAR_DIRECTORY[digits]) {
    return MOCK_AADHAAR_DIRECTORY[digits];
  }
  return {
    name: "Citizen Applicant",
    dob: "1980-01-01",
    hasLinkedPhone: true
  };
}

function createInitialState() {
  const now = Date.now();
  const rameshHash = hashAadhaar("123456789012");
  const kamlaHash = hashAadhaar("987654321098");
  const geetaHash = hashAadhaar("444433332222");
  const meenaHash = hashAadhaar("777788889999");

  const rameshKey = `${rameshHash}::income`;
  const kamlaKey = `${kamlaHash}::residence`;
  const geetaKey = `${geetaHash}::ration`;
  const meenaKey = `${meenaHash}::birth`;

  return {
    applications: {
      [rameshKey]: {
        key: rameshKey,
        aadhaarHash: rameshHash,
        maskedAadhaar: "XXXX-XXXX-9012",
        serviceId: "income",
        serviceName: "Income Certificate",
        department: "Revenue / Tehsil Office",
        counter: "Counter 2",
        token: "482915",
        repCode: "REP-7421",
        applicantName: "Ramesh Kumar",
        dob: "1961-04-12",
        verificationMethod: "Aadhaar OTP",
        requestKind: "NEW",
        status: "SUBMITTED",
        fields: {
          village: "Rampur",
          annualIncome: "65000",
          purpose: "Scholarship"
        },
        createdAt: now - 5400 * 1000,
        otpExpiresAt: now + OTP_TTL_MS * 8,
        auditTrail: [
          {
            at: new Date(now - 5400 * 1000).toLocaleTimeString(),
            actor: "Lobby Kiosk (Voice)",
            action: "Submitted Income Certificate via voice (Token #482915)"
          }
        ]
      },
      [kamlaKey]: {
        key: kamlaKey,
        aadhaarHash: kamlaHash,
        maskedAadhaar: "XXXX-XXXX-1098",
        serviceId: "residence",
        serviceName: "Residence Certificate",
        department: "Revenue / Tehsil Office",
        counter: "Counter 3",
        token: "719304",
        repCode: "REP-5182",
        applicantName: "Kamla Devi",
        dob: "1958-08-20",
        verificationMethod: "Sahayak Staff Override",
        requestKind: "RENEWAL",
        status: "UNDER_REVIEW",
        fields: {
          village: "Rampur Block Sadar",
          yearsOfStay: "22 years",
          purpose: "Old-Age Pension"
        },
        createdAt: now - 3200 * 1000,
        otpExpiresAt: now + OTP_TTL_MS * 8,
        auditTrail: [
          {
            at: new Date(now - 3200 * 1000).toLocaleTimeString(),
            actor: "Lobby Kiosk #1",
            action: "RENEWAL submission saved via Sahayak Override (Token #719304)"
          },
          {
            at: new Date(now - 1800 * 1000).toLocaleTimeString(),
            actor: "Counter Officer",
            action: "Forwarded to Tehsildar Counter 3 for sign-off"
          }
        ]
      },
      [geetaKey]: {
        key: geetaKey,
        aadhaarHash: geetaHash,
        maskedAadhaar: "XXXX-XXXX-2222",
        serviceId: "ration",
        serviceName: "Ration Card",
        department: "Food & Civil Supplies Dept",
        counter: "Counter 5",
        token: "305842",
        repCode: "REP-2904",
        applicantName: "Geeta Devi",
        dob: "1972-11-03",
        verificationMethod: "Aadhaar OTP",
        requestKind: "NEW",
        status: "APPROVED",
        fields: {
          village: "Rampur Kot",
          familyMembers: "5 members",
          purpose: "Add family member"
        },
        createdAt: now - 7200 * 1000,
        otpExpiresAt: now + OTP_TTL_MS * 8,
        auditTrail: [
          {
            at: new Date(now - 7200 * 1000).toLocaleTimeString(),
            actor: "Android Citizen App",
            action: "NEW submission saved via voice (Token #305842)"
          },
          {
            at: new Date(now - 2400 * 1000).toLocaleTimeString(),
            actor: "Officer Counter 5",
            action: "Approved & digitally signed by Counter Officer"
          }
        ]
      },
      [meenaKey]: {
        key: meenaKey,
        aadhaarHash: meenaHash,
        maskedAadhaar: "XXXX-XXXX-9999",
        serviceId: "birth",
        serviceName: "Birth Certificate",
        department: "Municipal Corporation / Gram Panchayat",
        counter: "Counter 1",
        token: "614209",
        repCode: "REP-8831",
        applicantName: "Meena Verma",
        dob: "1991-06-18",
        verificationMethod: "Aadhaar OTP",
        requestKind: "NEW",
        status: "SUBMITTED",
        fields: {
          village: "District Hospital Sitapur",
          childName: "Aarav Verma",
          purpose: "School Admission"
        },
        createdAt: now - 900 * 1000,
        otpExpiresAt: now + OTP_TTL_MS * 8,
        auditTrail: [
          {
            at: new Date(now - 900 * 1000).toLocaleTimeString(),
            actor: "Citizen Mobile App",
            action: "NEW submission saved via voice (Token #614209)"
          }
        ]
      }
    },
    editLocks: {},
    otpFailures: {
      count: 0,
      lockedUntil: 0
    }
  };
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialState();
  }
}

export function saveStore(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
  return state;
}

export function resetDemoStore() {
  const initial = createInitialState();
  return saveStore(initial);
}

export function checkExistingApplication(state, aadhaarRaw, serviceId) {
  const aadhaarHash = hashAadhaar(aadhaarRaw);
  const key = `${aadhaarHash}::${serviceId}`;
  const record = state.applications[key] || null;
  const lock = state.editLocks[key] || null;
  const activeLock = lock && lock.expiresAt > Date.now() ? lock : null;
  return { key, aadhaarHash, record, activeLock };
}

export function acquireEditLock(state, key, holder) {
  const existing = state.editLocks[key];
  const now = Date.now();
  if (existing && existing.expiresAt > now && existing.holder !== holder) {
    return { ok: false, lock: existing, state };
  }
  const next = {
    ...state,
    editLocks: {
      ...state.editLocks,
      [key]: {
        holder,
        acquiredAt: now,
        expiresAt: now + EDIT_LOCK_TTL_MS
      }
    }
  };
  return { ok: true, lock: next.editLocks[key], state: saveStore(next) };
}

export function releaseEditLock(state, key, holder) {
  const existing = state.editLocks[key];
  if (!existing || (holder && existing.holder !== holder)) return state;
  const nextLocks = { ...state.editLocks };
  delete nextLocks[key];
  return saveStore({ ...state, editLocks: nextLocks });
}

export function generateSixDigitToken() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function generateRepCode() {
  return `REP-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function upsertApplication(state, payload) {
  const now = Date.now();
  const aadhaarHash = hashAadhaar(payload.aadhaar);
  const key = `${aadhaarHash}::${payload.service.id}`;
  const existing = state.applications[key];
  const token = existing?.token || generateSixDigitToken();
  const repCode = existing?.repCode || generateRepCode();

  const record = {
    key,
    aadhaarHash,
    maskedAadhaar: maskAadhaar(payload.aadhaar),
    serviceId: payload.service.id,
    serviceName: payload.service.name,
    department: payload.service.department,
    counter: payload.service.counter,
    token,
    repCode,
    applicantName: payload.applicantName,
    dob: payload.dob,
    verificationMethod: payload.verificationMethod,
    requestKind: payload.requestKind || "NEW",
    status: payload.status || "SUBMITTED",
    fields: payload.fields,
    ownerLoginId: payload.ownerLoginId || existing?.ownerLoginId || "",
    ownerEmail: payload.ownerEmail ? String(payload.ownerEmail).toLowerCase() : existing?.ownerEmail || "",
    createdAt: existing?.createdAt || now,
    otpExpiresAt: now + OTP_TTL_MS,
    auditTrail: [
      ...(existing?.auditTrail || []),
      {
        at: new Date(now).toLocaleTimeString(),
        actor: payload.actorLabel,
        action: `${payload.requestKind || "NEW"} submission saved (Token #${token})`
      }
    ]
  };

  const nextLocks = { ...state.editLocks };
  delete nextLocks[key];

  const next = {
    ...state,
    applications: {
      ...state.applications,
      [key]: record
    },
    editLocks: nextLocks
  };

  return { record, state: saveStore(next) };
}

export function lookupByToken(state, otpInput) {
  const now = Date.now();
  if (state.otpFailures.lockedUntil > now) {
    const secs = Math.ceil((state.otpFailures.lockedUntil - now) / 1000);
    return {
      ok: false,
      error: `Too many failed OTP attempts. Locked for ${secs}s.`,
      state
    };
  }

  const clean = String(otpInput || "").replace(/\D/g, "");
  const match = Object.values(state.applications).find((app) => app.token === clean);

  if (!match) {
    const count = state.otpFailures.count + 1;
    const lockedUntil = count >= MAX_OTP_ATTEMPTS ? now + 60 * 1000 : 0;
    const next = saveStore({
      ...state,
      otpFailures: { count: lockedUntil ? 0 : count, lockedUntil }
    });
    return {
      ok: false,
      error: lockedUntil
        ? "5 failed attempts reached. OTP lookup temporarily locked for 60s."
        : `Invalid 6-digit code (${count}/${MAX_OTP_ATTEMPTS} attempts used).`,
      state: next
    };
  }

  if (match.otpExpiresAt && match.otpExpiresAt < now) {
    return {
      ok: false,
      error: "This 6-digit OTP has expired (30-min window). Please regenerate at kiosk/app.",
      state
    };
  }

  const next = saveStore({
    ...state,
    otpFailures: { count: 0, lockedUntil: 0 }
  });
  return { ok: true, record: match, state: next };
}

export function verifyThirdPartyAccess(record, proofType, proofValue) {
  if (!record) return false;
  if (proofType === "OTP") return String(proofValue).trim() === record.token;
  if (proofType === "REP_CODE") {
    return String(proofValue).trim().toUpperCase() === record.repCode;
  }
  if (proofType === "SAHAYAK_PIN") return String(proofValue).trim() === "1234";
  return false;
}

export function updateApplicationStatus(state, key, nextStatus, actor, note, role = "Counter Officer") {
  const existing = state.applications[key];
  if (!existing) return state;
  const actorLower = String(actor || "").toLowerCase();
  if (
    nextStatus === "APPROVED" &&
    ((role && role !== "Counter Officer") || actorLower.includes("sahayak") || actorLower.includes("citizen"))
  ) {
    return state;
  }
  const updated = {
    ...existing,
    status: nextStatus,
    auditTrail: [
      ...existing.auditTrail,
      {
        at: new Date().toLocaleTimeString(),
        actor,
        action: note || `Status changed to ${nextStatus}`
      }
    ]
  };
  return saveStore({
    ...state,
    applications: {
      ...state.applications,
      [key]: updated
    }
  });
}

export function assignCounterBySahayak(state, key, counter, sahayakId) {
  const existing = state.applications[key];
  if (!existing) return state;
  const cleanId = String(sahayakId || "").trim().toUpperCase();
  const updated = {
    ...existing,
    counter,
    assignedBySahayak: cleanId,
    auditTrail: [
      ...existing.auditTrail,
      {
        at: new Date().toLocaleTimeString(),
        actor: `Kiosk Sahayak (${cleanId})`,
        action: `Helper approved counter routing to ${counter} (certificate approval remains Officer-only)`
      }
    ]
  };
  return saveStore({
    ...state,
    applications: {
      ...state.applications,
      [key]: updated
    }
  });
}

async function apiJson(path, options) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error("Non-JSON response");
  }
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function syncStateFromApi() {
  try {
    const res = await apiJson("/api/state", { method: "GET" });
    if (res.ok && res.data?.applications) {
      return { connected: true, state: saveStore(res.data) };
    }
  } catch {
    // Offline / static fallback
  }
  return { connected: false, state: loadStore() };
}

export async function resetDemoStoreAsync() {
  try {
    const res = await apiJson("/api/reset", { method: "POST", body: "{}" });
    if (res.ok && res.data?.applications) {
      return saveStore(res.data);
    }
  } catch {
    // Offline fallback
  }
  return resetDemoStore();
}

export async function acquireEditLockAsync(localState, aadhaarRaw, serviceId, holder) {
  try {
    const res = await apiJson("/api/lock/acquire", {
      method: "POST",
      body: JSON.stringify({ aadhaar: aadhaarRaw, serviceId, holder })
    });
    if (res.status === 409) {
      return {
        ok: false,
        lock: res.data.lock,
        record: null,
        key: res.data.key,
        state: saveStore(res.data.state || localState)
      };
    }
    if (res.ok) {
      return {
        ok: true,
        key: res.data.key,
        lock: res.data.lock,
        record: res.data.existingRecord,
        state: saveStore(res.data.state)
      };
    }
  } catch {
    // Offline fallback
  }
  const { key, record, activeLock } = checkExistingApplication(localState, aadhaarRaw, serviceId);
  if (activeLock && activeLock.holder !== holder) {
    return { ok: false, lock: activeLock, record: null, key, state: localState };
  }
  const lockRes = acquireEditLock(localState, key, holder);
  return { ok: true, key, lock: lockRes.lock, record, state: lockRes.state };
}

export async function releaseEditLockAsync(localState, key, holder) {
  try {
    const res = await apiJson("/api/lock/release", {
      method: "POST",
      body: JSON.stringify({ key, holder })
    });
    if (res.ok && res.data?.state) return saveStore(res.data.state);
  } catch {
    // Offline fallback
  }
  return releaseEditLock(localState, key, holder);
}

export async function upsertApplicationAsync(localState, payload) {
  try {
    const res = await apiJson("/api/applications", {
      method: "POST",
      body: JSON.stringify({
        aadhaar: payload.aadhaar,
        serviceId: payload.service.id,
        serviceName: payload.service.name,
        department: payload.service.department,
        counter: payload.service.counter,
        applicantName: payload.applicantName,
        dob: payload.dob,
        verificationMethod: payload.verificationMethod,
        requestKind: payload.requestKind,
        status: payload.status,
        fields: payload.fields,
        actorLabel: payload.actorLabel,
        ownerLoginId: payload.ownerLoginId || "",
        ownerEmail: payload.ownerEmail || ""
      })
    });
    if (res.ok && res.data?.record) {
      return { record: res.data.record, state: saveStore(res.data.state) };
    }
  } catch {
    // Offline fallback
  }
  return upsertApplication(localState, payload);
}

export async function lookupByTokenAsync(localState, otpInput) {
  try {
    const res = await apiJson("/api/otp/lookup", {
      method: "POST",
      body: JSON.stringify({ token: otpInput })
    });
    if (res.ok && res.data?.record) {
      return { ok: true, record: res.data.record, state: saveStore(res.data.state) };
    }
    return {
      ok: false,
      error: res.data?.error || "OTP lookup failed.",
      state: saveStore(res.data?.state || localState)
    };
  } catch {
    // Offline fallback
  }
  return lookupByToken(localState, otpInput);
}

export async function updateApplicationStatusAsync(localState, key, nextStatus, actor, note, role = "Counter Officer") {
  try {
    const res = await apiJson("/api/applications/status", {
      method: "POST",
      body: JSON.stringify({ key, nextStatus, actor, note, role })
    });
    if (res.ok && res.data?.state) {
      return { ok: true, state: saveStore(res.data.state) };
    }
    if (!res.ok) {
      return { ok: false, error: res.data?.error || "Status update rejected.", state: localState };
    }
  } catch {
    // Offline fallback
  }
  return { ok: true, state: updateApplicationStatus(localState, key, nextStatus, actor, note, role) };
}

export async function assignCounterBySahayakAsync(localState, { key, counter, sahayakId, sahayakPin }) {
  const cleanId = String(sahayakId || "").trim().toUpperCase();
  const cleanPin = String(sahayakPin || "").trim();
  if (!/^SAH-[A-Z0-9]{2,12}$/.test(cleanId)) {
    return { ok: false, error: "Enter a valid Unique Sahayak ID (e.g. SAH-104).", state: localState };
  }
  if (cleanPin !== "1234") {
    return { ok: false, error: "Invalid Sahayak PIN (demo PIN: 1234).", state: localState };
  }
  try {
    const res = await apiJson("/api/applications/assign-counter", {
      method: "POST",
      body: JSON.stringify({ key, counter, sahayakId: cleanId, sahayakPin: cleanPin })
    });
    if (res.ok && res.data?.state) {
      return { ok: true, state: saveStore(res.data.state) };
    }
    if (!res.ok) {
      return { ok: false, error: res.data?.error || "Counter routing failed.", state: localState };
    }
  } catch {
    // Offline fallback
  }
  return { ok: true, state: assignCounterBySahayak(localState, key, counter, cleanId) };
}
