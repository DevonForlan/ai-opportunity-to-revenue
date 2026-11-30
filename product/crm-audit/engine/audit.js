// Audit engine (pure functions, no DOM, no network). Two stages so the UI can re-run checks without re-parsing:
//   prepare(input, opts)  → dataset (parsed, mapped to canonical fields by a platform adapter, dates parsed)
//   audit(dataset, opts)  → result (checks A1–A6, score, savings). runAudit(input, opts) does both.
// Results carry record IDs and counts only (never emails, names or phones).
import { parseCSV, toCSV, codedError } from "./csv.js";
import { PLATFORMS, detectPlatform, mapHeader } from "./mapping.js";
import { parseDate, inferDayFirst } from "./dates.js";

export const ENGINE_VERSION = "0.2.0";
const DAY_MS = 86400000;
const SEVERITY_WEIGHT = { high: 30, medium: 15, low: 5 };
const PRIORITY = { high: 0, medium: 1, low: 2 };
const ENGAGEMENT = ["hs_email_last_open_date", "hs_email_last_click_date", "notes_last_updated",
  "notes_last_contacted", "hs_last_sales_activity_timestamp", "hs_sales_email_last_opened",
  "hs_sales_email_last_clicked", "hs_sales_email_last_replied"];
const DATE_FIELDS = ENGAGEMENT.concat(["createdate"]);
const ROLE_LOCALPARTS = new Set(["info", "sales", "support", "admin", "contact", "hello", "office", "service",
  "marketing", "noreply", "no-reply", "billing", "team", "hr", "jobs", "webmaster", "postmaster", "enquiries",
  "inquiries", "help", "accounts", "careers", "press", "news", "newsletter", "donotreply", "do-not-reply"]);
const EMAIL_RE = new RegExp(
  "^(?:[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*|\"[^\"\\r\\n]+\")" +
  "@(?:[\\p{L}\\p{N}](?:[\\p{L}\\p{N}_-]*[\\p{L}\\p{N}])?\\.)+[\\p{L}\\p{Nl}\\p{No}]{2,}$", "u");
const COMPANY_SUFFIX = /(incorporated|inc|llc|ltd|limited|corporation|corp|company|co|gmbh|plc|pteltd|pte|sdnbhd|bv|ag|sa|srl|kk|股份有限公司|有限公司|公司|集團)$/u;
const JP_COMPANY = /株式会社|有限会社|合同会社|\(株\)|\(有\)/gu;
const CJK = /[぀-ヿ㐀-鿿豈-﫿]/u;
export const FREE_SAMPLE_IDS = 10;
export const MAX_ROWS = 1000000;
const EMPTY = Object.freeze(Object.create(null));

