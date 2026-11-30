// Held-out acceptance suite helpers. Written blind: only the public signatures, web/i18n.js and the
// research/phase4_launch schema docs were consulted. All data is synthetic (example.com / fake names).
import assertMod from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, basename } from "node:path";

// ---------- counting assert (so RESULTS.md can report assertion totals) ----------
export const stats = { pass: 0, fail: 0 };
function wrap(fn) {
  return (...a) => {
    try {
      const r = fn(...a);
      if (r && typeof r.then === "function") {
        return r.then((v) => { stats.pass++; return v; }, (e) => { stats.fail++; throw e; });
      }
      stats.pass++;
      return r;
    } catch (e) {
      stats.fail++;
      throw e;
    }
  };
}
export const assert = Object.assign(wrap(assertMod.ok), {
  ok: wrap(assertMod.ok), equal: wrap(assertMod.equal), notEqual: wrap(assertMod.notEqual),
  deepEqual: wrap(assertMod.deepEqual), notDeepEqual: wrap(assertMod.notDeepEqual),
  match: wrap(assertMod.match), doesNotMatch: wrap(assertMod.doesNotMatch),
  throws: wrap(assertMod.throws), rejects: wrap(assertMod.rejects), fail: wrap(assertMod.fail),
});
const COUNTS_FILE = join(tmpdir(), "crm-audit-heldout-assertion-counts.jsonl");
process.on("exit", () => {
  const file = basename(process.argv[1] || "unknown");
  const line = JSON.stringify({ file, pass: stats.pass, fail: stats.fail, at: new Date().toISOString() });
  try { appendFileSync(COUNTS_FILE, line + "\n"); } catch { /* ignore */ }
  console.log(`# HELDOUT_ASSERTIONS ${line}`);
});

// ---------- constants ----------
export const AS_OF = new Date("2026-11-30T12:00:00Z");
export const RECENT = "2026-10-01 09:15";
export const OLD = "2024-06-01 08:00";

