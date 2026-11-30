// Audit engine (pure functions, no DOM, no network). Mirrors pilot/phase3/crm_audit (Python reference);
// parity is enforced by tests/parity.test.mjs. Outputs carry record IDs and counts only.
import { parseCSV, toCSV } from "./csv.js";
import { isTrue, mapHeader } from "./mapping.js";

export const ENGINE_VERSION = "0.1.0";
const DAY = 86400000;
const SEVERITY_WEIGHT = { high: 30, medium: 15, low: 5 };
const PRIORITY = { high: 0, medium: 1, low: 2 };
const ENGAGEMENT = ["hs_email_last_open_date", "hs_email_last_click_date", "notes_last_updated"];
const ROLE_LOCALPARTS = new Set(["info", "sales", "support", "admin", "contact", "hello", "office", "service",
  "marketing", "noreply", "no-reply", "billing", "team", "hr", "jobs", "webmaster", "postmaster"]);
const EMAIL_RE = new RegExp(
  "^(?:[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*|\"[^\"\\r\\n]+\")" +
  "@(?:[\\p{L}\\p{N}](?:[\\p{L}\\p{N}_-]*[\\p{L}\\p{N}])?\\.)+[\\p{L}\\p{Nl}\\p{No}]{2,}$", "u");
const COMPANY_SUFFIX = /(incorporated|inc|llc|ltd|limited|corporation|corp|company|co|gmbh|plc|股份有限公司|有限公司|公司)$/u;
export const FREE_SAMPLE_IDS = 10;

