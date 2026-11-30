// Held-out: realistic HubSpot exports (English view export, All-properties export, zh-TW / ja headers, value variants).
import { test } from "node:test";
import { runAudit } from "../../engine/audit.js";
import { assert, AS_OF, RECENT, OLD, F, sorted, checkIds, issue, toText, buildHubspotMain, buildHsBulk, hsId } from "./helpers.mjs";
import { readFileSync } from "node:fs";

const schema = JSON.parse(readFileSync(new URL("../../../../research/phase4_launch/hubspot_schema.json", import.meta.url), "utf8"));
const DEFAULT_LABELS = schema.default_contact_property_labels_en;
const main = buildHubspotMain();
const E = main.expect;
const res = await runAudit(main.text, { asOf: AS_OF, price: 50, blockSize: 1000 });

test("MUST: HubSpot English view export is detected and totals are correct", () => {
  assert.equal(res.platform, "hubspot");
  assert.equal(res.totals.contacts, E.contacts);
  assert.equal(res.totals.marketing_contacts, E.marketing);
});

test("SHOULD: custom_properties counts only the 4 non-default columns", () => {
  assert.equal(res.totals.custom_properties, E.custom);
});

test("MUST: all six checks evaluated when every used column is present", () => {
  const ev = checkIds(res.evaluated).sort();
  for (const id of ["A1", "A2", "A3", "A4", "A5", "A6"]) assert.ok(ev.includes(id), `${id} not evaluated: ${JSON.stringify(res.evaluated)}`);
  assert.equal(checkIds(res.not_evaluated).length, 0, `not_evaluated: ${JSON.stringify(res.not_evaluated)}`);
});

test("MUST: A1 = marketing contacts unsubscribed / hard-bounced / quarantined / invalid (exact IDs)", () => {
  const a1 = F(res, "A1");
  assert.ok(a1, "A1 finding missing");
  assert.equal(a1.count, E.A1.length);
  assert.deepEqual(sorted(a1.affected_ids), [...E.A1].sort());
});

test("MUST: A1 excludes non-marketing contacts even when unsubscribed or bounced", () => {
  const got = new Set(sorted(F(res, "A1").affected_ids));
  for (const id of E.nonMarketingFlagged) assert.ok(!got.has(id), `non-marketing ${id} counted in A1`);
});

test("MUST: A1 counts a contact that is both unsubscribed and bounced once", () => {
  const ids = F(res, "A1").affected_ids.map(String);
  assert.equal(ids.filter((x) => x === hsId(21)).length, 1);
});

test("MUST: quarantined and invalid-address flags count as unreachable (A1)", () => {
  const ids = new Set(F(res, "A1").affected_ids.map(String));
  for (const i of [18, 19, 20]) assert.ok(ids.has(hsId(i)), `${hsId(i)} missing from A1`);
});

test("MUST: removable_marketing_contacts equals A1 when nothing is pending", () => {
  assert.equal(res.removable_marketing_contacts, E.A1.length);
});

test("MUST: A2 inactive (365 days default) uses latest engagement, falls back to create date only if never engaged", () => {
  const a2 = F(res, "A2");
  assert.equal(a2.count, E.A2.length);
  assert.deepEqual(sorted(a2.affected_ids), [...E.A2].sort());
  const ids = new Set(a2.affected_ids.map(String));
  for (const id of E.A2notInactive) assert.ok(!ids.has(id), `${id} wrongly inactive`);
});

test("SHOULD: inactiveDays=730 narrows A2 to the never-engaged contacts created in 2022", async () => {
  // asOf 2026-11-30 minus 730d = 2024-11-30. Planted 40..49: latest = 2025-01-10 (activity) -> active.
  // 50..54: never engaged, created 2022-02-02 -> inactive. Expected exactly 50..54.
  const r = await runAudit(main.text, { asOf: AS_OF, inactiveDays: 730 });
  assert.deepEqual(sorted(F(r, "A2").affected_ids), [50, 51, 52, 53, 54].map(hsId).sort());
});

test("MUST: A4 flags invalid formats and role inboxes (info@, sales@) only", () => {
  const a4 = F(res, "A4");
  assert.equal(a4.count, E.A4.length);
  assert.deepEqual(sorted(a4.affected_ids), [...E.A4].sort());
});