// ---------- CSV writing / reading (test-side, RFC 4180) ----------
export function cell(v, delim = ",") {
  const s = v == null ? "" : String(v);
  if (s.includes(delim) || /["\r\n]/.test(s) || /^\s|\s$/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}
export const line = (vals, delim = ",") => vals.map((v) => cell(v, delim)).join(delim);
export function toText(header, rows, { delim = ",", eol = "\n" } = {}) {
  const out = [line(header, delim)];
  for (const r of rows) out.push(line(header.map((h) => r[h] ?? ""), delim));
  return out.join(eol) + eol;
}
export function parseCsvCells(text) {
  const rows = []; let row = []; let cur = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"' && cur === "") q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur.replace(/\r$/, "")); rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

// ---------- result accessors (shape-tolerant only where the public signature is silent) ----------
export const F = (res, id) => (res?.findings ?? []).find((f) => f.id === id);
export const sorted = (arr) => (arr ?? []).map(String).sort();
export const checkIds = (arr) => (arr ?? []).map((x) => (typeof x === "string" ? x : x?.id)).filter(Boolean);
export function groupIds(g) {
  const a = Array.isArray(g) ? g : (g?.ids ?? g?.members ?? g?.record_ids ?? g?.affected_ids ?? []);
  return a.map((x) => (x && typeof x === "object" ? String(x.id) : String(x))).sort();
}
export function issue(res, key) {
  const v = res?.data_issues?.[key];
  if (v == null || v === false) return undefined;
  if (typeof v === "number") return v;
  if (typeof v === "object") return v.count ?? v.n ?? v.value ?? true;
  return v;
}
export const num = (v) => (Array.isArray(v) ? v.length : v);
export function cmpEntry(c, id) {
  if (!c || typeof c !== "object") return undefined;
  if (Array.isArray(c)) return c.find((e) => e && (e.id === id || e.check === id));
  for (const k of ["checks", "findings", "rows", "by_check", "perCheck"]) {
    if (c[k]) { const r = cmpEntry(c[k], id); if (r) return r; }
  }
  return c[id];
}
export async function expectErrorOrOk(fn) {
  // Returns {ok:true, value} or {ok:false, error}. Asserts any throw is a real Error.
  try { return { ok: true, value: await fn() }; } catch (e) {
    assert.ok(e instanceof Error, `threw a non-Error: ${Object.prototype.toString.call(e)} ${String(e)}`);
    return { ok: false, error: e };
  }
}
export function allStrings(x, out = []) {
  if (typeof x === "string") out.push(x);
  else if (x instanceof Uint8Array) out.push(Buffer.from(x).toString("utf8"));
  else if (Array.isArray(x)) for (const v of x) allStrings(v, out);
  else if (x && typeof x === "object") for (const v of Object.values(x)) allStrings(v, out);
  return out;
}

// ---------- deterministic PRNG ----------
export function prng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- minimal ZIP writer (deflate via node:zlib) ----------
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = CRC_T[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
export function makeZip(entries, { encryptFlag = false, method = 8 } = {}) {
  const locals = []; const centrals = []; let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, "utf8");
    const data = Buffer.isBuffer(e.data) ? e.data : Buffer.from(e.data, "utf8");
    const comp = method === 8 ? deflateRawSync(data) : data;
    const crc = crc32(data); const flags = 0x0800 | (encryptFlag ? 1 : 0);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(flags, 6); lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18);
    lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    locals.push(lh, name, comp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(flags, 8);
    ch.writeUInt16LE(method, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28);
    ch.writeUInt32LE(0, 30); ch.writeUInt32LE(0, 34); ch.writeUInt32LE(0, 38); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, name);
    offset += 30 + name.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eo = Buffer.alloc(22);
  eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(0, 4); eo.writeUInt16LE(0, 6); eo.writeUInt16LE(entries.length, 8);
  eo.writeUInt16LE(entries.length, 10); eo.writeUInt32LE(cd.length, 12); eo.writeUInt32LE(offset, 16); eo.writeUInt16LE(0, 20);
  return new Uint8Array(Buffer.concat([...locals, cd, eo]));
}
export const textsFrom = (r) => (Array.isArray(r) ? r : (r?.files ?? r?.texts));

// ---------- HubSpot main dataset (English display labels, view export) ----------
export const HS_MAIN_HEADER = ["Record ID", "First Name", "Last Name", "Email", "Company Name", "Contact owner",
  "Lifecycle Stage", "Lead Status", "Marketing contact status", "Marketing contact until next update",
  "Unsubscribed from all email", "Email hard bounce reason", "Email Address Quarantined", "Invalid email address",
  "Last marketing email open date", "Last marketing email click date", "Last Activity Date", "Create Date",
  "Membership Notes", "Favorite Product", "Legacy Score", "Old Campaign Code", "Region Code"];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
export const hsId = (i) => String(51000000 + i);

export function buildHubspotMain() {
  const N = 200; const rows = [];
  for (let i = 0; i < N; i++) {
    rows.push({
      "Record ID": hsId(i), "First Name": `Alpha${i}`, "Last Name": `Tester${i}`, "Email": `hc${i}@example.com`,
      "Company Name": `Northwind Sample ${i % 10}`, "Contact owner": i % 2 ? "Owner One" : "Owner Two",
      "Lifecycle Stage": ["Lead", "Subscriber", "Customer", "Marketing Qualified Lead"][i % 4],
      "Lead Status": i % 3 === 0 ? "New" : "", "Marketing contact status": "Marketing contact",
      "Marketing contact until next update": i % 7 === 0 ? "--" : "",
      "Unsubscribed from all email": i % 2 ? "False" : "", "Email hard bounce reason": "",
      "Email Address Quarantined": i % 5 === 0 ? "False" : "", "Invalid email address": "",
      "Last marketing email open date": RECENT, "Last marketing email click date": i % 3 === 0 ? "" : "2026-10-02 11:00",
      "Last Activity Date": "2026-09-15 16:45", "Create Date": "2023-05-01 10:00",
      "Membership Notes": "", "Favorite Product": i % 2 === 0 ? "Widget" : "", "Legacy Score": "", "Old Campaign Code": "", "Region Code": "",
    });
  }
  const set = (i, o) => Object.assign(rows[i], o);
  // A1 planted (marketing contacts that cannot receive email)
  for (const i of range(0, 11)) set(i, { "Unsubscribed from all email": "True" });
  const reasons = ["Unknown user", "Mailbox full", "Policy", "Content", "Other", "Unknown user"];
  for (const i of range(12, 17)) set(i, { "Email hard bounce reason": reasons[i - 12] });
  for (const i of [18, 19]) set(i, { "Email Address Quarantined": "True" });
  set(20, { "Invalid email address": "True" });
  set(21, { "Unsubscribed from all email": "True", "Email hard bounce reason": "Spam" });
  // non-marketing that are unsubscribed / bounced -> not billed, not A1
  for (const i of range(22, 26)) set(i, { "Marketing contact status": "Non-marketing contact", "Unsubscribed from all email": "True" });
  for (const i of range(27, 29)) set(i, { "Marketing contact status": "Non-marketing contact", "Email hard bounce reason": "Unknown user" });
  // A2 planted
  for (const i of range(40, 49)) set(i, { "Last marketing email open date": OLD, "Last marketing email click date": "", "Last Activity Date": "2025-01-10 12:00", "Create Date": "2021-03-03 09:00" });
  for (const i of range(50, 54)) set(i, { "Last marketing email open date": "", "Last marketing email click date": "", "Last Activity Date": "", "Create Date": "2022-02-02 10:00" });
  for (const i of range(55, 57)) set(i, { "Last marketing email open date": "", "Last marketing email click date": "", "Last Activity Date": "", "Create Date": "2026-08-01 10:00" });
  set(58, { "Last marketing email open date": OLD, "Last marketing email click date": "2026-11-01 10:00", "Last Activity Date": "" });
  set(59, { "Last marketing email open date": "", "Last marketing email click date": "", "Last Activity Date": "2026-11-20 10:00", "Create Date": "2019-01-01 10:00" });
  // A4 planted
  set(60, { Email: "info@example.com" }); set(61, { Email: "sales@example.org" }); set(62, { Email: "not-an-email" });
  set(63, { Email: "jane.doe@@example.com" }); set(64, { Email: "missing-at.example.com" });
  // A3 planted groups
  set(70, { Email: "dup.one@example.com" }); set(71, { Email: "DUP.One@Example.com" }); set(72, { Email: "Dup.One@EXAMPLE.COM" });
  set(73, { Email: "heldout.sample.two@gmail.com" }); set(74, { Email: "heldoutsample.two+news@gmail.com" });
  set(75, { Email: "heldout.sample.three@gmail.com" });
  set(76, { "First Name": "Mei", "Last Name": "Lin", "Company Name": "Contoso Example Inc.", Email: "mei.lin.a@example.com" });
  set(77, { "First Name": "MEI", "Last Name": "LIN", "Company Name": "Contoso Example, Inc", Email: "mlin.other@example.net" });
  set(78, { "First Name": "Mei", "Last Name": "Lin", "Company Name": "CONTOSO EXAMPLE INC", Email: "m.lin.third@example.org" });
  set(79, { "First Name": "小明", "Last Name": "王", "Company Name": "範例科技股份有限公司", Email: "wang.a@example.com" });
  set(80, { "First Name": "小明", "Last Name": "王", "Company Name": "範例科技有限公司", Email: "xm.wang@example.net" });
  set(81, { "First Name": "太郎", "Last Name": "山田", "Company Name": "株式会社サンプル商事", Email: "yamada.a@example.com" });
  set(82, { "First Name": "太郎", "Last Name": "山田", "Company Name": "サンプル商事株式会社", Email: "t.yamada@example.net" });
  set(83, { "First Name": "太郎", "Last Name": "山田", "Company Name": "サンプル商事 株式会社", Email: "taro.y@example.org" });
  // planted NON-duplicates
  set(84, { "First Name": "John", "Last Name": "A.", "Company Name": "Fabrikam Example Ltd", Email: "john.a@example.com" });
  set(85, { "First Name": "John", "Last Name": "B.", "Company Name": "Fabrikam Example Ltd", Email: "john.b@example.com" });
  set(86, { "First Name": "Chris", "Last Name": "Park", "Company Name": "Alpha Example Corp", Email: "cpark1@example.com" });
  set(87, { "First Name": "Chris", "Last Name": "Park", "Company Name": "Beta Example Corp", Email: "cpark2@example.com" });
  set(88, { "First Name": "", "Last Name": "", "Company Name": "Gamma Example", Email: "noname1@example.com" });
  set(89, { "First Name": "", "Last Name": "", "Company Name": "Gamma Example", Email: "noname2@example.com" });
  set(90, { Email: "dup.one@example.org" });
  // A5 planted
  for (const i of range(100, 107)) set(i, { "Lifecycle Stage": "" });
  for (const i of range(108, 113)) set(i, { "Contact owner": "" });
  for (const i of [114, 115]) set(i, { "Lifecycle Stage": "", "Contact owner": "" });
  // A6 planted: Legacy Score 1/200 (0.5%), Old Campaign Code 0/200, Region Code 3/200 (1.5%), Favorite Product 50%
  set(150, { "Legacy Score": "7" });
  for (const i of [160, 161, 162]) set(i, { "Region Code": "R-" + i });

  const ids = (arr) => arr.map(hsId);
  return {
    rows, text: toText(HS_MAIN_HEADER, rows),
    expect: {
      contacts: 200, marketing: 192, custom: 4,
      A1: ids(range(0, 21)), nonMarketingFlagged: ids(range(22, 29)),
      A2: ids([...range(40, 54)]), A2notInactive: ids(range(55, 59)),
      A4: ids(range(60, 64)),
      A3groups: [ids([70, 71, 72]), ids([73, 74]), ids([76, 77, 78]), ids([79, 80]), ids([81, 82, 83])],
      A3nonDup: ids([75, 84, 85, 86, 87, 88, 89, 90]),
      A5: ids(range(100, 115)), A6count: 2,
      emails: rows.map((r) => r.Email).filter((e) => e.includes("@")),
      names: ["Tester17", "Alpha133", "Contoso Example", "山田", "Fabrikam"],
    },
  };
}

// ---------- bulk HubSpot builder for savings / tier math ----------
export const HS_BULK_HEADER = ["Record ID", "Email", "First Name", "Last Name", "Company Name", "Contact owner", "Lifecycle Stage",
  "Marketing contact status", "Marketing contact until next update", "Unsubscribed from all email",
  "Last marketing email open date", "Create Date"];
export function buildHsBulk({ marketing, unsub = 0, pendingUnsub = 0, pendingHealthy = 0, nonMktUnsub = 0, idBase = 60000000 }) {
  const rows = []; let i = 0;
  const push = (o) => {
    rows.push(Object.assign({
      "Record ID": String(idBase + i), Email: `bulk${i}@example.com`, "First Name": `Bulk${i}`, "Last Name": `Sample${i}`,
      "Company Name": `Bulk Example ${i}`, "Contact owner": "Owner One", "Lifecycle Stage": "Lead",
      "Marketing contact status": "Marketing contact", "Marketing contact until next update": "",
      "Unsubscribed from all email": "False", "Last marketing email open date": RECENT, "Create Date": "2023-01-01 10:00",
    }, o));
    i++;
  };
  const healthy = marketing - unsub - pendingUnsub - pendingHealthy;
  for (let k = 0; k < unsub; k++) push({ "Unsubscribed from all email": "True" });
  for (let k = 0; k < pendingUnsub; k++) push({ "Unsubscribed from all email": "True", "Marketing contact until next update": "Yes" });
  for (let k = 0; k < pendingHealthy; k++) push({ "Marketing contact until next update": "Yes" });
  for (let k = 0; k < healthy; k++) push({});
  for (let k = 0; k < nonMktUnsub; k++) push({ "Marketing contact status": "Non-marketing contact", "Unsubscribed from all email": "True" });
  return toText(HS_BULK_HEADER, rows);
}

// ---------- license helper (tries common WebCrypto algorithms; public signatures only) ----------
export async function makePaidLicense(lic) {
  const subtle = globalThis.crypto.subtle;
  const algs = [
    { gen: { name: "Ed25519" } },
    { gen: { name: "ECDSA", namedCurve: "P-256" } },
  ];
  for (const a of algs) {
    try {
      const kp = await subtle.generateKey(a.gen, true, ["sign", "verify"]);
      const priv = await subtle.exportKey("jwk", kp.privateKey);
      const pub = await subtle.exportKey("jwk", kp.publicKey);
      const payload = lic.newLicensePayload({ plan: "pro", exp: "2099-12-31" });
      const key = await lic.signLicense(payload, priv);
      const v = await lic.verifyLicense(key, pub, new Date("2026-11-30T12:00:00Z"));
      if (v && (v.ok === true || v.valid === true || v.status === "ok" || v.status === "valid")) return { license: v, alg: a.gen.name };
    } catch { /* try next */ }
  }
  return { license: null, alg: null };
}
