function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function buildPdfFromJpeg(jpegBytes, imgWidth, imgHeight) {
  const encoder = new TextEncoder();
  const chunks = [];
  let byteOffset = 0;
  const offsets = [0];

  const pushBytes = (bytes) => {
    chunks.push(bytes);
    byteOffset += bytes.length;
  };
  const pushStr = (str) => pushBytes(encoder.encode(str));
  const beginObj = (id) => {
    offsets[id] = byteOffset;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => pushStr("endobj\n");

  // Header with binary comment bytes
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  beginObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\n");
  endObj();

  beginObj(2);
  pushStr("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\n");
  endObj();

  const pageW = 595;
  const pageH = 842;

  beginObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\n`
  );
  endObj();

  beginObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr("\nendstream\n");
  endObj();

  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  beginObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\n`);
  endObj();

  const xrefOffset = byteOffset;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr("0000000000 65535 f \n");
  for (let id = 1; id < offsets.length; id += 1) {
    pushStr(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const out = new Uint8Array(byteOffset);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return new Blob([out], { type: "application/pdf" });
}

export function createApplicationPdfBlob(record, meta = {}) {
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // White A4 backdrop
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, width, 196);

  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(84, 72, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 42px system-ui, -apple-system, sans-serif";
  ctx.fillText("JanSaarthi · Official Civic Receipt", 112, 86);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 24px system-ui, -apple-system, sans-serif";
  ctx.fillText("Digital Government Services Portal · jansaarthi.gov.in (Read-Only Slip PDF)", 112, 134);

  if (meta.sessionId) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 20px ui-monospace, monospace";
    ctx.fillText(`Desk Ref: ${meta.sessionId}`, 112, 168);
  }

  // Token & Status Highlight Box
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.fillRect(72, 236, width - 144, 178);
  ctx.strokeRect(72, 236, width - 144, 178);

  ctx.fillStyle = "#64748b";
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.fillText("DESK TOKEN / OTP", 104, 282);
  ctx.fillText("REPRESENTATIVE CODE", 470, 282);
  ctx.fillText("APPLICATION STATUS", 860, 282);

  ctx.fillStyle = "#1d4ed8";
  ctx.font = "800 54px ui-monospace, monospace";
  ctx.fillText(`#${record.token || "------"}`, 104, 356);

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 42px ui-monospace, monospace";
  ctx.fillText(record.repCode || "REP-0000", 470, 352);

  const statusText = String(record.status || "SUBMITTED");
  ctx.fillStyle = statusText === "APPROVED" ? "#15803d" : statusText === "UNDER_REVIEW" ? "#b45309" : "#1d4ed8";
  ctx.font = "800 32px system-ui, sans-serif";
  ctx.fillText(statusText, 860, 348);

  // Key Application Table
  const rows = [
    ["Service", record.serviceName || "Civic Certificate"],
    ["Department & Counter", `${record.department || "Civic Dept"} · ${record.counter || "Counter 1"}`],
    ["Applicant Name", record.applicantName || "Citizen Applicant"],
    ["Aadhaar e-KYC (Masked)", record.maskedAadhaar || "XXXX-XXXX-0000"],
    ["Date of Birth", record.dob || "—"],
    ["Request Type", `${record.requestKind || "NEW"} (${record.verificationMethod || "Aadhaar OTP"})`]
  ];
  for (const [k, v] of Object.entries(record.fields || {})) {
    const label = k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
    rows.push([label, String(v)]);
  }

  let y = 456;
  const rowWidth = width - 144;
  ctx.font = "600 24px system-ui, sans-serif";
  for (const [label, val] of rows) {
    const wrapped = wrapLines(ctx, val, 610);
    const rowH = Math.max(58, wrapped.length * 32 + 24);
    if (y + rowH > 1420) break;

    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(72, y, 400, rowH);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(472, y, rowWidth - 400, rowH);
    ctx.strokeStyle = "#e2e8f0";
    ctx.strokeRect(72, y, 400, rowH);
    ctx.strokeRect(472, y, rowWidth - 400, rowH);

    ctx.fillStyle = "#334155";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText(label, 92, y + 36);

    ctx.fillStyle = "#0f172a";
    ctx.font = "500 24px system-ui, sans-serif";
    wrapped.forEach((line, idx) => {
      ctx.fillText(line, 496, y + 36 + idx * 32);
    });
    y += rowH;
  }

  // Audit Trail Summary
  y += 34;
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 26px system-ui, sans-serif";
  ctx.fillText("Verification & Audit Log", 72, y);
  y += 18;

  const entries = (record.auditTrail || []).slice(-4);
  for (const entry of entries) {
    y += 38;
    if (y > 1540) break;
    ctx.fillStyle = "#475569";
    ctx.font = "500 21px system-ui, sans-serif";
    const line = `• [${entry.at || "Recorded"}] ${entry.actor || "System"}: ${entry.action || ""}`;
    const trimmed = line.length > 94 ? `${line.slice(0, 91)}...` : line;
    ctx.fillText(trimmed, 82, y);
  }

  // Privacy / Read-Only Footer Banner
  ctx.fillStyle = "#eff6ff";
  ctx.strokeStyle = "#bfdbfe";
  ctx.fillRect(72, 1584, rowWidth, 108);
  ctx.strokeRect(72, 1584, rowWidth, 108);
  ctx.fillStyle = "#1e3a8a";
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText("READ-ONLY PDF COPY — NO MOBILE EDIT SESSION OPENED", 96, 1628);
  ctx.fillStyle = "#334155";
  ctx.font = "500 20px system-ui, sans-serif";
  ctx.fillText(
    `Generated ${new Date().toLocaleString()} · Verify at counter with Token #${record.token || "------"}`,
    96,
    1666
  );

  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  const base64 = dataUrl.split(",")[1];
  const jpegBytes = base64ToUint8Array(base64);
  return buildPdfFromJpeg(jpegBytes, width, height);
}

export function downloadApplicationPdf(record, meta = {}) {
  const blob = createApplicationPdfBlob(record, meta);
  const url = URL.createObjectURL(blob);
  const filename = `JanSaarthi-Slip-${record.token || "receipt"}.pdf`;
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return filename;
}