test("MUST: A5 = contacts missing lifecycle stage or owner (each contact once)", () => {
  const a5 = F(res, "A5");
  assert.equal(a5.count, E.A5.length);
  assert.deepEqual(sorted(a5.affected_ids), [...E.A5].sort());
});

test("MUST: A6 flags only custom properties filled on <1% (not default HubSpot columns)", () => {
  const a6 = F(res, "A6");
  assert.equal(a6.count, E.A6count);
  const names = (a6.affected_ids ?? []).map(String);
  for (const d of ["Membership Notes", "Lead Status", "Marketing contact until next update", "Invalid email address"]) {
    assert.ok(!names.includes(d), `default property ${d} flagged by A6`);
  }
});

test("SHOULD: A6 affected list names the two sparse custom properties", () => {
  const names = (F(res, "A6").affected_ids ?? []).map(String).sort();
  assert.deepEqual(names, ["Legacy Score", "Old Campaign Code"]);
});

test("MUST: savings at block 1,000 / price 50 with 192 billed and 22 removable -> same tier, saving 0", () => {
  const s = res.savings;
  assert.ok(s, "savings missing");
  assert.equal(s.tier_now, 1000);
  assert.equal(s.tier_after, 1000);
  assert.equal(s.blocks_saved, 0);
  assert.equal(s.estimated_monthly_saving, 0);
  assert.ok(Math.abs(s.linear_estimate - 1.1) < 1e-9, `linear_estimate ${s.linear_estimate}`);
});

test("MUST: health_score is a number in [0,100] and below 100 for a file with issues", () => {
  assert.equal(typeof res.health_score, "number");
  assert.ok(res.health_score >= 0 && res.health_score <= 100);
  assert.ok(res.health_score < 100);
});

test("MUST: UTF-8 BOM and CRLF line endings give identical counts", async () => {
  const r = await runAudit("﻿" + main.text.replace(/\n/g, "\r\n"), { asOf: AS_OF });
  assert.equal(r.platform, "hubspot");
  assert.equal(r.totals.contacts, E.contacts);
  for (const id of ["A1", "A2", "A4", "A5"]) assert.equal(F(r, id).count, F(res, id).count, id);
});

// ---------- clean dataset ----------
test("MUST: a clean HubSpot export has zero findings; SHOULD score 100", async () => {
  const H = ["Record ID", "First Name", "Last Name", "Email", "Company Name", "Contact owner", "Lifecycle Stage",
    "Marketing contact status", "Unsubscribed from all email", "Email hard bounce reason", "Last marketing email open date",
    "Last Activity Date", "Create Date", "Customer Tier"];
  const rows = [];
  for (let i = 0; i < 50; i++) rows.push({ "Record ID": String(800 + i), "First Name": `Clean${i}`, "Last Name": `Person${i}`,
    Email: `clean${i}@example.com`, "Company Name": `Clean Example ${i}`, "Contact owner": "Owner Three", "Lifecycle Stage": "Customer",
    "Marketing contact status": "Marketing contact", "Unsubscribed from all email": "False", "Email hard bounce reason": "",
    "Last marketing email open date": RECENT, "Last Activity Date": "2026-11-01 10:00", "Create Date": "2024-01-15 10:23", "Customer Tier": "Gold" });
  const r = await runAudit(toText(H, rows), { asOf: AS_OF });
  for (const id of ["A1", "A2", "A3", "A4", "A5", "A6"]) assert.equal(F(r, id)?.count ?? 0, 0, `${id} false positive`);
  assert.equal(r.health_score, 100);
});

// ---------- "All properties on records" export ----------
function allPropsExport(extraCols) {
  const custom = ["Partner Tier", "Webinar Attended"];
  const others = [...DEFAULT_LABELS.filter((l) => l !== "Record ID"), ...custom, ...extraCols].sort((a, b) => a.localeCompare(b));
  const H = ["Record ID", ...others];
  const rows = [];
  for (let i = 0; i < 120; i++) {
    rows.push({
      "Record ID": String(900000 + i), Email: `ap${i}@example.com`, "First Name": `Prop${i}`, "Last Name": `Sample${i}`,
      "Company Name": `Props Example ${i}`, "Contact owner": "Owner Four", "Lifecycle Stage": "Lead",
      "Marketing contact status": "Marketing contact", "Unsubscribed from all email": i < 9 ? "True" : "False",
      "Last marketing email open date": RECENT, "Create Date": "2023-03-03 10:00", "Webinar Attended": i % 5 < 3 ? "Yes" : "",
      "Country/Region": i % 2 ? "Taiwan" : "", "Job Title": i % 3 ? "Analyst" : "", "Original Traffic Source": "Direct traffic",
    });
  }
  return { text: toText(H, rows), H };
}

