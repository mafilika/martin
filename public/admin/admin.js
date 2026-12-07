(() => {
  const h = (t, a = {}, ...c) => {
    const e = document.createElement(t);
    for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "value") e.value = v; else e.setAttribute(k, v === true ? "" : v); }
    c.flat(9).forEach((x) => x != null && x !== false && e.append(x.nodeType ? x : document.createTextNode(x)));
    return e;
  };
  const root = document.getElementById("root"), tEl = document.getElementById("toast");
  let ST = null, view = "overview", user = "";
  const toast = (m, bad) => { tEl.textContent = m; tEl.className = "show" + (bad ? " bad" : ""); clearTimeout(toast.t); toast.t = setTimeout(() => (tEl.className = ""), 3500); };

  async function api(method, path, body) {
    const o = { method, credentials: "same-origin", headers: { "x-requested-with": "fetch" } };
    if (body instanceof FormData) o.body = body; else if (body !== undefined) { o.headers["content-type"] = "application/json"; o.body = JSON.stringify(body); }
    const r = await fetch("/api/admin" + path, o), d = await r.json().catch(() => ({}));
    if (r.status === 401 && !["/login", "/me", "/setup"].includes(path)) { showLogin("Your session has expired. Please sign in again."); throw new Error("Session expired"); }
    if (!r.ok) throw new Error(d.error || "Request failed");
    return d;
  }
  const shrink = (f) => new Promise((res) => {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 900e3) return res(f);
    const i = new Image();
    i.onload = () => { const k = Math.min(1, 1800 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); c.toBlob((b) => res(b || f), "image/jpeg", 0.85); };
    i.onerror = () => res(f); i.src = URL.createObjectURL(f);
  });
  const upload = async (file) => { const fd = new FormData(); fd.append("file", await shrink(file), "upload.jpg"); return (await api("POST", "/upload", fd)).url; };

  // ---------- Login / setup ----------
  function showLogin(note, mode) {
    ST = null;
    const setup = mode === "setup", reset = mode === "reset", both = setup || reset;
    const err = h("p", { class: "err", role: "alert" }, note || "");
    const f = h("form", { class: "login" }, h("h1", {}, setup ? "Create admin account" : reset ? "Reset password" : "Admin sign in"),
      h("label", {}, reset ? "Email (leave blank to keep the current one)" : "Email", h("input", { name: "email", type: "email", required: !reset, autocomplete: "username" })),
      h("label", {}, (reset ? "New password" : "Password") + (both ? " (12+ characters)" : ""), h("input", { name: "password", type: "password", required: true, minlength: both ? 12 : 1, autocomplete: both ? "new-password" : "current-password" })),
      both && h("label", {}, reset ? "Reset token" : "Setup token", h("small", {}, "The SETUP_TOKEN value from your Netlify environment variables"), h("input", { name: "token", type: "password", required: true, autocomplete: "off" })),
      err, h("button", { class: "btn gold", type: "submit" }, setup ? "Create account" : reset ? "Reset password" : "Sign in"),
      !both && h("button", { class: "btn line", type: "button", onclick: () => showLogin("", "reset") }, "Forgot password?"),
      !both && h("button", { class: "btn line", type: "button", onclick: () => showLogin("", "setup") }, "First-time setup"),
      both && h("button", { class: "btn line", type: "button", onclick: () => showLogin() }, "Back to sign in"));
    f.addEventListener("submit", async (e) => { e.preventDefault(); err.textContent = ""; try { await api("POST", setup ? "/setup" : reset ? "/reset" : "/login", Object.fromEntries(new FormData(f))); await load(); } catch (x) { err.textContent = x.message; } });
    root.replaceChildren(f);
  }

  // ---------- Field config ----------
  const SETTINGS = {
    home: ["Homepage content", [["home.heroTitle", "Hero headline"], ["home.heroText", "Hero text", "textarea"], ["home.heroImage", "Hero background image", "image"], ["home.why", "Why choose us (one per line, format Title: description)", "lines"], ["home.ctaTitle", "Call-to-action headline"], ["home.ctaText", "Call-to-action text", "textarea"]]],
    about: ["About page", [["about.intro", "Company introduction", "textarea"], ["about.mission", "Mission", "textarea"], ["about.vision", "Vision", "textarea"], ["about.values", "Values (one per line, format Name: description)", "lines"], ["about.why", "Why customers should choose us (one per line)", "lines"]]],
    company: ["Company and contact details", [["business.name", "Business name"], ["business.shortName", "Short name (shown in the menu)"], ["business.contactName", "Contact person"], ["business.tagline", "Tagline"], ["business.phone", "Phone number"], ["business.phone2", "Second phone / WhatsApp number"], ["business.email", "Business email"], ["business.address", "Business address", "textarea"], ["business.areas", "Service areas (one per line)", "lines"], ["business.hours", "Business hours"]]],
    whatsapp: ["WhatsApp settings", [["business.whatsapp", "WhatsApp number (digits with country code, e.g. 27821234567)"], ["business.whatsappMessage", "Default message", "textarea"]]],
    social: ["Social media", [["social.facebook", "Facebook page URL"], ["social.instagram", "Instagram URL"], ["social.tiktok", "TikTok URL"], ["social.linkedin", "LinkedIn URL"]]],
    seo: ["SEO", ["home", "about", "services", "projects", "contact"].flatMap((p) => [[`seo.${p}.title`, `${p[0].toUpperCase() + p.slice(1)} page title`], [`seo.${p}.description`, `${p[0].toUpperCase() + p.slice(1)} meta description`, "textarea"]]).concat([["seo.analyticsId", "Google Analytics measurement ID (G-XXXXXXXX)"]])],
    settings: ["Website settings", [["settings.siteUrl", "Public website URL (https://...)"]]],
  };
  const ITEMS = {
    services: ["Services", "title", [["title", "Service name"], ["slug", "URL slug (letters and dashes; leave blank to generate)"], ["summary", "Short summary"], ["description", "Description", "textarea"], ["benefits", "Benefits (one per line)", "lines"], ["image", "Service image", "image"], ["whatsappMessage", "WhatsApp enquiry message", "textarea"]]],
    projects: ["Projects", "title", [["title", "Project title"], ["category", "Category (matches a service name)", "select", []], ["description", "Description", "textarea"], ["location", "Location (optional)"], ["completed", "Completed (optional, e.g. March 2026)"], ["images", "Images", "images"], ["placeholder", "This is a placeholder (shows a Placeholder badge)", "check"]]],
    testimonials: ["Testimonials", "name", [["name", "Customer name"], ["role", "Role or location (optional)"], ["text", "Testimonial (real customer words only)", "textarea"]]],
    faqs: ["FAQs", "question", [["question", "Question"], ["answer", "Answer", "textarea"]]],
  };
  const get = (o, p) => p.split(".").reduce((a, k) => a?.[k], o);
  const set = (o, p, v) => { const ks = p.split("."); ks.slice(0, -1).reduce((a, k) => (a[k] ||= {}), o)[ks.at(-1)] = v; };

  // Builds one input; returns [element, () => value]
  function field([key, label, type = "text", opts], val) {
    let get_, input;
    if (type === "textarea") input = h("textarea", { value: val ?? "" }), get_ = () => input.value;
    else if (type === "lines") input = h("textarea", { value: (val || []).join("\n") }), get_ = () => input.value.split("\n").map((s) => s.trim()).filter(Boolean);
    else if (type === "select") input = h("select", {}, opts.map((o) => h("option", { value: o, selected: o === val }, o))), get_ = () => input.value;
    else if (type === "check") { input = h("input", { type: "checkbox" }); input.checked = !!val; get_ = () => input.checked; return [h("label", { class: "chk" }, input, label), get_]; }
    else if (type === "image" || type === "images") {
      const multi = type === "images", list = multi ? [...(val || [])] : [val || ""].filter(Boolean), box = h("div", { class: "imgs" });
      const draw = () => box.replaceChildren(...list.map((u, i) => h("div", {}, h("img", { src: u, alt: "" }), h("button", { class: "btn line", type: "button", onclick: () => { list.splice(i, 1); draw(); } }, "Remove"))));
      const pick = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", multiple: multi, onchange: async () => { try { for (const f of pick.files) { toast("Uploading..."); const u = await upload(f); multi ? list.push(u) : list.splice(0, 1, u); } draw(); toast("Image uploaded. Save to apply."); } catch (e) { toast(e.message, true); } pick.value = ""; } });
      draw(); return [h("label", {}, label, pick, box), () => (multi ? list : list[0] || "")];
    } else input = h("input", { value: val ?? "" }), get_ = () => input.value;
    return [h("label", {}, label, input), get_];
  }

  // ---------- Views ----------
  function settingsView(key) {
    const [title, fields] = SETTINGS[key], getters = [];
    const f = h("form", { class: "panel" }, h("h2", {}, title), fields.map((fd) => { const [el, g] = field(fd, get(ST.site, fd[0])); getters.push([fd[0], g]); return el; }), h("button", { class: "btn gold", type: "submit" }, "Save changes"));
    f.addEventListener("submit", async (e) => { e.preventDefault(); const next = structuredClone(ST.site); getters.forEach(([p, g]) => set(next, p, g())); try { ST.site = (await api("PUT", "/settings", { site: next })).site; toast("Saved"); render(); } catch (x) { toast(x.message, true); } });
    return [h("h1", {}, title), f];
  }
  function itemsView(kind) {
    const [title, label, fields] = ITEMS[kind], list = ST.items[kind], form = h("div");
    const edit = (it) => {
      const getters = [], pub = h("input", { type: "checkbox" }), pos = h("input", { type: "number", value: it?.position ?? list.length });
      pub.checked = it ? it.published : true;
      const f = h("form", { class: "panel" }, h("h2", {}, it ? `Edit: ${it[label] || ""}` : `Add to ${title}`), fields.map((fd0) => { const fd = fd0[0] === "category" ? [...fd0.slice(0, 3), ST.items.services.map((s) => s.title)] : fd0; const [el, g] = field(fd, it?.[fd[0]]); getters.push([fd[0], g]); return el; }),
        h("label", { class: "chk" }, pub, "Published (visible on website)"), h("label", {}, "Display order (lower shows first)", pos), h("div", { class: "row" }, h("button", { class: "btn gold", type: "submit" }, "Save"), h("button", { class: "btn line", type: "button", onclick: () => form.replaceChildren() }, "Cancel")));
      f.addEventListener("submit", async (e) => { e.preventDefault(); const body = { published: pub.checked, position: parseInt(pos.value, 10) || 0 }; getters.forEach(([k, g]) => (body[k] = g())); try { it ? await api("PUT", `/items/${it.id}`, body) : await api("POST", `/items/${kind}`, body); toast("Saved"); await load(); } catch (x) { toast(x.message, true); } });
      form.replaceChildren(f); f.scrollIntoView({ behavior: "smooth" });
    };
    const del = async (it) => { if (!confirm(`Delete "${it[label]}"? This cannot be undone.`)) return; try { await api("DELETE", `/items/${it.id}`, { confirm: true }); toast("Deleted"); await load(); } catch (x) { toast(x.message, true); } };
    const t = h("table", {}, h("tr", {}, h("th", {}, "Name"), h("th", {}, "Status"), h("th", {}, "")), list.map((it) => h("tr", {}, h("td", {}, it[label] || "(untitled)"), h("td", {}, it.published ? "Published" : "Hidden"), h("td", { class: "row" }, h("button", { class: "btn line", onclick: () => edit(it) }, "Edit"), h("button", { class: "btn red", onclick: () => del(it) }, "Delete")))));
    return [h("h1", {}, title), h("p", { class: "row" }, h("button", { class: "btn gold", onclick: () => edit(null) }, `Add ${title.toLowerCase().replace(/s$/, "")}`)), list.length ? t : h("p", {}, "Nothing here yet."), form];
  }
  function overviewView() {
    const s = ST.stats, total = Object.values(s).reduce((a, b) => a + b, 0);
    return [h("h1", {}, "Dashboard"), h("div", { class: "stats" }, [["Total enquiries", total], ["New", s.New || 0], ["Quoted", s.Quoted || 0], ["Won", s.Won || 0], ["Services", ST.items.services.length], ["Projects", ST.items.projects.length]].map(([l, n]) => h("div", { class: "stat" }, h("b", {}, n), l))),
      h("div", { class: "panel" }, h("h2", {}, "Getting started"), h("p", {}, "Replace the placeholders: add your WhatsApp number and contact details, upload real project photos, and update the SEO titles. Changes appear on the live site within about a minute.")), h("p", {}, h("a", { href: "/", target: "_blank" }, "Open the live website")),];
  }
  function leadsView() {
    const q = h("input", { placeholder: "Search name, phone, location, message" }), st = h("select", {}, h("option", { value: "" }, "All statuses"), ["New", "Contacted", "Quoted", "Won", "Lost"].map((s) => h("option", { value: s }, s)));
    const sv = h("select", {}, h("option", { value: "" }, "All services"), [...ST.items.services.map((s) => s.title), "Other"].map((s) => h("option", { value: s }, s)));
    const out = h("div"), detail = h("div");
    const run = async () => {
      try {
        const p = new URLSearchParams({ q: q.value, status: st.value, service: sv.value }); const { leads } = await api("GET", "/leads?" + p);
        out.replaceChildren(leads.length ? h("table", {}, h("tr", {}, ["Date", "Name", "Service", "Phone", "Status"].map((x) => h("th", {}, x))), leads.map((l) => h("tr", { class: "click", tabindex: 0, onclick: () => show(l), onkeydown: (e) => e.key === "Enter" && show(l) }, h("td", {}, new Date(l.created_at).toLocaleDateString()), h("td", {}, l.name), h("td", {}, l.service), h("td", {}, l.phone), h("td", {}, h("span", { class: `tag ${l.status}` }, l.status))))) : h("p", {}, "No enquiries match."));
      } catch (e) { toast(e.message, true); }
    };
    const show = (l) => {
      const status = h("select", {}, ["New", "Contacted", "Quoted", "Won", "Lost"].map((s) => h("option", { value: s, selected: s === l.status }, s))), notes = h("textarea", { value: l.notes });
      const wa = l.phone.replace(/\D/g, "");
      detail.replaceChildren(h("div", { class: "panel" }, h("h2", {}, `Enquiry #${l.id}: ${l.name}`), h("p", {}, `Received ${new Date(l.created_at).toLocaleString()}`), h("p", {}, `Phone: ${l.phone}`), l.email && h("p", {}, `Email: ${l.email}`), h("p", {}, `Service: ${l.service || "-"}`), h("p", {}, `Location: ${l.location || "-"}`), h("p", {}, l.message),
        l.images.length > 0 && h("div", { class: "imgs" }, l.images.map((k) => h("a", { href: `/api/admin/file/${k}`, target: "_blank" }, h("img", { src: `/api/admin/file/${k}`, alt: "Customer photo" })))),
        h("label", {}, "Status", status), h("label", {}, "Internal notes", notes),
        h("div", { class: "row" }, h("button", { class: "btn gold", onclick: async () => { try { await api("PATCH", `/leads/${l.id}`, { status: status.value, notes: notes.value }); toast("Saved"); run(); } catch (e) { toast(e.message, true); } } }, "Save"),
          h("a", { class: "btn line", href: `https://wa.me/${wa}`, target: "_blank", rel: "noopener" }, "WhatsApp customer"),
          h("button", { class: "btn red", onclick: async () => { if (!confirm(`Permanently delete enquiry #${l.id} from ${l.name}?`)) return; try { await api("DELETE", `/leads/${l.id}`, { confirm: true }); detail.replaceChildren(); toast("Deleted"); run(); } catch (e) { toast(e.message, true); } } }, "Delete"))));
      detail.scrollIntoView({ behavior: "smooth" });
    };
    [q, st, sv].forEach((el) => el.addEventListener(el === q ? "input" : "change", () => { clearTimeout(run.t); run.t = setTimeout(run, 250); }));
    run();
    return [h("h1", {}, "Quotation enquiries"), h("div", { class: "filters panel" }, q, st, sv), out, detail];
  }
  function accountView() {
    const f = h("form", { class: "panel" }, h("h2", {}, "Change password"), h("p", {}, `Signed in as ${user}`), h("label", {}, "Current password", h("input", { name: "current", type: "password", required: true, autocomplete: "current-password" })), h("label", {}, "New password (12+ characters)", h("input", { name: "newPassword", type: "password", required: true, minlength: 12, autocomplete: "new-password" })), h("button", { class: "btn gold", type: "submit" }, "Update password"));
    f.addEventListener("submit", async (e) => { e.preventDefault(); try { await api("POST", "/password", Object.fromEntries(new FormData(f))); f.reset(); toast("Password updated"); } catch (x) { toast(x.message, true); } });
    return [h("h1", {}, "Admin account"), f];
  }

  const NAV = [["overview", "Dashboard"], ["leads", "Enquiries"], ["home", "Homepage"], ["about", "About page"], ["services", "Services"], ["projects", "Projects"], ["testimonials", "Testimonials"], ["faqs", "FAQs"], ["company", "Company and contact"], ["whatsapp", "WhatsApp"], ["seo", "SEO"], ["social", "Social media"], ["settings", "Website settings"], ["account", "Admin account"]];
  function render() {
    const main = h("main", {}, view === "overview" ? overviewView() : view === "leads" ? leadsView() : view === "account" ? accountView() : ITEMS[view] ? itemsView(view) : settingsView(view));
    root.replaceChildren(h("div", { class: "app" }, h("nav", { class: "side", "aria-label": "Admin" }, h("b", {}, "Martin Painting & Building"), NAV.map(([k, l]) => h("button", { class: k === view ? "on" : "", onclick: () => { view = k; render(); } }, l)),
      h("button", { onclick: async () => { await api("POST", "/logout").catch(() => {}); showLogin("You have been signed out."); } }, "Sign out")), main));
  }
  async function load() { user = (await api("GET", "/me")).email; ST = await api("GET", "/bootstrap"); render(); }
  (async () => { try { await load(); } catch { showLogin(); } })();
})();
