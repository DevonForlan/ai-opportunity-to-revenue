// UI glue. Bundled with the engine into one inline script by build.mjs (no imports at runtime).
/* global runAudit, applyTier, fixCSV, verifyLicense, ENGINE_VERSION, FREE_SAMPLE_IDS, PUBLIC_KEY_JWK */
const $ = (id) => document.getElementById(id);
const state = { csv: null, full: null, licensed: false };
const SEV = { high: "High", medium: "Medium", low: "Low" };

function show(el, on) { el.classList.toggle("hidden", !on); }
function setError(msg) { $("error").textContent = msg || ""; show($("error"), !!msg); }
function text(el, value) { el.textContent = value; return el; }

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function render() {
  if (!state.csv) return;
  try {
    state.full = runAudit(state.csv, { pricePer1000: $("price").value === "" ? null : Number($("price").value),
      inactiveDays: Math.max(30, Number($("days").value) || 365) });
  } catch (err) { setError(err.message); show($("results"), false); return; }
  setError("");
  const r = applyTier(state.full, state.licensed);
  text($("k-score"), `${r.health_score}/100`);
  text($("k-removable"), r.removable_marketing_contacts.toLocaleString());
  text($("k-contacts"), r.totals.contacts.toLocaleString());
  text($("k-saving"), r.savings ? r.savings.estimated_monthly_saving.toLocaleString() : "–");
  text($("k-saving-label"), r.savings ? "estimated monthly saving (your currency)" : "enter your price to estimate savings");
  text($("saving-note"), r.savings ? r.savings.note : "");
  const ne = r.findings.filter((f) => f.not_evaluated);
  show($("not-evaluated"), ne.length > 0);
  $("not-evaluated").textContent = ne.length ? "Not evaluated (columns missing from your export): " +
    ne.map((f) => `${f.id} ${f.title} — needs ${f.needs_columns.join(", ")}`).join("; ") : "";
  const tbody = $("rows");
  tbody.replaceChildren();
  for (const f of r.findings.filter((x) => !x.not_evaluated)) {
    const tr = document.createElement("tr");
    const sev = text(document.createElement("td"), SEV[f.severity]); sev.className = `sev-${f.severity}`;
    const check = document.createElement("td");
    check.append(text(document.createElement("b"), f.id + " "), f.title);
    if (f.affected_ids.length) {
      const ids = text(document.createElement("div"), (f.id === "A6" ? "Properties: " : "Record IDs: ") +
        f.affected_ids.join(", ") + (f.truncated ? ` … (${f.count - f.affected_ids.length} more in the full list)` : ""));
      ids.className = "ids"; check.append(ids);
    }
    tr.append(sev, check, text(document.createElement("td"), f.count.toLocaleString()),
      text(document.createElement("td"), (f.share * 100).toFixed(1) + "%"), text(document.createElement("td"), f.action));
    tbody.append(tr);
  }
  const issues = Object.entries(r.data_issues);
  text($("issues"), issues.length ? "Notes on your file: " + issues.map(([k, v]) => `${k.replace(/_/g, " ")} (${v})`).join(", ") : "");
  text($("tier-msg"), state.licensed ? "Licensed: full record lists and the fix file are unlocked."
    : `Free version: up to ${FREE_SAMPLE_IDS} example IDs per check. A license unlocks every ID and a fix file ` +
      "you can use to filter records in HubSpot." + (PUBLIC_KEY_JWK ? "" : " (Licensing is not configured in this build.)"));
  $("dl-csv").disabled = !state.licensed;
  show($("results"), true);
}

function readFile(file) {
  if (!file) return;
  if (file.size > 200 * 1024 * 1024) { setError("That file is larger than 200 MB."); return; }
  const reader = new FileReader();
  reader.onload = () => { state.csv = String(reader.result); render(); };
  reader.onerror = () => setError("The file could not be read.");
  reader.readAsText(file, "utf-8");
}

function init() {
  text($("ver"), ENGINE_VERSION);
  const drop = $("drop");
  drop.addEventListener("click", () => $("file").click());
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("file").click(); } });
  $("file").addEventListener("change", (e) => readFile(e.target.files[0]));
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); readFile(e.dataTransfer.files[0]); });
  $("price").addEventListener("input", render);
  $("days").addEventListener("change", render);
  $("unlock").addEventListener("click", async () => {
    const res = await verifyLicense($("license").value, PUBLIC_KEY_JWK);
    state.licensed = res.valid;
    if (!res.valid) setError(`License not accepted: ${res.reason}.`); else setError("");
    render();
  });
  $("dl-json").addEventListener("click", () => state.full &&
    download("contact-audit.json", JSON.stringify(applyTier(state.full, state.licensed), null, 1), "application/json"));
  $("dl-csv").addEventListener("click", () => {
    try { download("contact-audit-fix-list.csv", fixCSV(applyTier(state.full, state.licensed)), "text/csv"); }
    catch (err) { setError(err.message); }
  });
}
init();

// Browser self-test hook: only present in builds made with build({ selfTest }) — never in a normal build.
if (typeof SELF_TEST !== "undefined" && SELF_TEST) {
  state.csv = SELF_TEST.csv;
  $("price").value = "10";
  verifyLicense(SELF_TEST.license, PUBLIC_KEY_JWK).then((res) => {
    state.licensed = res.valid;
    render();
    document.body.setAttribute("data-selftest", JSON.stringify({ licensed: res.valid, reason: res.reason || null,
      cryptoAvailable: !!(globalThis.crypto && crypto.subtle), rows: $("rows").children.length,
      score: $("k-score").textContent, csvEnabled: !$("dl-csv").disabled }));
  });
}
