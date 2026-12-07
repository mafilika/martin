// Storage layer built on Netlify Blobs: no external database or connection string needed.
import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import { DEFAULT_SITE, DEFAULT_ITEMS } from "./defaults.mjs";
import { deepMerge } from "./util.mjs";

const store = () => getStore({ name: "jl-data", consistency: "strong" });
const read = (key) => store().get(key, { type: "json" });
const write = (key, val) => store().setJSON(key, val);
const pad = (n) => String(n).padStart(8, "0");

let ready;
// Seeds placeholder content the first time the site runs.
export function init() {
  if (ready) return ready;
  ready = (async () => {
    if (!(await read("site"))) await write("site", DEFAULT_SITE);
    if (!(await read("items"))) {
      let id = 0;
      await write("items", { next: DEFAULT_ITEMS.length + 1, leadSeq: 0, list: DEFAULT_ITEMS.map((it, i) => ({ id: ++id, kind: it.kind, position: i, published: true, data: it.data })) });
    }
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

export async function getSite() { return deepMerge(DEFAULT_SITE, (await read("site")) || {}); }
export const saveSite = (site) => write("site", site);

// ---- Services, projects, testimonials, FAQs ----
const doc = async () => (await read("items")) || { next: 1, leadSeq: 0, list: [] };
export async function listItems(kind, publicOnly) {
  const d = await doc();
  return d.list.filter((i) => i.kind === kind && (!publicOnly || i.published)).sort((a, b) => a.position - b.position || a.id - b.id).map((i) => ({ id: i.id, position: i.position, published: i.published, ...i.data }));
}
export async function addItem(kind, data, position, published) {
  const d = await doc(), id = d.next++;
  d.list.push({ id, kind, position, published, data });
  await write("items", d);
  return id;
}
export const findItem = async (id) => (await doc()).list.find((i) => i.id === id) || null;
export async function updateItem(id, data, position, published) {
  const d = await doc(), it = d.list.find((i) => i.id === id);
  if (!it) return false;
  Object.assign(it, { data, position, published });
  await write("items", d);
  return true;
}
export async function deleteItem(id) {
  const d = await doc();
  d.list = d.list.filter((i) => i.id !== id);
  await write("items", d);
}

// ---- Quotation enquiries ----
export async function addLead(lead) {
  const d = await doc(), id = ++d.leadSeq;
  await write("items", d);
  const row = { id, ...lead, status: "New", notes: "", created_at: new Date().toISOString() };
  await write(`leads/${pad(id)}`, row);
  return id;
}
export async function listLeads({ status, service, q } = {}) {
  const { blobs } = await store().list({ prefix: "leads/" });
  const rows = (await Promise.all(blobs.slice(-500).map((b) => read(b.key)))).filter(Boolean);
  const s = (q || "").toLowerCase();
  return rows.filter((l) => (!status || l.status === status) && (!service || l.service === service)
    && (!s || [l.name, l.phone, l.email, l.location, l.message].some((x) => String(x).toLowerCase().includes(s)))).sort((a, b) => b.id - a.id);
}
export const getLead = (id) => read(`leads/${pad(id)}`);
export async function updateLead(id, patch) {
  const l = await getLead(id);
  if (!l) return false;
  await write(`leads/${pad(id)}`, { ...l, ...patch });
  return true;
}
export const deleteLead = (id) => store().delete(`leads/${pad(id)}`);

// ---- Admin account (single owner account) ----
export const getAdmin = () => read("admin");
export async function createAdmin(email, pass_hash) {
  if (await getAdmin()) return null;
  const a = { id: 1, email, pass_hash };
  await write("admin", a);
  return a;
}
export const saveAdmin = (a) => write("admin", a);

// ---- Rate limiting (timestamps per bucket+IP; the IP is stored only as a hash) ----
const rk = (bucket, ip) => `attempts/${bucket}-${crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16)}`;
const recent = async (bucket, ip, minutes) => ((await read(rk(bucket, ip))) || []).filter((t) => t > Date.now() - minutes * 60000);
export async function tooMany(bucket, ip, max, minutes) { return (await recent(bucket, ip, minutes)).length >= max; }
export async function hit(bucket, ip) { const r = await recent(bucket, ip, 1440); r.push(Date.now()); await write(rk(bucket, ip), r); }
export const clearHits = (bucket, ip) => store().delete(rk(bucket, ip));
