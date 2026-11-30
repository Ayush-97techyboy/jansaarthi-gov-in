import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, "dist");
const DATA_DIR = path.join(__dirname, "data");
const STATE_FILE = path.join(DATA_DIR, "state.json");
const PORT = Number(process.env.PORT || 3000);

const EDIT_LOCK_TTL_MS = 20 * 60 * 1000;
const OTP_TTL_MS = 30 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const AADHAAR_DIRECTORY = {
  "123456789012": { name: "Ramesh Kumar", dob: "1961-04-12", hasLinkedPhone: true },
  "987654321098": { name: "Kamla Devi", dob: "1958-08-20", hasLinkedPhone: false },
  "555566667777": { name: "Suresh Yadav", dob: "1984-01-09", hasLinkedPhone: true },
  "444433332222": { name: "Geeta Devi", dob: "1972-11-03", hasLinkedPhone: true },
  "777788889999": { name: "Meena Verma", dob: "1991-06-18", hasLinkedPhone: true }
};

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

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
    }
  } catch {
    // Recreate initial state if corrupted
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Non-fatal in read-only filesystems
  }
  return state;
}

let state = loadState();

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function pruneExpiredLocks() {
  const now = Date.now();
  let changed = false;
  for (const [key, lock] of Object.entries(state.editLocks)) {
    if (!lock || lock.expiresAt <= now) {
      delete state.editLocks[key];
      changed = true;
    }
  }
  if (changed) saveState(state);
}