test("MUST: 'All properties' export (272 default columns) — A6 flags only the sparse custom column", async () => {
  const { text, H } = allPropsExport([]);
  assert.ok(H.length >= 270);
  const r = await runAudit(text, { asOf: AS_OF });
  assert.equal(r.platform, "hubspot");
  assert.equal(r.totals.contacts, 120);
  assert.equal(F(r, "A1").count, 9);
  assert.equal(F(r, "A6").count, 1, `A6 affected: ${JSON.stringify(F(r, "A6").affected_ids)}`);
});

test("SHOULD: 'All properties' export — custom_properties == 2 and no default label in A6", async () => {
  const r = await runAudit(allPropsExport([]).text, { asOf: AS_OF });
  assert.equal(r.totals.custom_properties, 2);
  const names = (F(r, "A6").affected_ids ?? []).map(String);
  for (const n of names) assert.ok(!DEFAULT_LABELS.includes(n), `default label flagged: ${n}`);
});

test("SHOULD: templated default columns (Opted out of email: X, Associated Company) are not custom", async () => {
  const r = await runAudit(allPropsExport(["Opted out of email: Product Updates", "Associated Company"]).text, { asOf: AS_OF });
  assert.equal(F(r, "A6").count, 1, `A6 affected: ${JSON.stringify(F(r, "A6").affected_ids)}`);
});

// ---------- localized headers ----------
const LOCALES = {
  "zh-TW": ["記錄 ID", "名字", "姓氏", "電子郵件", "公司名稱", "聯絡人負責人", "生命週期階段", "行銷聯絡人狀態",
    "已取消訂閱所有電子郵件", "電子郵件硬退信原因", "最後一次行銷電子郵件開啟日期", "最後活動日期", "建立日期"],
  ja: ["レコードID", "名", "姓", "Eメール", "会社名", "コンタクト担当者", "ライフサイクルステージ", "マーケティングコンタクトのステータス",
    "すべてのEメールを配信解除済み", "Eメールハードバウンスの理由", "マーケティングEメール前回開封日", "前回のアクティビティー日", "作成日"],
};
function localized(H) {
  const [ID, FN, LN, EM, CO, OW, LC, MS, US, HB, OP, LA, CD] = H;
  const rows = [];
  for (let i = 0; i < 30; i++) {
    rows.push({ [ID]: String(4200 + i), [FN]: `名${i}`, [LN]: `姓${i}`, [EM]: `loc${i}@example.com`, [CO]: `範例公司${i}`,
      [OW]: "Owner Five", [LC]: "Lead", [MS]: "Marketing contact", [US]: i < 4 ? "True" : "False",
      [HB]: i === 4 || i === 5 ? "Unknown user" : "", [OP]: i >= 10 && i <= 12 ? "2024-01-01 10:00" : RECENT,
      [LA]: "", [CD]: "2020-01-01 10:00" });
    if (i === 20 || i === 21) rows[i][OW] = "";
  }
  return toText(H, rows);
}
for (const [loc, H] of Object.entries(LOCALES)) {
  test(`MUST: ${loc} localized HubSpot headers are recognised (A1=6, A2=3, A5=2)`, async () => {
    const r = await runAudit(localized(H), { asOf: AS_OF });
    assert.equal(r.platform, "hubspot");
    assert.equal(r.totals.contacts, 30);
    assert.equal(r.totals.marketing_contacts, 30);
    assert.equal(F(r, "A1").count, 6);
    assert.equal(F(r, "A2").count, 3);
    assert.equal(F(r, "A5").count, 2);
  });
  test(`SHOULD: ${loc} localized default headers are not counted as custom properties`, async () => {
    const r = await runAudit(localized(H), { asOf: AS_OF });
    assert.equal(r.totals.custom_properties, 0);
  });
}

