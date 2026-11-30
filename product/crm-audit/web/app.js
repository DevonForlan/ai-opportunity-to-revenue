// UI glue. Bundled with the engine into one inline script by build.mjs (no imports at runtime, no network).
// All user/file-derived text is inserted with textContent / createTextNode — never as HTML.
/* global prepare, audit, applyTier, fixCSV, actionFiles, compareResults, fileToTexts, verifyLicense, makeT,
   STRINGS, ENGINE_VERSION, FREE_SAMPLE_IDS, PUBLIC_KEY_JWK, PRODUCT, SELF_TEST */
// Capacity: chosen from tools/perf-browser.mjs + tests/security/resource-limits.test.mjs (2 GiB heap budget).
const MAX_FILE_MB = 100;
const CHECK_IDS = ["A1", "A2", "A3", "A4", "A5", "A6"];
const $ = (id) => document.getElementById(id);
const ui = {
  lang: /^zh/i.test((typeof navigator !== "undefined" && navigator.language) || "") ? "zh-TW" : "en",
  raw: [], texts: [], ds: null, full: null, license: null, licenseMsg: null, fileStatus: {},
  compare: null, error: null, busy: false, lastStatus: "",
};
let t = makeT(ui.lang);

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v);
  }
  for (const k of kids) n.append(k);
  return n;
};
const show = (node, on) => node.classList.toggle("hidden", !on);
const fmt = (n, d = 0) => (n == null || Number.isNaN(n) ? "—" : Number(n).toLocaleString(ui.lang === "zh-TW" ? "zh-TW" : "en-US",
  { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const currency = () => ($("currency").value || "").trim().slice(0, 8);

// ---------------------------------------------------------------------------------------------- i18n
function applyStatic() {
  document.documentElement.lang = ui.lang === "zh-TW" ? "zh-Hant-TW" : "en";
  document.title = t("title");
  for (const n of document.querySelectorAll("[data-i18n]")) n.textContent = t(n.getAttribute("data-i18n"));
  for (const n of document.querySelectorAll("[data-i18n-list]"))
    n.replaceChildren(...t(n.getAttribute("data-i18n-list")).map((s) => el("li", { text: s })));
  for (const n of document.querySelectorAll("[data-i18n-row]"))
    n.replaceChildren(...t(n.getAttribute("data-i18n-row")).map((s) => el("th", { text: s, scope: "col" })));
  $("col-table").replaceChildren(...t("col_table").map((r) => el("tr", {}, ...r.map((c) => el("td", { text: c })))));
  $("footer").textContent = t("footer", { v: ENGINE_VERSION });
  const price = PRODUCT && PRODUCT.price_display;
  $("price-line").textContent = price ? t("price_line", { price }) : "";
  // The purchase address is shown as plain text, not a link: the page contains no outbound links at all.
  const buyUrl = PRODUCT && /^https:\/\/[^\s<>"]+$/.test(PRODUCT.buy_url || "") ? PRODUCT.buy_url : null;
  show($("buy"), !!buyUrl);
  $("buy").textContent = buyUrl ? t("buy_at", { url: buyUrl }) : "";
  show($("buy-unavailable"), !buyUrl);
}

// ---------------------------------------------------------------------------------------------- errors / status
function setError(code, vars = {}) {
  ui.error = code ? { code, vars } : null;
  const box = $("error");
  if (!code) { box.textContent = ""; show(box, false); return; }
  box.textContent = t("errors." + code, vars);
  show(box, true);
}
function errorCodeOf(err) {
  if (err && err.code && STRINGS.en.errors[err.code]) return [err.code, {}];
  return ["E_UNKNOWN", { msg: String((err && err.message) || err).slice(0, 200) }];
}
const fileStatus = (msg) => { $("file-status").textContent = msg; };

// ---------------------------------------------------------------------------------------------- loading
function readOpts() {
  const blockSel = $("block").value;
  const block = blockSel === "custom" ? Number($("block-custom").value) || 1000 : Number(blockSel);
  let days = Number($("days").value) || 365;
  show($("days-msg"), days < 30);
  days = Math.max(30, days);
  const price = $("price").value.trim();
  return { inactiveDays: days, price: price === "" ? null : Number(price), blockSize: block,
    contracted: $("contracted").value.trim() === "" ? null : Number($("contracted").value) };
}

async function decodeAll() {
  const enc = $("encoding").value;
  const fallback = enc === "auto" ? (ui.lang === "zh-TW" ? "big5" : "windows-1252") : enc;
  const texts = [];
  for (const f of ui.raw) texts.push(...await fileToTexts(f.name, f.bytes, fallback));
  return texts;
}

async function loadFiles(list) {
  const files = [...(list || [])];
  if (!files.length) return;
  setError(null);
  const total = files.reduce((s, f) => s + f.size, 0);
  if (total > MAX_FILE_MB * 1024 * 1024) { setError("E_TOO_BIG", { mb: MAX_FILE_MB }); return; }
  fileStatus(t("reading", { file: files.map((f) => f.name).join(", ") }));
  try {
    ui.raw = [];
    for (const f of files) ui.raw.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
    ui.texts = await decodeAll();
  } catch (err) {
    ui.raw = []; ui.texts = [];
    fileStatus("");
    if (err && err.code) setError(...errorCodeOf(err)); else setError("E_READ");
    show($("results"), false);
    return;
  }
  ui.fileStatus = {};
  ui.compare = null;
  await prepareAndRender(true);
}

async function prepareAndRender(focus) {
  if (!ui.texts.length) return;
  const t0 = performance.now();
  const rows = ui.texts.reduce((s, x) => s + (x.text.match(/\n/g) || []).length, 0);
  fileStatus(t("analysing", { n: fmt(rows) }));
  await new Promise((r) => setTimeout(r, 0)); // let the status paint before heavy work
  try {
    ui.ds = prepare(ui.texts.map((x) => ({ name: x.name, text: x.text })), { platform: $("platform").value,
      fileStatus: ui.fileStatus });
  } catch (err) {
    ui.ds = null;
    setError(...errorCodeOf(err));
    show($("results"), false);
    fileStatus("");
    return;
  }
  setError(null);
  render();
  const s = ((performance.now() - t0) / 1000).toFixed(1);
  fileStatus(t("done_status", { file: ui.texts.map((x) => x.name).join(", "), n: fmt(ui.ds.contacts.length), s }));
  $("step1").open = false;
  if (focus) $("results-h").focus();
}

// ---------------------------------------------------------------------------------------------- rendering
function checkTitle(f, r) {
  const c = `checks.${f.id}`;
  if (f.id === "A1" && r.platform === "mailchimp") return t(c + ".t_mc");
  return t(c + ".t", { days: readOpts().inactiveDays });
}

function copyButton(id, ids) {
  const b = el("button", { type: "button", class: "secondary", "aria-label": t("copy_ids_aria", { id }) });
  b.textContent = t("copy_ids");
  b.addEventListener("click", async () => {
    const txt = ids.join("\n");
    try { await navigator.clipboard.writeText(txt); } catch {
      const ta = el("textarea"); ta.value = txt; document.body.append(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* ignore */ } ta.remove();
    }
    b.textContent = t("copied");
    setTimeout(() => { b.textContent = t("copy_ids"); }, 1500);
  });
  return b;
}

function findingCard(f, r, licensed) {
  const card = el("article", { class: `card finding ${f.severity}`, "data-check": f.id });
  const head = el("div", { class: "finding-head" },
    el("h3", {}, el("span", { class: `badge ${f.severity}`, text: t("sev." + f.severity) }), checkTitle(f, r)),
    el("span", { class: "small muted", text: t("check_code", { id: f.id }) }));
  card.append(head);
  let countText;
  if (f.id === "A6") countText = t("of_props", { n: fmt(f.count), d: fmt(r.totals.custom_properties) });
  else if (f.id === "A3") countText = t("dup_counts", { g: fmt(f.group_count), m: fmt(f.extra_records) }) + " · " +
    t("of_all", { n: fmt(f.count), d: fmt(r.totals.contacts), p: pct(f.share) });
  else if (f.id === "A5") countText = t("of_all", { n: fmt(f.count), d: fmt(r.totals.contacts), p: pct(f.share) });
  else countText = t("of_billable", { n: fmt(f.count), d: fmt(r.totals.marketing_contacts), p: pct(f.share) });
  card.append(el("p", { class: "count", text: countText }));
  if (f.id === "A5" && f.fill_rate) card.append(el("p", { class: "small", text: t("fill_rates", { list:
    Object.entries(f.fill_rate).map(([k, v]) => `${k === "lifecyclestage" ? "Lifecycle stage" : "Contact owner"} ${pct(v)}`).join(" · ") }) }));
  if (f.id === "A3" && f.duplicate_sources && Object.keys(f.duplicate_sources).length) {
    const list = Object.entries(f.duplicate_sources).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} (${fmt(v)})`).join(", ");
    card.append(el("p", { class: "small", text: t("dup_sources", { list }) }));
  }
  if (f.id === "A2" && (f.skipped_unreadable_dates || f.skipped_no_dates))
    card.append(el("p", { class: "small warn", text: t("skipped_dates", { n: fmt(f.skipped_unreadable_dates), m: fmt(f.skipped_no_dates) }) }));
  const why = f.id === "A1" && r.platform === "mailchimp" ? t("checks.A1.why_mc") : t(`checks.${f.id}.why`);
  card.append(el("p", {}, el("b", { text: t("why") + ": " }), why));
  let how = t(`checks.${f.id}.how`);
  if (f.id === "A1" && r.platform === "mailchimp") how = t("checks.A1.how_mc");
  else if (f.id === "A1" && r.platform === "generic") how = t("checks.A1.how_generic");
  card.append(el("p", { style: "margin-bottom:0" }, el("b", { text: t("how") + ":" })), el("ol", {}, ...how.map((s) => el("li", { text: s }))));
  if (!f.count) { card.append(el("p", { class: "small muted", text: t("no_issues") })); return card; }
  const ids = f.affected_ids;
  let label;
  if (licensed) label = t("all_ids", { n: fmt(f.count) });
  else if (f.id === "A3") label = t("example_groups", { k: (f.groups || []).length, g: fmt(f.group_count) });
  else label = t("examples", { k: ids.length, n: fmt(f.count) });
  const idText = f.id === "A3" && f.groups ? f.groups.map((g) => g.join(" + ")).join(" | ") : ids.join(", ");
  card.append(el("p", { class: "small", style: "margin-bottom:2px", text: label }), el("div", { class: "ids", text: idText }));
  if (f.id !== "A6") card.append(el("p", { class: "small muted", style: "margin:4px 0",
    text: r.platform === "hubspot" ? t("ids_help_hubspot") : t("ids_help_other") }));
  card.append(copyButton(f.id, ids));
  return card;
}

function renderColumnCheck(r) {
  const needs = { id: ["A1", "A2", "A3", "A4", "A5", "A6"], hs_marketable_status: ["A1", "A2", "A4"],
    hs_email_optout: ["A1"], hs_email_hard_bounce_reason_enum: ["A1"], hs_email_last_open_date: ["A2"],
    hs_email_last_click_date: ["A2"], notes_last_updated: ["A2"], createdate: ["A2"], email: ["A3", "A4"],
    firstname: ["A3"], lastname: ["A3"], company: ["A3"], lifecyclestage: ["A5"], hubspot_owner_id: ["A5"] };
  const label = { id: "Record ID", hs_marketable_status: "Marketing contact status", hs_email_optout: "Unsubscribed from all email",
    hs_email_hard_bounce_reason_enum: "Email hard bounce reason", hs_email_last_open_date: "Last marketing email open date",
    hs_email_last_click_date: "Last marketing email click date", notes_last_updated: "Last activity date",
    createdate: "Create date", email: "Email", firstname: "First name", lastname: "Last name", company: "Company name",
    lifecyclestage: "Lifecycle stage", hubspot_owner_id: "Contact owner" };
  const fields = r.platform === "hubspot" ? Object.keys(label)
    : Object.keys(label).filter((k) => !["hs_marketable_status"].includes(k) || r.platform === "generic");
  const mapped = new Set(r.columns.mapped);
  const items = fields.map((k) => {
    const ok = mapped.has(k);
    return el("li", {}, el("span", { class: ok ? "ok" : "miss", text: ok ? "✓ " : "✗ " }), label[k],
      ok ? "" : el("span", { class: "small muted", text: " — " + t("colcheck_missing_adds", { checks: needs[k].join(", ") }) }));
  });
  $("colcheck-h").textContent = t("colcheck_h", { found: fields.filter((k) => mapped.has(k)).length, total: fields.length });
  $("colcheck-list").replaceChildren(...items);
}

function renderNotes(r) {
  const notes = [];
  for (const [k, v] of Object.entries(r.data_issues)) {
    if (/^ambiguous_or_unparsable_dates_/.test(k)) continue;
    const key = "issues." + k;
    const s = t(key, { n: fmt(v) });
    notes.push(s === key || typeof s !== "string" ? t("issue_generic", { k: k.replace(/_/g, " "), n: fmt(v) }) : s);
  }
  for (const x of ui.texts) if (x.note) notes.push(t("issues.encoding", { enc: x.encoding }));
  const sample = ui.texts.map((x) => x.text.slice(0, 200000)).join("");
  if (sample.length && (sample.match(/�/g) || []).length > Math.max(3, sample.length / 1000)) notes.push(t("issues.garbled"));
  const box = $("notes");
  box.replaceChildren(el("b", { text: t("notes_h") + ": " }), el("ul", {}, ...notes.map((s) => el("li", { text: s }))));
  show(box, notes.length > 0);
}

function renderFileList(r) {
  const box = $("file-list");
  box.replaceChildren();
  if (r.platform !== "mailchimp" && ui.texts.length < 2) return;
  box.append(el("p", { style: "margin:4px 0", text: t("files_loaded", { list: "" }) }));
  for (const f of ui.texts) {
    const row = el("div", {}, el("span", { text: f.name + " " }));
    if (r.platform === "mailchimp") {
      const sel = el("select", { "aria-label": t("file_status", { file: f.name }) });
      const current = ui.fileStatus[f.name] || "";
      sel.append(el("option", { value: "", text: t("platform_auto") }));
      for (const s of ["subscribed", "unsubscribed", "nonsubscribed", "cleaned", "archived"])
        sel.append(el("option", { value: s, text: t("mc_status." + s) }));
      sel.value = current;
      sel.addEventListener("change", () => {
        if (sel.value) ui.fileStatus[f.name] = sel.value; else delete ui.fileStatus[f.name];
        prepareAndRender(false);
      });
      row.append(sel);
    }
    box.append(row);
  }
}

function render() {
  if (!ui.ds) return;
  const opts = readOpts();
  ui.full = audit(ui.ds, opts);
  const licensed = !!(ui.license && ui.license.valid);
  const r = applyTier(ui.full, ui.license);
  const lang = ui.lang;
  $("platform-detected").textContent = t("platform_detected", { p: ui.ds.platformName });
  const name = $("report-for").value.trim();
  const k = r.evaluated.length, total = CHECK_IDS.length - r.findings.filter((f) => f.not_applicable).length;
  $("report-title").textContent = t("report_title", { name: name ? t("report_for_sep", { name }) : "", date: r.as_of,
    n: fmt(r.totals.contacts), k, t: total });
  renderColumnCheck(r);
  renderFileList(r);
  const missing = r.findings.filter((f) => f.not_evaluated && !f.not_applicable);
  show($("coverage"), missing.length > 0);
  $("coverage").textContent = missing.length ? t("coverage", { k, t: total, list: missing.map((f) => checkTitle(f, r)).join("; ") }) : "";
  const a1 = r.findings.find((f) => f.id === "A1");
  const a1ok = a1 && !a1.not_evaluated;
  $("k-removable").textContent = a1ok ? fmt(r.removable_marketing_contacts) : t("not_checked");
  if (!a1ok) { $("k-saving").textContent = t("not_checked"); $("k-saving-label").textContent = t("kpi_saving"); }
  else if (!r.savings) { $("k-saving").textContent = "—"; $("k-saving-label").textContent = t("kpi_saving_none"); }
  else { $("k-saving").textContent = `${fmt(r.savings.estimated_monthly_saving, 2)} ${currency()}`; $("k-saving-label").textContent = t("kpi_saving"); }
  $("k-score").textContent = r.health_score == null ? "—"
    : missing.length ? `${r.health_score}/100 · ${t("partial", { k, t: total })}` : `${r.health_score}/100`;
  $("k-contacts").textContent = fmt(r.totals.contacts);
  renderNotes(r);
  $("findings").replaceChildren(...r.findings.filter((f) => !f.not_evaluated).map((f) => findingCard(f, r, licensed)));
  // savings explanation
  const s = r.savings;
  show($("saving-box"), !!(s && a1ok));
  if (s && a1ok) {
    const cur = currency();
    $("saving-body").textContent = t("saving_body", { now: fmt(s.billable_contacts), r: fmt(s.removable_contacts),
      after: fmt(s.contacts_after_cleanup), tierNow: fmt(s.tier_now), tierAfter: fmt(s.tier_after), blocks: fmt(s.blocks_saved),
      size: fmt(s.block_size), price: fmt(s.price_per_block, 2), saving: fmt(s.estimated_monthly_saving, 2), cur });
    const extra = [t("saving_linear", { lin: fmt(s.linear_estimate, 2), cur }),
      t("saving_headroom", { h: fmt(s.headroom_before_next_tier), h2: fmt(s.headroom_after_cleanup) })];
    if (s.already_pending_non_marketing) extra.push(t("saving_pending", { n: fmt(s.already_pending_non_marketing) }));
    $("saving-extra").replaceChildren(...extra.map((x) => el("li", { text: x })));
  }
  // tier panel
  $("tier-msg").textContent = licensed ? t("tier_licensed") : t("tier_free");
  show($("tier-items"), !licensed);
  $("dl-csv").textContent = licensed ? t("dl_fix") : t("dl_fix_locked");
  $("dl-csv").disabled = !licensed;
  show($("dl-actions"), licensed);
  $("license-ref").textContent = licensed && r.license_ref ? t("tier_ref", { ref: r.license_ref }) : "";
  show($("free-print"), !licensed);
  renderLicenseMsg();
  renderCompare();
  show($("results"), true);
  const issues = r.findings.filter((f) => !f.not_evaluated && f.count).length;
  const status = t("status_done", { k, t: total, f: issues });
  if (status !== ui.lastStatus) { $("status").textContent = status; ui.lastStatus = status; }
  void lang;
}

// ---------------------------------------------------------------------------------------------- compare
function renderCompare() {
  const out = $("compare-out");
  show($("compare-clear"), !!ui.compare);
  if (!ui.compare || !ui.full) { out.replaceChildren(); return; }
  let c;
  try { c = compareResults(audit(ui.compare, readOpts()), ui.full); } catch { out.replaceChildren(); return; }
  const rows = c.checks.map((x) => el("tr", {}, el("td", { text: `${x.id} ${checkTitle(x, ui.full)}` }),
    ...(x.comparable ? [fmt(x.before), fmt(x.after), (x.delta > 0 ? "+" : "") + fmt(x.delta), fmt(x.resolved), fmt(x.new)]
      .map((v) => el("td", { text: v })) : [el("td", { text: t("compare_na"), colspan: "5" })])));
  out.replaceChildren(
    el("p", { text: t("compare_totals", { b: fmt(c.contacts.before), a: fmt(c.contacts.after), mb: fmt(c.marketing_contacts.before),
      ma: fmt(c.marketing_contacts.after), sb: c.health_score.before ?? "—", sa: c.health_score.after ?? "—" }) }),
    el("div", { class: "table-wrap" }, el("table", { class: "small" },
      el("thead", {}, el("tr", {}, ...t("compare_head").map((h) => el("th", { text: h, scope: "col" })))), el("tbody", {}, ...rows))));
}

async function loadCompare(list) {
  const files = [...(list || [])];
  if (!files.length) return;
  try {
    const texts = [];
    for (const f of files) texts.push(...await fileToTexts(f.name, new Uint8Array(await f.arrayBuffer()),
      ui.lang === "zh-TW" ? "big5" : "windows-1252"));
    ui.compare = prepare(texts.map((x) => ({ name: x.name, text: x.text })), { platform: ui.ds ? ui.ds.platform : "auto" });
    setError(null);
  } catch (err) { ui.compare = null; setError(...errorCodeOf(err)); }
  render();
}

// ---------------------------------------------------------------------------------------------- license
const LIC_MSG = { "malformed key": "lic_malformed", "signature does not match": "lic_bad", "invalid key": "lic_bad",
  "key expired": "lic_expired", "key revoked": "lic_revoked", "no public key configured": "lic_nokey",
  "key has no valid expiry date": "lic_noexp", "unsupported key version": "lic_bad" };
function renderLicenseMsg() {
  const m = $("license-msg");
  if (!ui.licenseMsg) { m.textContent = ""; return; }
  m.textContent = t(ui.licenseMsg);
  m.className = "small " + (ui.licenseMsg === "lic_ok" ? "ok" : "miss");
}
async function unlock() {
  const res = await verifyLicense($("license").value, PUBLIC_KEY_JWK);
  if (!PUBLIC_KEY_JWK) console.warn("Licensing is not configured in this build (no public key).");
  ui.license = res.valid ? res : null;
  ui.licenseMsg = res.valid ? "lic_ok" : (LIC_MSG[res.reason] || "lic_bad");
  if (ui.ds) render(); else renderLicenseMsg();
}

// ---------------------------------------------------------------------------------------------- downloads
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = el("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const stamp = () => (ui.full ? ui.full.as_of : "");

// ---------------------------------------------------------------------------------------------- init
function debounce(fn, ms) { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; }

function init() {
  applyStatic();
  $("lang").addEventListener("click", () => {
    ui.lang = ui.lang === "zh-TW" ? "en" : "zh-TW";
    t = makeT(ui.lang);
    applyStatic();
    if (ui.error) setError(ui.error.code, ui.error.vars);
    if (ui.ds) render(); else renderLicenseMsg();
  });
  for (const id of ["hubspot", "mailchimp", "other"]) $("tab-" + id).addEventListener("click", () => {
    for (const j of ["hubspot", "mailchimp", "other"]) {
      $("tab-" + j).setAttribute("aria-selected", String(j === id));
      show($("pane-" + j), j === id);
    }
  });
  const drop = $("drop");
  drop.addEventListener("click", () => $("file").click());
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("file").click(); } });
  $("file").addEventListener("change", (e) => { loadFiles(e.target.files); e.target.value = ""; });
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); loadFiles(e.dataTransfer.files); });
  const rerender = debounce(() => { if (ui.ds) render(); }, 250);
  for (const id of ["price", "contracted", "currency", "days", "report-for", "block-custom"]) $(id).addEventListener("input", rerender);
  $("block").addEventListener("change", () => { show($("block-custom"), $("block").value === "custom"); rerender(); });
  $("platform").addEventListener("change", () => prepareAndRender(false));
  $("encoding").addEventListener("change", async () => {
    if (!ui.raw.length) return;
    try { ui.texts = await decodeAll(); await prepareAndRender(false); } catch (err) { setError(...errorCodeOf(err)); }
  });
  $("unlock").addEventListener("click", unlock);
  $("license").addEventListener("keydown", (e) => { if (e.key === "Enter") unlock(); });
  $("dl-json").addEventListener("click", () => ui.full &&
    download(`contact-audit-${stamp()}.json`, JSON.stringify(applyTier(ui.full, ui.license), null, 1), "application/json"));
  $("dl-csv").addEventListener("click", () => {
    try { download(`contact-audit-fix-list-${stamp()}.csv`, fixCSV(applyTier(ui.full, ui.license)), "text/csv"); }
    catch (err) { setError(...errorCodeOf(err)); }
  });
  $("dl-actions").addEventListener("click", () => {
    try {
      const files = actionFiles(applyTier(ui.full, ui.license), ui.ds);
      files.forEach((f, i) => setTimeout(() => download(`${stamp()}-${f.name}`, f.csv, "text/csv"), i * 400));
    } catch (err) { setError(...errorCodeOf(err)); }
  });
  $("print").addEventListener("click", () => window.print());
  $("compare-btn").addEventListener("click", () => $("compare-file").click());
  $("compare-file").addEventListener("change", (e) => { loadCompare(e.target.files); e.target.value = ""; });
  $("compare-clear").addEventListener("click", () => { ui.compare = null; render(); });
}
init();

// Browser self-test hook: only present in builds made with build({ selfTest }) — never in a normal build.
if (typeof SELF_TEST !== "undefined" && SELF_TEST) {
  ui.texts = [{ name: "selftest.csv", text: SELF_TEST.csv }];
  $("price").value = "10";
  verifyLicense(SELF_TEST.license, PUBLIC_KEY_JWK).then(async (res) => {
    ui.license = res.valid ? res : null;
    await prepareAndRender(false);
    document.body.setAttribute("data-selftest", JSON.stringify({ licensed: res.valid, reason: res.reason || null,
      cryptoAvailable: !!(globalThis.crypto && crypto.subtle), rows: $("findings").children.length,
      score: $("k-score").textContent, csvEnabled: !$("dl-csv").disabled }));
  });
}
