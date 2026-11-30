// Shared helpers for the independent (held-out) QA suite.
// All data is synthetic: names are obviously fake, emails use example.com / example.org /
// example.net, or clearly fake local parts at gmail.com (needed only to test Gmail normalisation).
import { runAudit } from "../../engine/audit.js";

export const AS_OF = "2026-11-30T00:00:00Z";

export const HEAD = [
  "Record ID", "First Name", "Last Name", "Email", "Company Name", "Lifecycle Stage",
  "Contact owner", "Marketing contact status", "Unsubscribed from all email",
  "Email hard bounce reason", "Last marketing email open date",
  "Last marketing email click date", "Last activity date", "Create date",
];
const KEY = {
  id: "Record ID", first: "First Name", last: "Last Name", email: "Email", company: "Company Name",
  stage: "Lifecycle Stage", owner: "Contact owner", mkt: "Marketing contact status",
  unsub: "Unsubscribed from all email", bounce: "Email hard bounce reason",
  open: "Last marketing email open date", click: "Last marketing email click date",
  activity: "Last activity date", created: "Create date",
};

let seq = 0;
/** A healthy, active, marketing contact. Override any field by short key. */
export function row(over = {}) {
  seq++;
  return {
    id: String(900000 + seq), first: `Testfirst${seq}`, last: `Testlast${seq}`,
    email: `qa.user${seq}@example.com`, company: `Fakeco ${seq}`, stage: "lead", owner: "1",
    mkt: "true", unsub: "", bounce: "", open: "2026-11-01 00:00", click: "", activity: "",
    created: "2024-01-01 00:00", ...over,
  };
}

const q = (v) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsvText(rows, { head = HEAD, eol = "\n", extraCols = [] } = {}) {
  const h = [...head, ...extraCols];
  const lines = [h.map(q).join(",")];
  for (const r of rows) {
    lines.push(h.map((c) => {
      const k = Object.keys(KEY).find((kk) => KEY[kk] === c);
      return q(k ? r[k] : r[c]);
    }).join(","));
  }
  return lines.join(eol) + eol;
}

export function audit(rows, opts = {}, csvOpts = {}) {
  return runAudit(toCsvText(rows, csvOpts), { asOf: AS_OF, ...opts });
}

export const finding = (r, id) => r.findings.find((f) => f.id === id);
export const idsOf = (r, id) => new Set((finding(r, id)?.affected_ids) ?? []);

/** true when every id in `ids` sits in the SAME A3 group */
export function sameGroup(r, ...ids) {
  const g = finding(r, "A3")?.groups ?? [];
  return g.some((grp) => ids.every((i) => grp.includes(i)));
}

/** Readable error = an Error whose message is not a raw JS runtime message. */
export function isReadableError(e) {
  if (!(e instanceof Error)) return false;
  return !/cannot read prop|undefined is not|is not a function|is not iterable|null \(reading|of undefined|of null|Maximum call stack/i.test(e.message);
}

export function deepStrings(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => deepStrings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => deepStrings(x, out));
  return out;
}
