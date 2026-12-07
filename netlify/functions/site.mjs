import { getStore } from "@netlify/blobs";
import { init, getSite, listItems, addLead, tooMany, hit } from "../lib/db.mjs";
import { json, fail, clean, readJson, sniff, clientIp, subpath, esc, notify, randomId, MIME } from "../lib/util.mjs";

export const config = { path: ["/api/site", "/api/site/*", "/sitemap.xml", "/robots.txt"] };

const text = (body, type) => new Response(body, { headers: { "content-type": type, "cache-control": "public, max-age=3600" } });
const MAX_PHOTO = 3 * 1024 * 1024;

export default async (req, context) => {
  try {
    const url = new URL(req.url);
    if (url.pathname === "/robots.txt") return text(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${url.origin}/sitemap.xml\n`, "text/plain");
    if (url.pathname === "/sitemap.xml") {
      const pages = ["", "about.html", "services.html", "projects.html", "contact.html"];
      return text(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${url.origin}/${p}</loc></url>`).join("\n")}\n</urlset>`, "application/xml");
    }

    const route = subpath(url.pathname, "site");

    // Public images (uploaded by admin). Served from persistent Netlify Blobs.
    const img = route.match(/^\/image\/([a-f0-9-]{36}\.(jpg|png|webp))$/);
    if (req.method === "GET" && img) {
      const hit_ = await getStore({ name: "public-images", consistency: "strong" }).get(img[1], { type: "arrayBuffer" });
      if (!hit_) return fail(404, "Not found");
      return new Response(hit_, { headers: { "content-type": MIME[img[2]], "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
    }

    await init();

    if (req.method === "GET" && route === "/content") {
      const [site, services, projects, testimonials, faqs] = await Promise.all([getSite(), listItems("services", true), listItems("projects", true), listItems("testimonials", true), listItems("faqs", true)]);
      return json({ site, services, projects, testimonials, faqs }, 200, { "cache-control": "public, max-age=30" });
    }

    if (req.method === "POST" && route === "/quote") {
      const ip = clientIp(req, context);
      if (await tooMany("quote", ip, 5, 60)) return fail(429, "Too many requests. Please try again later or contact us on WhatsApp.");
      await hit("quote", ip);

      let f = {}, files = [];
      if ((req.headers.get("content-type") || "").includes("multipart/form-data")) {
        const fd = await req.formData();
        for (const [k, v] of fd.entries()) if (typeof v === "string") f[k] = v;
        files = fd.getAll("photos").filter((x) => typeof x !== "string" && x.size > 0);
      } else f = (await readJson(req)) || {};

      if (f.website) return json({ ok: true }); // honeypot: bots fill the hidden field; nothing is stored

      const name = clean(f.name, 100), phone = clean(f.phone, 30), email = clean(f.email, 150).toLowerCase();
      const service = clean(f.service, 60), location = clean(f.location, 150), message = clean(f.message, 3000, true);
      const digits = phone.replace(/\D/g, "");
      if (name.length < 2) return fail(400, "Please enter your name.");
      if (digits.length < 7 || digits.length > 15) return fail(400, "Please enter a valid phone number.");
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(400, "Please enter a valid email address.");
      if (message.length < 10) return fail(400, "Please describe your project (at least 10 characters).");
      if (files.length > 2) return fail(400, "You can attach up to 2 photos.");

      const store = getStore({ name: "lead-uploads", consistency: "strong" }), keys = [];
      for (const file of files) {
        if (file.size > MAX_PHOTO) return fail(400, "Each photo must be under 3 MB.");
        const buf = await file.arrayBuffer(), type = sniff(buf);
        if (!type) return fail(400, "Photos must be JPG, PNG or WebP images.");
        const key = `${randomId()}.${type}`;
        await store.set(key, buf);
        keys.push(key);
      }
      const id = await addLead({ name, phone, email, service, location, message, images: keys });
      await notify(`New quote request: ${name} (${service || "General"})`,
        `<h2>New quotation enquiry #${id}</h2><p><b>Name:</b> ${esc(name)}<br><b>Phone:</b> ${esc(phone)}<br><b>Email:</b> ${esc(email)}<br><b>Service:</b> ${esc(service)}<br><b>Location:</b> ${esc(location)}</p><p>${esc(message).replace(/\n/g, "<br>")}</p><p>Photos attached: ${keys.length}. View it in the admin dashboard.</p>`);
      return json({ ok: true, id }, 201);
    }
    return fail(404, "Not found");
  } catch (e) {
    console.error("site function error:", e);
    return fail(500, "Something went wrong. Please try again shortly.");
  }
};