const nfkc = (s) => String(s ?? "").normalize("NFKC");
const normText = (s) => nfkc(s).toLowerCase().replace(/[^0-9\p{L}]+/gu, "");
function normCompany(s) {
  // Capped at 200 characters: real company names are far shorter, and the cap keeps suffix stripping linear.
  let c = normText(nfkc(String(s ?? "").slice(0, 400)).replace(JP_COMPANY, "")).slice(0, 200);
  for (;;) {
    const stripped = c.replace(COMPANY_SUFFIX, "");
    if (stripped === c || !stripped) return c;
    c = stripped;
  }
}
// Drops single-letter initials ("John A." → "john") when another token remains.
function normGiven(s) {
  const tokens = nfkc(s).toLowerCase().split(/[\s.,]+/u).filter(Boolean);
  const kept = tokens.filter((t) => !/^\p{L}$/u.test(t) || CJK.test(t));
  return normText((kept.length ? kept : tokens).join(""));
}
function normEmail(e) {
  e = nfkc(e).trim().toLowerCase();
  const at = e.lastIndexOf("@");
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
const notEvaluated = (id, title, needs, extra = {}) =>
  ({ id, title, severity: "low", count: 0, share: 0, affected_ids: [], action: "", not_evaluated: true,
    needs_columns: needs, ...extra });

// ---------------------------------------------------------------------------------------------------------------
function asFiles(input) {
  if (typeof input === "string") return [{ name: "contacts.csv", text: input }];
  if (Array.isArray(input) && input.every((f) => f && typeof f.text === "string")) return input;
  throw new TypeError("Expected CSV text or an array of { name, text } files");
}

export function prepare(input, opts = {}) {
  const files = asFiles(input);
  const issues = {};
  const note = (k, n = 1) => { issues[k] = (issues[k] || 0) + n; };
  const contacts = [];
  const seen = new Set();
  const fields = new Set();
  const customStats = new Map(); // name → filled count
  const duplicateColumns = [];
  const fileInfo = [];
  let platformId = opts.platform && opts.platform !== "auto" ? opts.platform : null;
  let platform = platformId ? PLATFORMS[platformId] : null;
  if (platformId && !platform) throw new Error(`Unknown platform "${opts.platform}".`);
  let missingIdFile = false, sawHeader = false;

  // Called once per file with its header (before its first row). Returns per-file state, or null to skip the file.
  const setup = (header, fileNo, name) => {
    if (header.every((h) => !h.trim())) return null;
    if (!sawHeader) {
      sawHeader = true;
      if (header.some((h) => h.includes("�") || h.includes("\u0000")))
        throw codedError("E_ENCODING", "The file's text encoding could not be read. Save it as \"CSV UTF-8\" and load it again.");
      if (!platformId) { platformId = detectPlatform(header); platform = PLATFORMS[platformId]; }
    }
    const mapping = mapHeader(header, platformId);
    const fi = mapping.fieldIndex;
    duplicateColumns.push(...mapping.duplicateColumns);
    if (!("id" in fi)) {
      if (platform.requiresId) {
        const cjk = header.some((h) => CJK.test(h));
        throw codedError(cjk ? "E_NO_ID_LANG" : "E_NO_ID", 'No "Record ID" column found. Export contacts from HubSpot with the Record ID column included.' +
          (cjk ? " Your column names look non-English: switch your HubSpot language to English before exporting, or " +
            "choose \"Generic CSV\" as the platform." : ""));
      }
      missingIdFile = true;
    }
    for (const k of Object.keys(fi)) fields.add(k);
    for (const c of mapping.custom) if (!customStats.has(c.name)) customStats.set(c.name, 0);
    const pairs = Object.keys(fi).filter((k) => k !== "id").map((k) => [k, fi[k]]);
    return { fileNo, name, fi, pairs, custom: mapping.custom,
      ctx: { fileName: name, fileStatus: opts.fileStatus ? opts.fileStatus[name] : undefined, note, has: (x) => x in fi } };
  };

  for (const [fileNo, f] of files.entries()) {
    let st;
    const row = (cells, rowNo) => {
      if (!st) return;
      if (contacts.length >= MAX_ROWS) { note("rows_over_limit_skipped"); return; }
      const fi = st.fi;
      const id = "id" in fi ? String(cells[fi.id] ?? "").trim() : `row-${fileNo + 1}-${rowNo + 2}`;
      if (!id) { note("contact_without_id_skipped"); return; }
      if (seen.has(id)) { note("duplicate_record_id_skipped"); return; }
      if (platformId === "hubspot" && !/^\d+$/.test(id)) note("non_numeric_record_id");
      seen.add(id);
      const p = {}; // canonical field names only (never header text), so a plain object is safe
      for (const [field, idx] of st.pairs) p[field] = (cells[idx] ?? "").trim();
      let custom = null; // only non-empty custom values are kept (memory); keys come from headers → null prototype
      for (const col of st.custom) {
        const v = (cells[col.index] ?? "").trim();
        if (v) { (custom ||= Object.create(null))[col.name] = v; customStats.set(col.name, customStats.get(col.name) + 1); }
      }
      const c = { id, p, custom: custom || EMPTY, dates: null, file: st.name, billable: false, pending: false,
        optedOut: false, bounced: false, status: null };
      platform.prepare(c, st.ctx);
      contacts.push(c);
    };
    const res = parseCSV(f.text, { onRow: (cells, rowNo, header) => {
      if (st === undefined) st = setup(header, fileNo, f.name);
      row(cells, rowNo);
    } });
    if (st === undefined && res.header.length) st = setup(res.header, fileNo, f.name);
    for (const [k, v] of Object.entries(res.issues)) note(k, v);
    fileInfo.push({ name: f.name, rows: res.rowCount });
  }
  if (!sawHeader) throw codedError("E_EMPTY", "The file is empty or is not a CSV export.");
  if (missingIdFile) note("no_id_column_row_numbers_used");

  // Dates: infer D/M vs M/D per column from the values, then parse once.
  const dayFirst = {};
  const present = DATE_FIELDS.filter((f) => fields.has(f));
  for (const field of present) dayFirst[field] = opts.dayFirst ?? inferDayFirst(contacts.map((c) => c.p[field]));
  const bad = {};
  for (const c of contacts) {
    let dates = null;
    for (const field of present) {
      const raw = c.p[field];
      if (!raw) continue;
      const d = parseDate(raw, dayFirst[field]);
      (dates ||= {})[field] = d || "bad";
      if (!d) bad[field] = true;
    }
    c.dates = dates || EMPTY;
  }
  for (const field of present) if (dayFirst[field] === null && bad[field]) note("ambiguous_or_unparsable_dates_" + field);
  const relevant = new Set([...platform.lookup.values()]);
  return {
    platform: platformId, platformName: platform.name, contacts, fields, issues, dayFirst,
    custom: [...customStats.entries()].map(([name, filled]) => ({ name, filled })),
    duplicateColumns, files: fileInfo,
    missing: [...relevant].filter((x) => !fields.has(x)),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Savings by billing block. HubSpot/Mailchimp sell contacts in tiers; removing contacts only lowers the bill when
// it lets you drop to a smaller tier at renewal. Inputs come from the user (price per block, block size, optional
// current contracted tier). Returns null when no valid price was given.
export function computeSavings({ billable, removable, price, blockSize = 1000, contracted = null }) {
  const p = Number(price), size = Number(blockSize);
  if (price === null || price === undefined || price === "" || !Number.isFinite(p) || p < 0) return null;
  if (!Number.isFinite(size) || size < 1) return null;
  const k = Math.floor(size);
  const need = (n) => Math.max(1, Math.ceil(n / k)) * k;
  const cNum = Number(contracted);
  const hasContract = contracted !== null && contracted !== undefined && contracted !== "" && Number.isFinite(cNum) && cNum > 0;
  const tierNow = hasContract ? Math.max(need(cNum), need(billable)) : need(billable);
  const after = Math.max(0, billable - removable);
  const tierAfter = need(after);
  const blocksSaved = Math.max(0, (tierNow - tierAfter) / k);
  return {
    billable_contacts: billable, removable_contacts: removable, removable_marketing_contacts: removable,
    contacts_after_cleanup: after,
    block_size: k, price_per_block: p, contracted_tier_input: hasContract ? cNum : null,
    tier_now: tierNow, tier_after: tierAfter, blocks_saved: blocksSaved,
    estimated_monthly_saving: Math.round(blocksSaved * p * 100) / 100,
    linear_estimate: Math.round((removable / k) * p * 100) / 100,
    headroom_before_next_tier: tierNow - billable,
    headroom_after_cleanup: tierAfter - after,
    note: "Estimate only. It uses the price and block size you entered. Contacts set as non-marketing (HubSpot) " +
      "stop counting after the next marketing-contact update date; your purchased tier does not go down by itself — you " +
      "choose a lower tier at renewal. Check your own contract.",
  };
}

export function audit(ds, opts = {}) {
  const t0 = Date.now();
  const asOf = opts.asOf ? new Date(opts.asOf) : new Date();
  const inactiveDays = opts.inactiveDays ?? 365;
  const platform = PLATFORMS[ds.platform];
  const issues = { ...ds.issues };
  const note = (k, n = 1) => { issues[k] = (issues[k] || 0) + n; };
  const has = (f) => ds.fields.has(f);
  const contacts = ds.contacts;
  const billingKnown = !platform.billingField || has(platform.billingField) || ds.platform === "generic";
  const billable = billingKnown ? contacts.filter((c) => c.billable) : [];
  const findings = [];
  const removeTitle = ds.platform === "mailchimp" ? "Contacts you pay for that can never receive email (unsubscribed)"
    : "Marketing contacts that can never receive email (unsubscribed or hard-bounced)";

  // A1 unsubscribed or hard-bounced billable contacts
  let a1ids = [];
  const a1Possible = ds.platform === "mailchimp" || has("hs_email_optout") || has("hs_email_hard_bounce_reason_enum") ||
    has("hs_email_quarantined") || has("hs_email_bad_address") ||
    (ds.platform === "generic" && has("status"));
  if (billingKnown && a1Possible) {
    a1ids = billable.filter((c) => c.optedOut || c.bounced).map((c) => c.id);
    findings.push(finding("A1", removeTitle, "high", a1ids, platform.removeAction, billable.length, { removable: true }));
  } else findings.push(notEvaluated("A1", "Unsubscribed or hard-bounced marketing contacts",
    ["Marketing contact status", "Unsubscribed from all email", "Email hard bounce reason"]));

  // A2 inactive billable contacts. A contact with an unreadable date is excluded (not guessed) and counted.
  if (billingKnown && ENGAGEMENT.some(has)) {
    const cutoff = asOf.getTime() - inactiveDays * DAY_MS;
    const a1 = new Set(a1ids);
    const ids = [];
    let bad = 0, none = 0;
    for (const c of billable) {
      if (a1.has(c.id)) continue;
      let last = null, unreadable = false;
      for (const f of ENGAGEMENT) {
        const d = c.dates[f];
        if (d === "bad") unreadable = true;
        else if (d && (!last || d > last)) last = d;
      }
      if (unreadable) { bad++; continue; }
      if (last) { if (last.getTime() <= cutoff) ids.push(c.id); continue; }
      const created = c.dates.createdate;
      if (created === "bad") { bad++; continue; }
      if (created) { if (created.getTime() <= cutoff) ids.push(c.id); continue; }
      none++;
    }
    if (bad) note("a2_skipped_unreadable_dates", bad);
    if (none) note("a2_skipped_no_dates", none);
    findings.push(finding("A2", `Marketing contacts with no engagement for ${inactiveDays}+ days`, "medium", ids,
      "Review, then set as non-marketing or run a re-engagement campaign first.", billable.length,
      { removable: !!opts.countInactive, skipped_unreadable_dates: bad, skipped_no_dates: none }));
  } else findings.push(notEvaluated("A2", "Inactive marketing contacts",
    ["Marketing contact status", "Last marketing email open date / click date / Last activity date"]));

  // A3 duplicates (union-find over normalised email and name + company keys)
  if (has("email") || (has("firstname") && has("lastname") && has("company"))) {
    // Union-find over contact indexes (Int32Array) — far less memory than string-keyed maps on large files.
    const parent = new Int32Array(contacts.length);
    for (let i = 0; i < parent.length; i++) parent[i] = i;
    const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const byKey = new Map(); // normalised key → first contact index
    const union = (k, i) => {
      const j = byKey.get(k);
      if (j === undefined) { byKey.set(k, i); return; }
      const ra = find(j), rb = find(i);
      if (ra !== rb) parent[rb] = ra;
    };
    // A name with a middle initial ("John A.") is only matched to the same name WITHOUT an initial; it never
    // registers the initial-less key itself, so "John A." and "John B." are not merged with each other.
    const probes = [];
    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      const e = normEmail(c.p.email);
      if (e && e.includes("@")) union("e\u0000" + e, i);
      const co = normCompany(c.p.company);
      if (co) {
        const fnFull = normText(c.p.firstname), fn = normGiven(c.p.firstname), ln = normText(c.p.lastname);
        if (fnFull && ln) union("n\u0000" + (fnFull < ln ? fnFull + "\u0000" + ln : ln + "\u0000" + fnFull) + "\u0000" + co, i);
        if (fn && ln && fn !== fnFull) probes.push(i, "n\u0000" + (fn < ln ? fn + "\u0000" + ln : ln + "\u0000" + fn) + "\u0000" + co);
        const full = fnFull + ln;
        if (full.length >= 2 && CJK.test(full)) {
          union("c\u0000" + ln + fnFull + "\u0000" + co, i);
          union("c\u0000" + fnFull + ln + "\u0000" + co, i);
        }
      }
    }
    for (let p = 0; p < probes.length; p += 2) if (byKey.has(probes[p + 1])) union(probes[p + 1], probes[p]);
    byKey.clear();
    const size = new Int32Array(contacts.length);
    for (let i = 0; i < contacts.length; i++) size[find(i)]++;
    const groups = new Map(); // only roots of groups with 2+ members, in order of first member
    for (let i = 0; i < contacts.length; i++) {
      const r = parent[i] === i ? i : find(i);
      if (size[r] < 2) continue;
      let g = groups.get(r);
      if (!g) groups.set(r, (g = []));
      g.push(contacts[i]);
    }
    const dupGroups = [...groups.values()];
    const ageKey = (c) => { const d = c.dates.createdate; return d && d !== "bad" ? d.getTime() : Infinity; };
    const sources = {};
    for (const g of dupGroups) {
      g.sort((a, b) => ageKey(a) - ageKey(b) || idSort(a.id, b.id));
      if (has("record_source")) for (const c of g.slice(1)) {
        const s = c.p.record_source || "(blank)";
        sources[s] = (sources[s] || 0) + 1;
      }
    }
    const dup = dupGroups.map((g) => g.map((c) => c.id));
    findings.push(finding("A3", "Duplicate contacts (same email, or same name + company)", "high", dup.flat(),
      "Merge each group into its oldest record.", contacts.length,
      { groups: dup, group_count: dup.length, extra_records: dup.reduce((s, g) => s + g.length - 1, 0),
        duplicate_sources: has("record_source") ? sources : null }));
  } else findings.push(notEvaluated("A3", "Duplicate contacts", ["Email", "or First name + Last name + Company name"]));

  // A4 invalid or role-based emails among billable contacts
  if (billingKnown && has("email")) {
    const invalid = [], role = [];
    for (const c of billable) {
      const e = nfkc(c.p.email).trim();
      if (!e || !EMAIL_RE.test(e)) invalid.push(c.id);
      else if (ROLE_LOCALPARTS.has(e.split("@")[0].toLowerCase())) role.push(c.id);
    }
    findings.push(finding("A4", "Marketing contacts with invalid or role-based email addresses", "medium",
      invalid.concat(role), "Fix invalid addresses; consider non-marketing for role inboxes.", billable.length,
      { invalid_ids: invalid.sort(idSort), role_ids: role.sort(idSort) }));
  } else findings.push(notEvaluated("A4", "Invalid or role-based emails", ["Marketing contact status", "Email"]));

  // A5 missing key fields
  const required = platform.requiredFields.filter(has);
  if (required.length && contacts.length) {
    const ids = [];
    const fill = {};
    for (const f of required) {
      const miss = contacts.filter((c) => !c.p[f]).map((c) => c.id);
      ids.push(...miss);
      fill[f] = Math.round((1 - miss.length / contacts.length) * 1e4) / 1e4;
    }
    const sev = Object.values(fill).some((r) => r < 0.8) ? "medium" : "low";
    findings.push(finding("A5", `Contacts missing key fields (${required.join(", ")})`, sev, ids,
      "Backfill with a workflow or import; make the fields required on forms.", contacts.length, { fill_rate: fill }));
  } else findings.push(notEvaluated("A5", "Missing key fields", platform.requiredFields.length
    ? ["Lifecycle stage", "Contact owner"] : [], platform.requiredFields.length ? {} : { not_applicable: true }));

  // A6 custom columns filled on < 1% of contacts
  if (ds.custom.length && contacts.length) {
    const threshold = opts.propertyMinFill ?? 0.01;
    const unused = ds.custom.filter((col) => col.filled / contacts.length < threshold).map((col) => col.name);
    findings.push(finding("A6", "Custom properties filled on <1% of contacts", "low", unused,
      "Archive or hide unused properties to keep forms and reports clean.", ds.custom.length));
  } else findings.push(notEvaluated("A6", "Unused custom properties", ["(any custom property columns)"]));

  findings.sort((a, b) => PRIORITY[a.severity] - PRIORITY[b.severity] || b.count - a.count);
  const penalty = findings.filter((f) => f.count && !f.not_evaluated)
    .reduce((s, f) => s + SEVERITY_WEIGHT[f.severity] * Math.min(1, 4 * f.share), 0);
  // Contacts already set to become non-marketing at the next update are not counted as savings from this audit.
  const pending = new Set(billable.filter((c) => c.pending).map((c) => c.id));
  if (pending.size) note("already_set_to_non_marketing", pending.size);
  const removable = [...new Set(findings.filter((f) => f.removable).flatMap((f) => f.affected_ids))]
    .filter((id) => !pending.has(id));
  const priceInput = opts.price ?? opts.pricePer1000;
  const savings = computeSavings({ billable: billable.length - pending.size, removable: removable.length,
    price: priceInput, blockSize: opts.price != null ? (opts.blockSize ?? 1000) : 1000, contracted: opts.contracted });
  if (savings) savings.already_pending_non_marketing = pending.size;
  if (priceInput !== undefined && priceInput !== null && priceInput !== "" && !savings) note("invalid_price_ignored");
  return {
    engine_version: ENGINE_VERSION, as_of: asOf.toISOString().slice(0, 10),
    platform: ds.platform, platform_name: ds.platformName, billing_rule: platform.billing,
    totals: { contacts: contacts.length, marketing_contacts: billable.length, custom_properties: ds.custom.length,
      files: ds.files.length },
    health_score: contacts.length ? Math.max(0, Math.round(100 - penalty)) : null,
    evaluated: findings.filter((f) => !f.not_evaluated).map((f) => f.id).sort(),
    not_evaluated: findings.filter((f) => f.not_evaluated).map((f) => f.id).sort(),
    findings, removable_marketing_contacts: removable.length, savings,
    columns: { mapped: [...ds.fields], missing: ds.missing, custom: ds.custom.map((c) => c.name),
      duplicate_columns: ds.duplicateColumns },
    data_issues: issues, runtime_ms: Date.now() - t0,
  };
}

export function runAudit(input, opts = {}) {
  return audit(prepare(input, opts), opts);
}

// Backward-compatible names (v0.1 API).
export const loadContacts = (input, opts) => prepare(input, opts);
export { parseDate };

// Free tier: counts + up to FREE_SAMPLE_IDS example IDs per check. Licensed: everything, stamped with the license
// reference (a random order ID, not personal data) so shared reports are traceable.
export function applyTier(result, license) {
  const licensed = license === true || (license && license.valid === true);
  if (licensed) return { ...result, tier: "licensed", license_ref: license && license.sub ? String(license.sub) : null };
  return { ...result, tier: "free", findings: result.findings.map((f) => {
    const { groups, invalid_ids, role_ids, ...rest } = f;
    if (groups) { // example groups, whole, while the total stays within FREE_SAMPLE_IDS
      const sample = [];
      let n = 0;
      for (const g of groups) { if (n + g.length > FREE_SAMPLE_IDS || sample.length >= 3) break; sample.push(g); n += g.length; }
      return { ...rest, groups: sample, affected_ids: sample.flat(), truncated: f.affected_ids.length > n };
    }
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

// One import-ready file per contact check (paid). HubSpot: a single "Record ID" column, which can be imported to
// build a static list and then filtered in HubSpot. Mailchimp: "Email Address" (Mailchimp matches on email; the
// file is created locally and never leaves the computer). Returns [{ name, csv, count }].
export function actionFiles(result, ds) {
  if (result.tier !== "licensed") throw new Error("Action files are part of the paid plan.");
  const byId = ds ? new Map(ds.contacts.map((c) => [c.id, c])) : new Map();
  const slug = { A1: "unreachable", A2: "inactive", A3: "duplicates", A4: "invalid-or-role-email", A5: "missing-fields" };
  const out = [];
  for (const f of result.findings) {
    if (f.not_evaluated || !f.count || !(f.id in slug)) continue;
    let rows;
    if (result.platform === "mailchimp") {
      rows = [["Email Address"]].concat(f.affected_ids.map((id) => [byId.get(id)?.p.email || ""]).filter((r) => r[0]));
    } else rows = [["Record ID"]].concat(f.affected_ids.map((id) => [id]));
    out.push({ name: `${f.id}-${slug[f.id]}.csv`, csv: toCSV(rows), count: rows.length - 1 });
  }
  return out;
}

// Before/after comparison of two full (licensed-internal) results, e.g. a cleanup or a CRM migration.
export function compareResults(before, after) {
  const fb = new Map(before.findings.map((f) => [f.id, f]));
  const checks = after.findings.map((fa) => {
    const b = fb.get(fa.id);
    if (!b || b.not_evaluated || fa.not_evaluated) return { id: fa.id, title: fa.title, comparable: false };
    const sb = new Set(b.affected_ids), sa = new Set(fa.affected_ids);
    return { id: fa.id, title: fa.title, comparable: true, before: b.count, after: fa.count,
      delta: fa.count - b.count, resolved: [...sb].filter((x) => !sa.has(x)).length,
      new: [...sa].filter((x) => !sb.has(x)).length };
  });
  const d = (a, b) => (a == null || b == null ? null : a - b);
  return {
    before_as_of: before.as_of, after_as_of: after.as_of, platform_before: before.platform, platform_after: after.platform,
    contacts: { before: before.totals.contacts, after: after.totals.contacts, delta: d(after.totals.contacts, before.totals.contacts) },
    marketing_contacts: { before: before.totals.marketing_contacts, after: after.totals.marketing_contacts,
      delta: d(after.totals.marketing_contacts, before.totals.marketing_contacts) },
    health_score: { before: before.health_score, after: after.health_score, delta: d(after.health_score, before.health_score) },
    checks,
  };
}