export function parseDate(v) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (/^\d{12,}$/.test(s)) return new Date(Number(s));
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/);
  if (!m) return null;
  const [, y, mo, d, h = "00", mi = "00", se = "00", tz] = m;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${se}${tz ? (tz === "Z" ? "Z" : tz.length === 5 ? tz.slice(0, 3) + ":" + tz.slice(3) : tz) : "Z"}`;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const dt = new Date(t);
  // reject rolled-over dates such as 2026-02-31
  if (!tz && (dt.getUTCMonth() + 1 !== Number(mo) || dt.getUTCDate() !== Number(d))) return null;
  return dt;
}

const nfkc = (s) => String(s ?? "").normalize("NFKC");
const normText = (s) => nfkc(s).toLowerCase().replace(/[^0-9a-z一-鿿]+/gu, "");
function normCompany(s) {
  let c = normText(s);
  for (;;) {
    const stripped = c.replace(COMPANY_SUFFIX, "");
    if (stripped === c || !stripped) return c;
    c = stripped;
  }
}
function normEmail(e) {
  e = nfkc(e).trim().toLowerCase();
  const at = e.indexOf("@");
  if (at < 0) return e;
  let local = e.slice(0, at);
  let domain = e.slice(at + 1);
  if (domain === "gmail.com" || domain === "googlemail.com") {
    local = local.split("+")[0].replace(/\./g, "");
    domain = "gmail.com";
  }
  return `${local}@${domain}`;
}
const idSort = (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);

function finding(id, title, severity, ids, action, denominator, extra = {}) {
  const uniq = [...new Set(ids)].sort(idSort);
  return { id, title, severity, count: uniq.length,
    share: denominator ? Math.round((uniq.length / denominator) * 1e4) / 1e4 : 0,
    affected_ids: uniq, action, ...extra };
}
const notEvaluated = (id, title, needs) =>
  ({ id, title, severity: "low", count: 0, share: 0, affected_ids: [], action: "", not_evaluated: true,
    needs_columns: needs });

// ---------------------------------------------------------------------------------------------
export function loadContacts(csvText) {
  const { header, records, issues } = parseCSV(csvText);
  if (!header.length) throw new Error("The file is empty or is not a CSV export.");
  const mapping = mapHeader(header);
  if (!("id" in mapping.fieldIndex)) throw new Error('No "Record ID" column found. Export contacts from HubSpot ' +
    'with the Record ID column included.');
  const fi = mapping.fieldIndex;
  const contacts = [];
  const seen = new Set();
  for (const cells of records) {
    const id = String(cells[fi.id] ?? "").trim();
    if (!id) { issues.contact_without_id_skipped = (issues.contact_without_id_skipped || 0) + 1; continue; }
    if (seen.has(id)) { issues.duplicate_record_id_skipped = (issues.duplicate_record_id_skipped || 0) + 1; continue; }
    seen.add(id);
    const p = {};
    for (const [field, idx] of Object.entries(fi)) if (field !== "id") p[field] = String(cells[idx] ?? "").trim();
    const custom = {};
    for (const c of mapping.custom) custom[c.name] = String(cells[c.index] ?? "").trim();
    contacts.push({ id, p, custom });
  }
  return { contacts, mapping, issues };
}

export function runAudit(csvText, opts = {}) {
  const t0 = Date.now();
  const asOf = opts.asOf ? new Date(opts.asOf) : new Date();
  const inactiveDays = opts.inactiveDays ?? 365;
  const { contacts, mapping, issues } = loadContacts(csvText);
  const has = (f) => f in mapping.fieldIndex;
  const marketable = contacts.filter((c) => isTrue(c.p.hs_marketable_status));
  const findings = [];

  // A1 unsubscribed or hard-bounced marketing contacts
  let a1ids = [];
  if (has("hs_marketable_status") && (has("hs_email_optout") || has("hs_email_hard_bounce_reason_enum"))) {
    a1ids = marketable.filter((c) => isTrue(c.p.hs_email_optout) || c.p.hs_email_hard_bounce_reason_enum).map((c) => c.id);
    findings.push(finding("A1", "Marketing contacts that can never receive email (unsubscribed or hard-bounced)",
      "high", a1ids, "Set as non-marketing contacts (no email can reach them).", marketable.length, { removable: true }));
  } else findings.push(notEvaluated("A1", "Unsubscribed or hard-bounced marketing contacts",
    ["Marketing contact status", "Unsubscribed from all email", "Email hard bounce reason"]));

  // A2 inactive marketing contacts
  if (has("hs_marketable_status") && ENGAGEMENT.some(has)) {
    const cutoff = asOf.getTime() - inactiveDays * DAY;
    const a1 = new Set(a1ids);
    const ids = [];
    let unparsable = 0;
    for (const c of marketable) {
      if (a1.has(c.id)) continue;
      let last = null;
      for (const f of ENGAGEMENT) {
        const raw = c.p[f];
        const d = parseDate(raw);
        if (raw && !d) unparsable++;
        if (d && (!last || d > last)) last = d;
      }
      const created = parseDate(c.p.createdate);
      if ((last && last.getTime() < cutoff) || (!last && created && created.getTime() < cutoff)) ids.push(c.id);
    }
    if (unparsable) issues.unparsable_engagement_dates = unparsable;
    findings.push(finding("A2", `Marketing contacts with no engagement for ${inactiveDays}+ days`, "medium", ids,
      "Review, then set as non-marketing or run a re-engagement campaign first.", marketable.length,
      { removable: !!opts.countInactive }));
  } else findings.push(notEvaluated("A2", "Inactive marketing contacts",
    ["Marketing contact status", "Last marketing email open date / click date / Last activity date"]));

  // A3 duplicates (union-find over normalised email and name+company keys)
  if (has("email") || (has("firstname") && has("lastname") && has("company"))) {
    const parent = new Map(contacts.map((c) => [c.id, c.id]));
    const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
    const byKey = new Map();
    for (const c of contacts) {
      const keys = [];
      const e = normEmail(c.p.email);
      if (e) keys.push("e\u0000" + e);
      const fn = normText(c.p.firstname), ln = normText(c.p.lastname), co = normCompany(c.p.company);
      if (fn && ln && co) keys.push("n\u0000" + [fn, ln].sort().join("\u0000") + "\u0000" + co);
      for (const k of keys) {
        if (byKey.has(k)) { const ra = find(byKey.get(k)), rb = find(c.id); if (ra !== rb) parent.set(rb, ra); }
        else byKey.set(k, c.id);
      }
    }
    const groups = new Map();
    for (const c of contacts) { const r = find(c.id); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(c.id); }
    const dup = [...groups.values()].filter((g) => g.length > 1).map((g) => g.sort(idSort));
    findings.push(finding("A3", "Duplicate contacts (same email, or same name + company)", "high", dup.flat(),
      "Merge each group (keep the oldest record).", contacts.length,
      { groups: dup, extra_records: dup.reduce((s, g) => s + g.length - 1, 0) }));
  } else findings.push(notEvaluated("A3", "Duplicate contacts", ["Email", "or First name + Last name + Company name"]));

  // A4 invalid or role-based emails among marketing contacts
  if (has("hs_marketable_status") && has("email")) {
    const invalid = [], role = [];
    for (const c of marketable) {
      const e = nfkc(c.p.email);
      if (!e || !EMAIL_RE.test(e)) invalid.push(c.id);
      else if (ROLE_LOCALPARTS.has(e.split("@")[0].toLowerCase())) role.push(c.id);
    }
    findings.push(finding("A4", "Marketing contacts with invalid or role-based email addresses", "medium",
      invalid.concat(role), "Fix invalid addresses; consider non-marketing for role inboxes.", marketable.length,
      { invalid_ids: invalid.sort(idSort), role_ids: role.sort(idSort) }));
  } else findings.push(notEvaluated("A4", "Invalid or role-based emails", ["Marketing contact status", "Email"]));

  // A5 missing key fields
  const required = ["lifecyclestage", "hubspot_owner_id"].filter(has);
  if (required.length) {
    const ids = [];
    const fill = {};
    for (const f of required) {
      const miss = contacts.filter((c) => !c.p[f]).map((c) => c.id);
      ids.push(...miss);
      fill[f] = Math.round((1 - miss.length / (contacts.length || 1)) * 1e4) / 1e4;
    }
    const sev = Object.values(fill).some((r) => r < 0.8) ? "medium" : "low";
    findings.push(finding("A5", `Contacts missing key fields (${required.join(", ")})`, sev, ids,
      "Backfill with a workflow or import; make the fields required on forms.", contacts.length, { fill_rate: fill }));
  } else findings.push(notEvaluated("A5", "Missing key fields", ["Lifecycle stage", "Contact owner"]));

  // A6 custom columns filled on < 1% of contacts
  if (mapping.custom.length) {
    const threshold = opts.propertyMinFill ?? 0.01;
    const n = contacts.length || 1;
    const unused = mapping.custom.filter((col) => contacts.filter((c) => c.custom[col.name]).length / n < threshold)
      .map((col) => col.name);
    findings.push(finding("A6", "Custom properties filled on <1% of contacts", "low", unused,
      "Archive or hide unused properties to keep forms and reports clean.", mapping.custom.length));
  } else findings.push(notEvaluated("A6", "Unused custom properties", ["(any custom property columns)"]));

  findings.sort((a, b) => PRIORITY[a.severity] - PRIORITY[b.severity] || b.count - a.count);
  const penalty = findings.filter((f) => f.count && !f.not_evaluated)
    .reduce((s, f) => s + SEVERITY_WEIGHT[f.severity] * Math.min(1, 4 * f.share), 0);
  const removable = [...new Set(findings.filter((f) => f.removable).flatMap((f) => f.affected_ids))];
  let savings = null;
  if (opts.pricePer1000 != null && opts.pricePer1000 !== "" && !Number.isNaN(Number(opts.pricePer1000))) {
    const price = Number(opts.pricePer1000);
    savings = { removable_marketing_contacts: removable.length, price_per_1000_input: price,
      estimated_monthly_saving: Math.round((removable.length / 1000) * price * 100) / 100,
      note: "Estimate = removable contacts / 1,000 × the price you entered. HubSpot applies non-marketing " +
        "changes after your next marketing-contact update date, and your contact tier is not downgraded " +
        "automatically — it changes at renewal. Check your own contract." };
  }
  return {
    engine_version: ENGINE_VERSION, as_of: asOf.toISOString().slice(0, 10),
    totals: { contacts: contacts.length, marketing_contacts: marketable.length,
      custom_properties: mapping.custom.length },
    health_score: Math.max(0, Math.round(100 - penalty)),
    evaluated: findings.filter((f) => !f.not_evaluated).map((f) => f.id).sort(),
    not_evaluated: findings.filter((f) => f.not_evaluated).map((f) => f.id).sort(),
    findings, removable_marketing_contacts: removable.length, savings,
    columns: { mapped: Object.keys(mapping.fieldIndex), missing: mapping.missing,
      custom: mapping.custom.map((c) => c.name), duplicate_columns: mapping.duplicateColumns },
    data_issues: issues, runtime_ms: Date.now() - t0,
  };
}

// Free tier: counts + up to FREE_SAMPLE_IDS example IDs per check. Licensed: everything.
export function applyTier(result, licensed) {
  if (licensed) return { ...result, tier: "licensed" };
  return { ...result, tier: "free", findings: result.findings.map((f) => {
    const { groups, invalid_ids, role_ids, ...rest } = f;
    return { ...rest, affected_ids: f.affected_ids.slice(0, FREE_SAMPLE_IDS),
      truncated: f.affected_ids.length > FREE_SAMPLE_IDS };
  }) };
}

export function fixCSV(result) {
  if (result.tier !== "licensed") throw new Error("The fix list is part of the paid plan.");
  const objectOf = { A6: "property" };
  const rows = [["Record ID", "object", "issue", "severity", "recommended_action"]];
  for (const f of result.findings) for (const id of f.affected_ids)
    rows.push([id, objectOf[f.id] || "contact", f.id, f.severity, f.action]);
  return toCSV(rows);
}