// ---------- value variants ----------
test("SHOULD: value variants — true/TRUE/Yes unsubscribed count; '--' bounce reason does not; API true/false status", async () => {
  const H = ["Record ID", "Email", "Marketing contact status", "Unsubscribed from all email", "Email hard bounce reason", "Last marketing email open date", "Create Date"];
  const rows = [
    { u: "true" }, { u: "TRUE" }, { u: "Yes" }, { u: "False", b: "--" }, { u: "", b: "" }, { u: "false", b: "UNKNOWN_USER" },
    { u: "True", s: "false" }, { u: "True", s: "true" },
  ].map((o, i) => ({ "Record ID": String(700 + i), Email: `vv${i}@example.com`, "Marketing contact status": o.s ?? "Marketing contact",
    "Unsubscribed from all email": o.u, "Email hard bounce reason": o.b ?? "", "Last marketing email open date": RECENT, "Create Date": "2023-01-01 10:00" }));
  const r = await runAudit(toText(H, rows), { asOf: AS_OF });
  assert.deepEqual(sorted(F(r, "A1").affected_ids), ["700", "701", "702", "705", "707"]);
  assert.equal(r.totals.marketing_contacts, 7);
});

// ---------- pending ("Marketing contact until next update" = Yes) ----------
test("MUST: contacts already pending non-marketing are excluded from removable / savings", async () => {
  const text = buildHsBulk({ marketing: 1100, unsub: 95, pendingUnsub: 10 });
  const r = await runAudit(text, { asOf: AS_OF, price: 50, blockSize: 1000 });
  assert.equal(r.removable_marketing_contacts, 95);
  assert.ok(r.savings, "savings missing");
  assert.equal(r.savings.already_pending_non_marketing, 10);
});

test("SHOULD: pending contacts are subtracted from post-cleanup tier (1100-10-95=995 -> tier 1000, 1 block saved)", async () => {
  const text = buildHsBulk({ marketing: 1100, unsub: 95, pendingUnsub: 10 });
  const r = await runAudit(text, { asOf: AS_OF, price: 50, blockSize: 1000 });
  assert.equal(r.savings.tier_now, 2000);
  assert.equal(r.savings.tier_after, 1000);
  assert.equal(r.savings.blocks_saved, 1);
  assert.equal(r.savings.estimated_monthly_saving, 50);
  assert.ok((issue(r, "already_set_to_non_marketing") ?? 0) >= 10);
});

// ---------- ID column problems ----------
test("SHOULD: repeated Record IDs are skipped and reported", async () => {
  const H = ["Record ID", "Email", "Marketing contact status"];
  const rows = [{ "Record ID": "5", Email: "r1@example.com" }, { "Record ID": "5", Email: "r2@example.com" }, { "Record ID": "5", Email: "r3@example.com" }, { "Record ID": "6", Email: "r4@example.com" }]
    .map((r) => ({ ...r, "Marketing contact status": "Marketing contact" }));
  const r = await runAudit(toText(H, rows), { asOf: AS_OF });
  assert.equal(r.totals.contacts, 2);
  assert.equal(issue(r, "duplicate_record_id_skipped"), 2);
});

test("SHOULD: rows without Record ID are skipped; 0 contacts -> health_score null", async () => {
  const H = ["Record ID", "Email", "Marketing contact status"];
  const text = toText(H, [{ Email: "x1@example.com", "Marketing contact status": "Marketing contact" }, { Email: "x2@example.com", "Marketing contact status": "Marketing contact" }]);
  let r;
  try { r = await runAudit(text, { asOf: AS_OF }); } catch (e) {
    assert.ok(e instanceof Error && typeof e.code === "string", "only a coded Error is acceptable");
    return;
  }
  assert.equal(r.totals.contacts, 0);
  assert.equal(r.health_score, null);
  assert.equal(issue(r, "contact_without_id_skipped"), 2);
});

test("SHOULD: forced HubSpot platform without a Record ID column throws E_NO_ID / E_NO_ID_LANG", async () => {
  const text = toText(["Email", "Marketing contact status"], [{ Email: "n@example.com", "Marketing contact status": "Marketing contact" }]);
  await assert.rejects(async () => runAudit(text, { asOf: AS_OF, platform: "hubspot" }), (e) => e instanceof Error && /^E_NO_ID/.test(e.code ?? ""));
});
