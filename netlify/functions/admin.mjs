import { getStore } from "@netlify/blobs";
import { init, getSite, saveSite, listItems, addItem, findItem, updateItem, deleteItem, listLeads, getLead, updateLead, deleteLead, getAdmin, createAdmin, saveAdmin, tooMany, hit, clearHits } from "../lib/db.mjs";
import { hashPassword, verifyPassword, makeCookie, clearCookie, readSession, fingerprint, safeEqual } from "../lib/auth.mjs";
import { json, fail, clean, readJson, sniff, clientIp, subpath, isUrl, slugify, randomId, MIME } from "../lib/util.mjs";
import { DEFAULT_SITE } from "../lib/defaults.mjs";

export const config = { path: ["/api/admin", "/api/admin/*"] };

const STATUSES = ["New", "Contacted", "Quoted", "Won", "Lost"];
const SCHEMA = {
  services: { title: ["s", 120], slug: ["slug"], summary: ["s", 300], description: ["t", 3000], benefits: ["a", 200], image: ["url"], whatsappMessage: ["s", 300] },
  projects: { title: ["s", 120], category: ["s", 40], description: ["t", 2000], location: ["s", 120], completed: ["s", 60], images: ["ia"], placeholder: ["b"] },
  testimonials: { name: ["s", 100], role: ["s", 100], text: ["t", 1000] },
  faqs: { question: ["s", 250], answer: ["t", 1500] },
};
const urlOnly = (v) => (isUrl(String(v || "")) ? String(v) : "");

function cleanItem(kind, b) {
  const out = {};
  for (const [k, [t, n]] of Object.entries(SCHEMA[kind])) {
    const v = b[k];
    out[k] = t === "s" ? clean(v, n) : t === "t" ? clean(v, n, true)
      : t === "a" ? (Array.isArray(v) ? v : []).slice(0, 20).map((x) => clean(x, n)).filter(Boolean)
      : t === "url" ? urlOnly(v)
      : t === "ia" ? (Array.isArray(v) ? v : []).map(urlOnly).filter(Boolean).slice(0, 12)
      : t === "slug" ? slugify(clean(v || b.title, 60)) : !!v;
  }
  return out;
}
// Whitelist-by-template: only keys present in DEFAULT_SITE are ever saved.
function cleanSite(input, tpl, key = "") {
  const out = {};
  for (const [k, d] of Object.entries(tpl)) {
    const v = input?.[k];
    if (Array.isArray(d)) out[k] = (Array.isArray(v) ? v : []).slice(0, 30).map((x) => clean(x, 400)).filter(Boolean);
    else if (d && typeof d === "object") out[k] = cleanSite(v, d, k);
    else if (k === "whatsapp") out[k] = String(v ?? "").replace(/\D/g, "").slice(0, 15);
    else if (/^(facebook|instagram|tiktok|linkedin|heroImage|siteUrl)$/.test(k)) out[k] = urlOnly(v);
    else if (k === "analyticsId") out[k] = /^G-[A-Z0-9]{4,15}$/.test(String(v)) ? String(v) : "";
    else out[k] = clean(v, 1500, true);
  }
  return out;
}

async function requireAdmin(req) {
  const s = readSession(req);
  if (!s) return null;
  const a = await getAdmin();
  return a && fingerprint(a.pass_hash) === s.v ? a : null;
}

