(() => {
  const NS = "http://www.w3.org/2000/svg";
  const PAGE = document.body.dataset.page;
  const h = (t, a = {}, ...c) => {
    const e = document.createElement(t);
    for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v); }
    c.flat(9).forEach((x) => x != null && x !== false && e.append(x.nodeType ? x : document.createTextNode(x)));
    return e;
  };
  // Icons are fixed, trusted SVG path strings (never user content).
  const P = {
    hammer: '<path d="m15 12-8.4 8.4a1.4 1.4 0 0 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-2-2a2 2 0 0 1-.6-1.4V7l-2.3-2.3a6 6 0 0 0-4.2-1.7L9 3l1 .8A6 6 0 0 1 12 8.4V10l2 2h1.2a2 2 0 0 1 1.4.6l2 2"/>',
    maintenance: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    renovations: '<path d="M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    "roof-repairs": '<path d="M2 12 12 4l10 8M5 10v10h14V10M9 20v-5M15 20v-5"/>',
    drywall: '<rect x="3" y="4" width="18" height="16"/><path d="M3 12h18M9 4v8M15 12v8"/>',
    ceilings: '<path d="M3 4h18v6H3zM8 4v6M13 4v6M18 4v6M6 10v4M12 10v8M18 10v4"/>',
    building: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01"/>',
    plastering: '<path d="M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5"/>',
    painting: '<rect x="3" y="3" width="14" height="6" rx="1"/><path d="M17 6h3v5H11v4M9 15h4v6H9z"/>',
    paving: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>',
    tiling: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    wa: '<path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3L3 21z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2L9 9z"/>',
  };
  const ic = (n) => { const s = h("span", { class: "ic", "aria-hidden": "true" }); s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.hammer}</svg>`; return s; };
  const shrink = (f) => new Promise((res) => {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 900e3) return res(f);
    const i = new Image();
    i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); c.toBlob((b) => res(b || f), "image/jpeg", 0.82); };
    i.onerror = () => res(f); i.src = URL.createObjectURL(f);
  });

  let D = null, B = {};
  const slugOf = (c) => (D.services.find((s) => s.title === c) || {}).slug || "";
  const wa = (msg) => `https://wa.me/${(B.whatsapp || "").replace(/\D/g, "")}?text=${encodeURIComponent(msg || B.whatsappMessage || "")}`;
  const quoteUrl = (slug) => `/contact.html${slug ? `?service=${encodeURIComponent(slug)}` : ""}#quote`;
  const btnQuote = (t = "Request a Quote", cls = "", slug) => h("a", { class: `btn ${cls}`, href: quoteUrl(slug) }, t);
  const btnWa = (t = "WhatsApp Us", cls = "ghost", msg) => h("a", { class: `btn ${cls}`, href: wa(msg), target: "_blank", rel: "noopener" }, ic("wa"), t);
  const head = (title, text) => h("div", { class: "sec-head" }, h("h2", {}, title), text && h("p", {}, text));
  const sec = (cls, ...c) => h("section", { class: `sec ${cls}` }, h("div", { class: "wrap" }, c));
  const split = (line) => { const i = line.indexOf(":"); return i > 0 && i < 60 ? [line.slice(0, i), line.slice(i + 1).trim()] : ["", line]; };
  const imgBg = (u) => (u ? `background-image:url("${u}")` : null);
  const media = (svc) => h("div", { class: `media ${svc.image ? "" : "ph"}`, style: imgBg(svc.image), role: svc.image ? "img" : null, "aria-label": svc.image ? `${svc.title} work by ${B.name}` : null }, !svc.image && ic(svc.slug));

  // ---------- Layout ----------
  function layout() {
    const nav = [["Home", "/"], ["About", "/about.html"], ["Services", "/services.html"], ["Projects", "/projects.html"], ["Contact", "/contact.html"]];
    const here = location.pathname.replace(/\/index\.html$/, "/");
    const links = h("nav", { class: "links", id: "nav", "aria-label": "Main" }, nav.map(([t, u]) => h("a", { href: u, "aria-current": here === u ? "page" : null }, t)), btnQuote("Get a Quote"));
    const burger = h("button", { class: "burger", "aria-label": "Menu", "aria-expanded": "false", onclick: () => { const o = links.classList.toggle("open"); burger.setAttribute("aria-expanded", o); } }, "\u2630");
    document.body.prepend(h("header", { class: "top" }, h("div", { class: "wrap nav" }, h("a", { class: "brand", href: "/" }, h("span", { class: "mark" }, ic("hammer")), B.shortName || B.name || "Martin Painting & Building"), burger, links)));
    const soc = Object.entries(D?.site.social || {}).filter(([, v]) => v);
    document.body.append(
      h("footer", {}, h("div", { class: "wrap" }, h("div", { class: "g" },
        h("div", {}, h("h3", {}, B.name), h("p", {}, B.tagline), h("p", {}, "Request a quotation by phone, WhatsApp or online.")),
        h("div", {}, h("h3", {}, "Explore"), nav.map(([t, u]) => h("a", { href: u }, t))),
        h("div", {}, h("h3", {}, "Contact"), [B.phone, B.phone2].filter(Boolean).map((n) => h("a", { href: `tel:${n.replace(/[^\d+]/g, "")}` }, n)), B.email && h("a", { href: `mailto:${B.email}` }, B.email), h("a", { href: wa(), target: "_blank", rel: "noopener" }, "WhatsApp"), h("span", {}, B.address), soc.map(([k, v]) => h("a", { href: v, target: "_blank", rel: "noopener noreferrer" }, k[0].toUpperCase() + k.slice(1))))),
        h("p", { class: "legal" }, `\u00A9 ${new Date().getFullYear()} ${B.name}. All rights reserved.`))),
      h("a", { class: "wa", href: wa(), target: "_blank", rel: "noopener", "aria-label": "Chat with us on WhatsApp" }, ic("wa")));
  }

  // ---------- Page builders ----------
  const serviceCards = (S) => h("div", { class: "grid" }, S.map((s) => h("article", { class: "card" }, ic(s.slug), h("h3", {}, s.title), h("p", {}, s.summary), h("a", { class: "more", href: `/services.html#${s.slug}` }, `More about ${s.title.toLowerCase()}`))));
  const projCard = (p) => h("button", { class: "proj", type: "button", onclick: () => openProject(p) },
    h("div", { class: `media ${p.images[0] ? "" : "ph"}`, style: imgBg(p.images[0]) }, !p.images[0] && ic(slugOf(p.category))),
    h("div", { class: "body" }, h("h3", {}, p.title), h("small", {}, [p.category, p.location].filter(Boolean).join(" - ")), p.placeholder && h("span", { class: "badge" }, "Placeholder")));
  function openProject(p) {
    const d = h("dialog", { "aria-label": p.title }, h("div", { class: "in" }, h("button", { class: "x", "aria-label": "Close", onclick: () => d.close() }, "\u00D7"), h("h3", {}, p.title),
      h("p", {}, [p.category, p.location, p.completed && `Completed ${p.completed}`].filter(Boolean).join(" - ")), p.images.map((u) => h("img", { src: u, alt: `${p.title} - ${p.category} project`, loading: "lazy" })), h("p", {}, p.description), h("p", {}, btnQuote("Discuss Your Project", "dark", slugOf(p.category)))));
    d.addEventListener("close", () => d.remove()); d.addEventListener("click", (e) => e.target === d && d.close()); document.body.append(d); d.showModal();
  }
  const faqs = (F) => F.length ? h("div", {}, F.map((f) => h("details", {}, h("summary", {}, f.question), h("p", {}, f.answer)))) : null;
  const whyBlock = (lines) => h("div", { class: "why" }, lines.map((l) => { const [t, x] = split(l); return h("div", {}, t && h("h3", {}, t), h("p", {}, x)); }));
  const ctaBand = (t, x) => h("section", { class: "cta" }, h("div", { class: "wrap" }, h("h2", {}, t), h("p", {}, x), h("div", { class: "row" }, btnQuote("Contact Us Today", "dark"), btnWa("WhatsApp Us", "line"))));

  const pages = {
    home() {
      const s = D.site, H = s.home, hero = H.heroImage;
      const hs = h("section", { class: `hero ${hero ? "" : "noimg"}`, style: imgBg(hero) }, h("div", { class: "wrap" }, h("h1", {}, H.heroTitle), h("p", {}, H.heroText),
        h("div", { class: "row" }, btnQuote("Request a Quote"), btnWa("WhatsApp Contact"), h("a", { class: "btn ghost", href: "/services.html" }, "Explore Our Services"))));
      const feat = D.projects.slice(0, 6);
      return [hs, sec("", head("Our services", "Painting, building and home maintenance."), serviceCards(D.services)),
        sec("dark", head("Why choose us"), whyBlock(H.why)),
        feat.length && sec("alt", head("Featured projects"), h("div", { class: "grid" }, feat.map(projCard)), h("p", { style: "margin-top:24px" }, h("a", { class: "btn line", href: "/projects.html" }, "View all projects"))),
        D.testimonials.length && sec("", head("What customers say"), h("div", { class: "grid" }, D.testimonials.map((t) => h("blockquote", { class: "quote" }, h("p", {}, `\u201C${t.text}\u201D`), h("small", {}, [t.name, t.role].filter(Boolean).join(", "))))))
        , ctaBand(H.ctaTitle, H.ctaText)];
    },
    about() {
      const A = D.site.about;
      return [pageHead("About " + B.name, "Neat work. Honest quotations."),
        sec("", h("p", { style: "font-size:1.15rem" }, A.intro)),
        sec("alt", h("div", { class: "pair" }, h("div", { class: "card" }, h("h3", {}, "Our mission"), h("p", {}, A.mission)), h("div", { class: "card" }, h("h3", {}, "Our vision"), h("p", {}, A.vision)))),
        sec("", head("Our values"), h("div", { class: "grid" }, A.values.map((v) => { const [t, x] = split(v); return h("div", { class: "card" }, h("h3", {}, t || "Value"), h("p", {}, x)); }))),
        sec("dark", head("Why customers choose us"), h("ul", { class: "ticks" }, A.why.map((w) => h("li", {}, ic("check"), w)))), ctaBand("Discuss your project", "Send us the details and we will get back to you with a quotation.")];
    },
    services() {
      return [pageHead("Our services", "Painting, building and home maintenance in Brits and Pretoria."),
        h("div", { class: "wrap" }, D.services.map((s) => h("article", { class: "svc", id: s.slug }, media(s), h("div", {}, h("h2", {}, s.title), h("p", {}, s.description),
          h("ul", { class: "ticks", style: "margin-top:14px" }, s.benefits.map((b) => h("li", {}, ic("check"), b))),
          h("div", { class: "row" }, btnQuote("Request a Quotation", "dark", s.slug), btnWa("WhatsApp Enquiry", "line", s.whatsappMessage)))))),
        sec("alt", head("Frequently asked questions"), faqs(D.faqs)), ctaBand("Get a quote", "Tell us about your project and location.")];
    },
    projects() {
      const cats = ["All", ...new Set(D.projects.map((p) => p.category).filter(Boolean))];
      const grid = h("div", { class: "grid" }), pills = h("div", { class: "pills", role: "group", "aria-label": "Filter projects" });
      const draw = (c) => { grid.replaceChildren(...D.projects.filter((p) => c === "All" || p.category === c).map(projCard)); [...pills.children].forEach((b) => b.setAttribute("aria-pressed", b.textContent === c)); if (!grid.children.length) grid.append(h("p", { class: "empty" }, "No projects in this category yet.")); };
      cats.forEach((c) => pills.append(h("button", { class: "pill", type: "button", onclick: () => draw(c) }, c)));
      draw("All");
      return [pageHead("Our projects", "A selection of our painting and building work."), sec("", pills, grid), ctaBand("Have a project in mind?", "Request a quotation and tell us what you need.")];
    },
    contact() {
      const qs = new URLSearchParams(location.search).get("service") || "";
      const opts = D.services.map((s) => s.title), sel = h("select", { name: "service", required: true }, h("option", { value: "" }, "Select a service"), opts.map((o) => h("option", { value: o, selected: o.toLowerCase() === qs.toLowerCase() }, o)), h("option", { value: "Other" }, "Other"));
      const msg = h("div", { class: "msg", role: "status", "aria-live": "polite" }), photos = h("input", { type: "file", name: "photos", accept: "image/jpeg,image/png,image/webp", multiple: true });
      const btn = h("button", { class: "btn", type: "submit" }, "Request a Quote");
      const form = h("form", { class: "q", id: "quote", novalidate: true }, h("h2", {}, "Request a quotation"),
        h("div", { class: "two" }, h("label", {}, "Your name", h("input", { name: "name", required: true, autocomplete: "name", maxlength: 100 })), h("label", {}, "Phone number", h("input", { name: "phone", type: "tel", required: true, autocomplete: "tel", maxlength: 30 }))),
        h("div", { class: "two" }, h("label", {}, "Email address (optional)", h("input", { name: "email", type: "email", autocomplete: "email", maxlength: 150 })), h("label", {}, "Service required", sel)),
        h("label", {}, "Project location", h("input", { name: "location", maxlength: 150, placeholder: "Suburb or town" })),
        h("label", {}, "Project description", h("textarea", { name: "message", required: true, maxlength: 3000, placeholder: "What needs to be done? Rough sizes help." })),
        h("label", {}, "Photos (optional, up to 2)", photos), h("div", { class: "hp", "aria-hidden": "true" }, h("input", { name: "website", tabindex: "-1", autocomplete: "off" })), msg, h("div", {}, btn));
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); msg.className = "msg"; btn.disabled = true; btn.textContent = "Sending...";
        try {
          const fd = new FormData(form); fd.delete("photos");
          for (const f of [...photos.files].slice(0, 2)) fd.append("photos", await shrink(f), "photo.jpg");
          const r = await fetch("/api/site/quote", { method: "POST", body: fd }), d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || "Could not send your request.");
          form.reset(); msg.className = "msg ok"; msg.textContent = "Thank you. Your request has been received and we will contact you soon.";
        } catch (err) { msg.className = "msg err"; msg.textContent = err.message + " You can also reach us on WhatsApp."; }
        btn.disabled = false; btn.textContent = "Request a Quote";
      });
      const info = h("aside", { class: "card info" }, h("h3", {}, "Contact details"), [B.phone, B.phone2].filter(Boolean).map((n) => h("a", { href: `tel:${n.replace(/[^\d+]/g, "")}` }, ic("phone"), `${n} (call or WhatsApp)`)), B.email && h("a", { href: `mailto:${B.email}` }, ic("mail"), B.email),
        B.contactName && h("p", {}, ic("check"), `Contact person: ${B.contactName}`), B.address && h("p", {}, ic("pin"), B.address), B.hours && h("p", {}, ic("clock"), B.hours), (B.areas || []).length > 0 && h("div", {}, h("strong", {}, "Areas we serve"), h("ul", { class: "ticks" }, B.areas.map((a) => h("li", {}, ic("check"), a)))), btnWa("WhatsApp Us", "dark"));
      return [pageHead("Contact us", "Request a quotation or ask us a question."), sec("", h("div", { class: "cols" }, form, info))];
    },
  };
  const pageHead = (t, x) => h("section", { class: "pagehead" }, h("div", { class: "wrap" }, h("h1", {}, t), h("p", {}, x)));

  // ---------- SEO ----------
  function seo() {
    const S = D.site.seo[PAGE] || {}, base = location.origin, path = location.pathname.replace(/index\.html$/, "");
    if (S.title) document.title = S.title;
    const meta = (sel, attr, val) => { let m = document.head.querySelector(sel); if (!m) { m = document.createElement(sel.startsWith("link") ? "link" : "meta"); m.setAttribute(sel.match(/\[(\w+)=/)[1], sel.match(/="(.+)"/)[1]); document.head.append(m); } m.setAttribute(attr, val); };
    if (S.description) { meta('meta[name="description"]', "content", S.description); meta('meta[property="og:description"]', "content", S.description); }
    meta('meta[property="og:title"]', "content", S.title || document.title); meta('meta[property="og:url"]', "content", base + path); meta('link[rel="canonical"]', "href", base + path);
    const s = D.site, areas = (B.areas || []).filter((a) => !a.startsWith("["));
    const graph = [{ "@type": ["HomeAndConstructionBusiness", "LocalBusiness"], "@id": base + "/#business", name: B.name, url: base + "/", telephone: [B.phone, B.phone2].filter(Boolean), ...(B.email && { email: B.email }), description: S.description || B.tagline,
      address: { "@type": "PostalAddress", addressCountry: "ZA", ...(B.address && { streetAddress: B.address }) }, areaServed: areas.map((a) => ({ "@type": "Place", name: a })), sameAs: Object.values(s.social).filter(Boolean),
      hasOfferCatalog: { "@type": "OfferCatalog", name: "Painting, building and maintenance services", itemListElement: D.services.map((v) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: v.title, description: v.summary } })) } },
      { "@type": "Organization", name: B.name, url: base + "/" }];
    if (PAGE === "services") { D.services.forEach((v) => graph.push({ "@type": "Service", name: v.title, description: v.description, provider: { "@id": base + "/#business" }, areaServed: areas })); if (D.faqs.length) graph.push({ "@type": "FAQPage", mainEntity: D.faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) }); }
    if (PAGE !== "home") graph.push({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: base + "/" }, { "@type": "ListItem", position: 2, name: S.title ? S.title.split("|")[0].trim() : PAGE, item: base + path }] });
    document.getElementById("ld")?.remove();
    const ld = h("script", { type: "application/ld+json", id: "ld" }); ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }); document.head.append(ld);
    if (/^G-[A-Z0-9]+$/.test(s.seo.analyticsId)) { document.head.append(h("script", { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${s.seo.analyticsId}` })); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", s.seo.analyticsId); }
  }

  // ---------- Boot ----------
  (async () => {
    try { const r = await fetch("/api/site/content"); if (!r.ok) throw 0; D = await r.json(); B = D.site.business; } catch { D = null; B = { name: "Martin Painting & Building" }; }
    layout();
    const app = document.getElementById("app");
    if (!D) { app.prepend(h("p", { class: "wrap empty" }, "Some content could not load. Please refresh the page.")); return; }
    app.replaceChildren(...[].concat((pages[PAGE] || (() => [pageHead("Page not found", "Return to the home page or request a quotation.")]))()).filter(Boolean));
    seo();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  })();
})();
