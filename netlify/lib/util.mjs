import crypto from "node:crypto";

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
export const fail = (status, message) => json({ error: message }, status);
export const readJson = async (req) => { try { return await req.json(); } catch { return null; } };

// Strip control chars and HTML tags, collapse whitespace (unless multiline), cap length.
export const clean = (v, max = 200, multi = false) => {
  let s = String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/<[^>]*>/g, "");
  if (!multi) s = s.replace(/\s+/g, " ");
  return s.trim().slice(0, max);
};
export const isUrl = (v) => /^(https:\/\/[^\s"'<>]+|\/api\/site\/image\/[\w.-]+|\/assets\/images\/[\w.-]+)$/.test(v);
export const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Detect real image type from file bytes (never trust extension or declared MIME).
export const sniff = (buf) => {
  const b = new Uint8Array(buf.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  return null;
};
export const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export const clientIp = (req, context) => req.headers.get("x-nf-client-connection-ip") || context?.ip || "unknown";
export const subpath = (pathname, fn) => pathname.replace(new RegExp(`^/(api/${fn}|\\.netlify/functions/${fn})`), "").replace(/\/+$/, "") || "/";

export const deepMerge = (base, extra) => {
  if (Array.isArray(base) || typeof base !== "object" || base === null) return extra ?? base;
  const out = { ...base };
  for (const k of Object.keys(extra || {})) out[k] = k in base ? deepMerge(base[k], extra[k]) : extra[k];
  return out;
};

// Optional email notification through Resend. Never throws.
export async function notify(subject, html) {
  const key = process.env.RESEND_API_KEY, to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM || "Website <onboarding@resend.dev>", to: [to], subject, html }),
      signal: AbortSignal.timeout(6000),
    });
    return r.ok;
  } catch { return false; }
}
export const randomId = () => crypto.randomUUID();