export default async (req, context) => {
  try {
    const url = new URL(req.url), route = subpath(url.pathname, "admin"), method = req.method;
    await init();

    // CSRF defence: state-changing calls need a custom header (not sendable cross-site without CORS) and a same-origin Origin.
    if (!["GET", "HEAD"].includes(method)) {
      const origin = req.headers.get("origin");
      if (req.headers.get("x-requested-with") !== "fetch" || (origin && new URL(origin).host !== url.host)) return fail(403, "Request blocked.");
    }
    const ip = clientIp(req, context);

    // ---- Public auth routes ----
    if (method === "POST" && route === "/setup") {
      const b = (await readJson(req)) || {};
      if (await getAdmin()) return fail(403, "Setup is already complete.");
      if (await tooMany("setup", ip, 5, 60)) return fail(429, "Too many attempts. Try again later.");
      await hit("setup", ip);
      const expected = process.env.SETUP_TOKEN || "";
      if (expected.length < 16 || !safeEqual(b.token || "", expected)) return fail(403, "Invalid setup token.");
      const email = clean(b.email, 150).toLowerCase(), pw = String(b.password || "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(400, "Enter a valid email.");
      if (pw.length < 12) return fail(400, "Password must be at least 12 characters.");
      const a = await createAdmin(email, await hashPassword(pw));
      if (!a) return fail(403, "Setup is already complete.");
      return json({ ok: true }, 201, { "set-cookie": makeCookie(a) });
    }
    // Forgotten password: the site owner proves ownership with SETUP_TOKEN (set in Netlify), then chooses a new password.
    if (method === "POST" && route === "/reset") {
      if (await tooMany("reset", ip, 5, 60)) return fail(429, "Too many attempts. Try again later.");
      await hit("reset", ip);
      const b = (await readJson(req)) || {}, expected = process.env.SETUP_TOKEN || "";
      if (expected.length < 16 || !safeEqual(b.token || "", expected)) return fail(403, "Invalid reset token.");
      const a = await getAdmin();
      if (!a) return fail(400, "No admin account exists yet. Use First-time setup.");
      const pw = String(b.password || ""), em = clean(b.email, 150).toLowerCase();
      if (pw.length < 12) return fail(400, "Password must be at least 12 characters.");
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return fail(400, "Enter a valid email.");
      const next = { ...a, pass_hash: await hashPassword(pw), email: em || a.email };
      await saveAdmin(next);
      return json({ ok: true }, 200, { "set-cookie": makeCookie(next) });
    }
    if (method === "POST" && route === "/login") {
      if (await tooMany("login", ip, 5, 15)) return fail(429, "Too many failed attempts. Try again in 15 minutes.");
      const b = (await readJson(req)) || {};
      const a = await getAdmin(), match = a && a.email === clean(b.email, 150).toLowerCase();
      const ok = await verifyPassword(String(b.password || ""), a?.pass_hash || "s1$00$00");
      if (!match || !ok) { await hit("login", ip); return fail(401, "Incorrect email or password."); }
      await clearHits("login", ip);
      return json({ ok: true, email: a.email }, 200, { "set-cookie": makeCookie(a) });
    }
    if (method === "POST" && route === "/logout") return json({ ok: true }, 200, { "set-cookie": clearCookie() });

    // ---- Everything below requires a valid session ----
    const admin = await requireAdmin(req);
    if (!admin) return fail(401, "Please sign in.");
    const m = (re) => route.match(re);
    let x;

    if (method === "GET" && route === "/me") return json({ email: admin.email });

    if (method === "GET" && route === "/bootstrap") {
      const [site, services, projects, testimonials, faqs, leads] = await Promise.all([getSite(), ...["services", "projects", "testimonials", "faqs"].map((k) => listItems(k, false)), listLeads()]);
      const stats = {}; leads.forEach((l) => (stats[l.status] = (stats[l.status] || 0) + 1));
      return json({ site, items: { services, projects, testimonials, faqs }, stats });
    }
    if (method === "PUT" && route === "/settings") {
      const b = (await readJson(req)) || {};
      const next = cleanSite(b.site, DEFAULT_SITE);
      await saveSite(next);
      return json({ ok: true, site: next });
    }

    if (method === "POST" && (x = m(/^\/items\/(services|projects|testimonials|faqs)$/))) {
      const b = (await readJson(req)) || {};
      const id = await addItem(x[1], cleanItem(x[1], b), Number.isInteger(b.position) ? b.position : 99, b.published !== false);
      return json({ ok: true, id }, 201);
    }
    if ((method === "PUT" || method === "DELETE") && (x = m(/^\/items\/(\d+)$/))) {
      const id = Number(x[1]);
      const row = await findItem(id);
      if (!row) return fail(404, "Item not found.");
      const b = (await readJson(req)) || {};
      if (method === "DELETE") {
        if (b.confirm !== true) return fail(400, "Deletion must be confirmed.");
        await deleteItem(id);
      } else {
        await updateItem(id, cleanItem(row.kind, b), Number.isInteger(b.position) ? b.position : 99, b.published !== false);
      }
      return json({ ok: true });
    }

    if (method === "POST" && route === "/upload") {
      const file = (await req.formData()).get("file");
      if (!file || typeof file === "string") return fail(400, "No file received.");
      if (file.size > 4 * 1024 * 1024) return fail(400, "Image must be under 4 MB.");
      const buf = await file.arrayBuffer(), type = sniff(buf);
      if (!type) return fail(400, "Only JPG, PNG or WebP images are allowed.");
      const name = `${randomId()}.${type}`;
      await getStore({ name: "public-images", consistency: "strong" }).set(name, buf);
      return json({ ok: true, url: `/api/site/image/${name}` }, 201);
    }
    if (method === "GET" && (x = m(/^\/file\/([a-f0-9-]{36}\.(jpg|png|webp))$/))) {
      const data = await getStore({ name: "lead-uploads", consistency: "strong" }).get(x[1], { type: "arrayBuffer" });
      return data ? new Response(data, { headers: { "content-type": MIME[x[2]], "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" } }) : fail(404, "Not found");
    }

    if (method === "GET" && route === "/leads") {
      const p = url.searchParams, status = STATUSES.includes(p.get("status")) ? p.get("status") : null, service = clean(p.get("service"), 60) || null;
      const rows = await listLeads({ status, service, q: clean(p.get("q"), 80) });
      return json({ leads: rows });
    }
    if ((method === "PATCH" || method === "DELETE") && (x = m(/^\/leads\/(\d+)$/))) {
      const id = Number(x[1]), b = (await readJson(req)) || {};
      if (method === "DELETE") {
        if (b.confirm !== true) return fail(400, "Deletion must be confirmed.");
        const lead = await getLead(id);
        for (const k of lead?.images || []) await getStore({ name: "lead-uploads", consistency: "strong" }).delete(k).catch(() => {});
        await deleteLead(id);
      } else {
        if (!STATUSES.includes(b.status)) return fail(400, "Invalid status.");
        if (!(await updateLead(id, { status: b.status, notes: clean(b.notes, 4000, true) }))) return fail(404, "Enquiry not found.");
      }
      return json({ ok: true });
    }

    if (method === "POST" && route === "/password") {
      const b = (await readJson(req)) || {}, pw = String(b.newPassword || "");
      if (!(await verifyPassword(String(b.current || ""), admin.pass_hash))) return fail(400, "Current password is incorrect.");
      if (pw.length < 12) return fail(400, "New password must be at least 12 characters.");
      const hash = await hashPassword(pw);
      await saveAdmin({ ...admin, pass_hash: hash });
      return json({ ok: true }, 200, { "set-cookie": makeCookie({ id: admin.id, pass_hash: hash }) });
    }
    return fail(404, "Not found");
  } catch (e) {
    console.error("admin function error:", e);
    return fail(500, "Server error. Please try again.");
  }
};
