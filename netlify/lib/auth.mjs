import crypto from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(crypto.scrypt);
const COOKIE = "jl_session", MAX_AGE = 8 * 60 * 60; // 8 hours

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `s1$${salt.toString("hex")}$${key.toString("hex")}`;
}
export async function verifyPassword(pw, stored) {
  try {
    const [, salt, hash] = stored.split("$");
    const key = await scrypt(pw, Buffer.from(salt, "hex"), 64);
    return crypto.timingSafeEqual(key, Buffer.from(hash, "hex"));
  } catch { return false; }
}
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return s;
};
const sign = (p) => crypto.createHmac("sha256", secret()).update(p).digest("base64url");
// "v" ties a session to the current password hash, so changing the password logs out old sessions.
export const fingerprint = (passHash) => crypto.createHash("sha256").update(passHash).digest("hex").slice(0, 12);

export function makeCookie(admin) {
  const p = Buffer.from(JSON.stringify({ uid: admin.id, v: fingerprint(admin.pass_hash), exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return `${COOKIE}=${p}.${sign(p)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${MAX_AGE}`;
}
export const clearCookie = () => `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;

export function readSession(req) {
  const m = (req.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [p, sig] = m[1].split(".");
  if (!p || !sig) return null;
  const good = sign(p);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try {
    const d = JSON.parse(Buffer.from(p, "base64url").toString());
    return d.exp > Date.now() ? d : null;
  } catch { return null; }
}
export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
