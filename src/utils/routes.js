const SECTIONS = new Set(["dashboard", "app", "kiosk", "desk"]);

function normalizeSection(seg, fallback = "dashboard") {
  const clean = String(seg || "").trim().toLowerCase();
  if (SECTIONS.has(clean)) return clean;
  return fallback;
}

/**
 * Parse window.location.pathname into { portal, section, urlId }.
 * portal: "citizen" | "sahayak" | "officer" | "pdf"
 */
export function parsePortalPath(pathname = "/") {
  const raw = String(pathname || "/").split("?")[0];
  const segments = raw.split("/").filter(Boolean);

  if (segments[0] === "pdf" || segments[0] === "slip") {
    return { portal: "pdf", section: "pdf", urlId: "" };
  }

  if (segments[0] === "officer") {
    const sub = segments[1];
    return {
      portal: "officer",
      section: normalizeSection(sub, "dashboard"),
      urlId: ""
    };
  }

  if (segments[0] === "sahayak") {
    const seg1 = segments[1];
    const seg2 = segments[2];
    if (!seg1) {
      return { portal: "sahayak", section: "dashboard", urlId: "" };
    }
    if (SECTIONS.has(seg1.toLowerCase())) {
      return { portal: "sahayak", section: seg1.toLowerCase(), urlId: "" };
    }
    return {
      portal: "sahayak",
      section: normalizeSection(seg2, "dashboard"),
      urlId: decodeURIComponent(seg1)
    };
  }

  if (segments[0] === "citizen") {
    const seg1 = segments[1];
    const seg2 = segments[2];
    if (!seg1) {
      return { portal: "citizen", section: "dashboard", urlId: "" };
    }
    if (SECTIONS.has(seg1.toLowerCase())) {
      return { portal: "citizen", section: seg1.toLowerCase(), urlId: "" };
    }
    return {
      portal: "citizen",
      section: normalizeSection(seg2, "dashboard"),
      urlId: decodeURIComponent(seg1)
    };
  }

  if (segments.length === 1 && SECTIONS.has(segments[0].toLowerCase())) {
    return { portal: "citizen", section: segments[0].toLowerCase(), urlId: "" };
  }

  return { portal: "citizen", section: "dashboard", urlId: "" };
}

/**
 * Build canonical portal URL matching:
 * - /citizen (or /citizen/<citizen-login-id>/app|kiosk|desk)
 * - /sahayak/<sahayak-id> (or /sahayak/<sahayak-id>/app|kiosk|desk)
 * - /officer/desk (or /officer, /officer/app, /officer/kiosk)
 * - /pdf
 */
export function buildPortalPath({ portal, section = "dashboard", user = null }) {
  if (portal === "pdf") return "/pdf";

  const cleanSection = normalizeSection(section, "dashboard");

  if (portal === "officer") {
    if (user?.role !== "Counter Officer") return "/officer";
    return cleanSection === "dashboard" ? "/officer" : `/officer/${cleanSection}`;
  }

  if (portal === "sahayak") {
    if (user?.role !== "Kiosk Sahayak") return "/sahayak";
    const id = encodeURIComponent(user.sahayakId || "SAH-104");
    return cleanSection === "dashboard" ? `/sahayak/${id}` : `/sahayak/${id}/${cleanSection}`;
  }

  // Citizen portal
  const citizenId = user?.role === "Citizen" && user?.loginId ? encodeURIComponent(user.loginId) : "";
  if (citizenId) {
    return cleanSection === "dashboard" ? `/citizen/${citizenId}` : `/citizen/${citizenId}/${cleanSection}`;
  }
  return cleanSection === "dashboard" ? "/citizen" : `/citizen/${cleanSection}`;
}