async function handleApi(req, res, pathname) {
  if (req.method === "OPTIONS") {
    sendJson(res, 204, {});
    return;
  }

  pruneExpiredLocks();

  if (pathname === "/api/health" && req.method === "GET") {
    sendJson(res, 200, {
      ok: true,
      portal: process.env.VITE_PORTAL_DOMAIN || "jansaarthi.gov.in",
      hasExternalVoiceKey: Boolean(process.env.VITE_VOICE_API_KEY || process.env.VITE_WISPR_FLOW_API_KEY),
      hasFirebaseAuth: Boolean(
        process.env.VITE_FIREBASE_API_KEY && !String(process.env.VITE_FIREBASE_API_KEY).startsWith("your_")
      )
    });
    return;
  }

  if (pathname === "/api/config" && req.method === "GET") {
    const apiKey = process.env.VITE_FIREBASE_API_KEY || "";
    const authDomain = process.env.VITE_FIREBASE_AUTH_DOMAIN || "";
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID || "";
    const appId = process.env.VITE_FIREBASE_APP_ID || "";
    const configured =
      Boolean(apiKey && authDomain && projectId && appId) &&
      !apiKey.startsWith("your_") &&
      !projectId.startsWith("your_");
    sendJson(res, 200, {
      firebase: configured ? { apiKey, authDomain, projectId, appId } : null
    });
    return;
  }

  if (pathname === "/api/state" && req.method === "GET") {
    sendJson(res, 200, state);
    return;
  }

  if (pathname === "/api/reset" && req.method === "POST") {
    state = saveState(createInitialState());
    sendJson(res, 200, state);
    return;
  }

  const body = await readJsonBody(req);

  if (pathname === "/api/aadhaar/lookup" && req.method === "POST") {
    const digits = String(body.aadhaar || "").replace(/\D/g, "");
    const profile = AADHAAR_DIRECTORY[digits] || {
      name: "Citizen Applicant",
      dob: "1980-01-01",
      hasLinkedPhone: true
    };
    sendJson(res, 200, { ok: true, profile });
    return;
  }

  if (pathname === "/api/lock/acquire" && req.method === "POST") {
    const digits = String(body.aadhaar || "").replace(/\D/g, "");
    const serviceId = String(body.serviceId || "income");
    const holder = String(body.holder || "Citizen App");
    const aadhaarHash = hashAadhaar(digits);
    const key = `${aadhaarHash}::${serviceId}`;
    const existingLock = state.editLocks[key];
    const now = Date.now();

    if (existingLock && existingLock.expiresAt > now && existingLock.holder !== holder) {
      sendJson(res, 409, {
        ok: false,
        key,
        aadhaarHash,
        lock: existingLock,
        state
      });
      return;
    }

    state.editLocks[key] = {
      holder,
      acquiredAt: now,
      expiresAt: now + EDIT_LOCK_TTL_MS
    };
    saveState(state);

    sendJson(res, 200, {
      ok: true,
      key,
      aadhaarHash,
      lock: state.editLocks[key],
      existingRecord: state.applications[key] || null,
      profile: AADHAAR_DIRECTORY[digits] || {
        name: "Citizen Applicant",
        dob: "1980-01-01",
        hasLinkedPhone: true
      },
      state
    });
    return;
  }

  if (pathname === "/api/lock/release" && req.method === "POST") {
    const { key, holder } = body;
    const existing = state.editLocks[key];
    if (existing && (!holder || existing.holder === holder)) {
      delete state.editLocks[key];
      saveState(state);
    }
    sendJson(res, 200, { ok: true, state });
    return;
  }

  if (pathname === "/api/applications" && req.method === "POST") {
    const now = Date.now();
    const digits = String(body.aadhaar || "").replace(/\D/g, "");
    const serviceId = String(body.serviceId || "income");
    const aadhaarHash = hashAadhaar(digits);
    const key = `${aadhaarHash}::${serviceId}`;
    const existing = state.applications[key];
    const token = existing?.token || String(Math.floor(100000 + Math.random() * 900000));
    const repCode = existing?.repCode || `REP-${Math.floor(1000 + Math.random() * 9000)}`;
    const profile = AADHAAR_DIRECTORY[digits] || { name: body.applicantName || "Citizen Applicant", dob: body.dob || "1980-01-01" };

    const record = {
      key,
      aadhaarHash,
      maskedAadhaar: maskAadhaar(digits),
      serviceId,
      serviceName: body.serviceName || "Income Certificate",
      department: body.department || "Revenue / Tehsil Office",
      counter: body.counter || "Counter 2",
      token,
      repCode,
      applicantName: body.applicantName || profile.name,
      dob: body.dob || profile.dob,
      verificationMethod: body.verificationMethod || "Aadhaar OTP",
      requestKind: body.requestKind || "NEW",
      status: body.status || "SUBMITTED",
      fields: body.fields || {},
      ownerLoginId: body.ownerLoginId ? String(body.ownerLoginId) : existing?.ownerLoginId || "",
      ownerEmail: body.ownerEmail ? String(body.ownerEmail).toLowerCase() : existing?.ownerEmail || "",
      createdAt: existing?.createdAt || now,
      otpExpiresAt: now + OTP_TTL_MS,
      auditTrail: [
        ...(existing?.auditTrail || []),
        {
          at: new Date(now).toLocaleTimeString(),
          actor: body.actorLabel || "Mobile App",
          action: `${body.requestKind || "NEW"} submission saved (Token #${token})`
        }
      ]
    };

    state.applications[key] = record;
    delete state.editLocks[key];
    saveState(state);

    sendJson(res, 200, { ok: true, record, state });
    return;
  }

  if (pathname === "/api/otp/lookup" && req.method === "POST") {
    const now = Date.now();
    if (state.otpFailures.lockedUntil > now) {
      const secs = Math.ceil((state.otpFailures.lockedUntil - now) / 1000);
      sendJson(res, 429, {
        ok: false,
        error: `Too many failed OTP attempts. Locked for ${secs}s.`,
        state
      });
      return;
    }

    const clean = String(body.token || "").replace(/\D/g, "");
    const match = Object.values(state.applications).find((app) => app.token === clean);

    if (!match) {
      const count = state.otpFailures.count + 1;
      const lockedUntil = count >= MAX_OTP_ATTEMPTS ? now + 60 * 1000 : 0;
      state.otpFailures = { count: lockedUntil ? 0 : count, lockedUntil };
      saveState(state);
      sendJson(res, 404, {
        ok: false,
        error: lockedUntil
          ? "5 failed attempts reached. OTP lookup temporarily locked for 60s."
          : `Invalid 6-digit code (${count}/${MAX_OTP_ATTEMPTS} attempts used).`,
        state
      });
      return;
    }

    if (match.otpExpiresAt && match.otpExpiresAt < now) {
      sendJson(res, 410, {
        ok: false,
        error: "This 6-digit OTP has expired (30-min window). Please regenerate at kiosk/app.",
        state
      });
      return;
    }

    state.otpFailures = { count: 0, lockedUntil: 0 };
    saveState(state);
    sendJson(res, 200, { ok: true, record: match, state });
    return;
  }

  if (pathname === "/api/applications/status" && req.method === "POST") {
    const existing = state.applications[body.key];
    if (!existing) {
      sendJson(res, 404, { ok: false, error: "Application not found" });
      return;
    }
    const role = String(body.role || "");
    const actorLower = String(body.actor || "").toLowerCase();
    if (
      body.nextStatus === "APPROVED" &&
      ((role && role !== "Counter Officer") || actorLower.includes("sahayak") || actorLower.includes("citizen"))
    ) {
      sendJson(res, 403, {
        ok: false,
        error: "Access denied: Kiosk Sahayak cannot approve certificates. Only a Counter Officer can approve."
      });
      return;
    }
    const updated = {
      ...existing,
      status: body.nextStatus || existing.status,
      auditTrail: [
        ...existing.auditTrail,
        {
          at: new Date().toLocaleTimeString(),
          actor: body.actor || "Counter Officer",
          action: body.note || `Status changed to ${body.nextStatus}`
        }
      ]
    };
    state.applications[body.key] = updated;
    saveState(state);
    sendJson(res, 200, { ok: true, record: updated, state });
    return;
  }

  if (pathname === "/api/applications/assign-counter" && req.method === "POST") {
    const existing = state.applications[body.key];
    if (!existing) {
      sendJson(res, 404, { ok: false, error: "Application not found" });
      return;
    }
    const sahayakId = String(body.sahayakId || "").trim().toUpperCase();
    const sahayakPin = String(body.sahayakPin || "").trim();
    const counter = String(body.counter || "").trim();
    if (!/^SAH-[A-Z0-9]{2,12}$/.test(sahayakId)) {
      sendJson(res, 400, { ok: false, error: "Enter a valid Unique Sahayak ID (e.g. SAH-104)." });
      return;
    }
    if (sahayakPin !== "1234") {
      sendJson(res, 403, { ok: false, error: "Invalid Sahayak PIN (demo PIN: 1234)." });
      return;
    }
    if (!counter) {
      sendJson(res, 400, { ok: false, error: "Select a target Counter Number." });
      return;
    }
    const updated = {
      ...existing,
      counter,
      assignedBySahayak: sahayakId,
      auditTrail: [
        ...existing.auditTrail,
        {
          at: new Date().toLocaleTimeString(),
          actor: `Kiosk Sahayak (${sahayakId})`,
          action: `Helper approved counter routing to ${counter} (certificate approval remains Officer-only)`
        }
      ]
    };
    state.applications[body.key] = updated;
    saveState(state);
    sendJson(res, 200, { ok: true, record: updated, state });
    return;
  }

  sendJson(res, 404, { ok: false, error: "Unknown API route" });
}

function serveStatic(res, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  let filePath = path.join(DIST_DIR, safePath);

  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, "index.html");
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Frontend build not found. Run npm run build first.");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (url.pathname.startsWith("/api/")) {
    try {
      await handleApi(req, res, url.pathname);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message || "Bad request" });
    }
    return;
  }
  serveStatic(res, url.pathname);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`JanSaarthi server listening on http://0.0.0.0:${PORT}`);
});
