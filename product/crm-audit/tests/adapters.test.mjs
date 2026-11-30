// Developer tests for v0.2 features: platform adapters, file intake, tier-aware savings, comparison, action files.
// (Independent/held-out evidence lives in tests/independent and tests/heldout; these tests are written by the
// developer and are NOT accuracy evidence.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare, audit, runAudit, applyTier, actionFiles, compareResults, computeSavings } from "../engine/audit.js";
import { fileToTexts, decodeBytes, sniff } from "../engine/files.js";
import { parseDate, inferDayFirst } from "../engine/dates.js";
import { detectPlatform, mapHeader } from "../engine/mapping.js";
import { parseCSV } from "../engine/csv.js";
import { zipStore } from "./e2e/zip.mjs";

const AS_OF = "2026-11-30";
const f = (r, id) => r.findings.find((x) => x.id === id);

test("HubSpot: localized zh-TW and ja headers are recognised (labels from hubspot_schema.json)", () => {
  const zh = "記錄 ID,電子郵件,行銷聯絡人狀態,已取消訂閱所有電子郵件,生命週期階段,聯絡人負責人\n1,a@example.com,Marketing contact,True,Lead,X\n2,b@example.com,Marketing contact,False,,\n";
  const r = runAudit(zh, { asOf: AS_OF });
  assert.equal(r.platform, "hubspot");
  assert.deepEqual(f(r, "A1").affected_ids, ["1"]);
  assert.deepEqual(f(r, "A5").affected_ids, ["2"]);
  const ja = "レコードID,Eメール,マーケティングコンタクトのステータス,すべてのEメールを配信解除済み\n7,c@example.com,Marketing contact,True\n";
  assert.deepEqual(f(runAudit(ja, { asOf: AS_OF }), "A1").affected_ids, ["7"]);
});

test("HubSpot: default properties are not reported as unused custom properties (All properties export)", () => {
  const head = ["Record ID", "Email", "Annual Revenue", "City", "Opted out of email: Newsletter", "Date entered \"Lead (Lifecycle Stage Pipeline)\"", "My Custom Field"];
  const rows = [head.map((h) => `"${h.replace(/"/g, '""')}"`).join(",")];
  for (let i = 1; i <= 200; i++) rows.push(`${i},u${i}@example.com,,,,,`);
  const r = runAudit(rows.join("\n"), { asOf: AS_OF });
  assert.deepEqual(f(r, "A6").affected_ids, ["My Custom Field"]);
});

test("HubSpot: quarantined / invalid address count as unreachable; pending non-marketing excluded from savings", () => {
  const csv = "Record ID,Email,Marketing contact status,Email Address Quarantined,Invalid email address,Marketing contact until next update\n" +
    "1,a@example.com,Marketing contact,True,False,No\n2,b@example.com,Marketing contact,False,True,No\n" +
    "3,c@example.com,Marketing contact,False,False,No\n4,d@example.com,Marketing contact,True,False,Yes\n";
  const r = runAudit(csv, { asOf: AS_OF, price: 10, blockSize: 1 });
  assert.deepEqual(f(r, "A1").affected_ids, ["1", "2", "4"]);
  assert.equal(r.removable_marketing_contacts, 2); // 4 is already pending
  assert.equal(r.savings.already_pending_non_marketing, 1);
  assert.equal(r.savings.billable_contacts, 3);
});

test("Mailchimp: zip with one CSV per status; unsubscribed are billed but unreachable; cleaned not billed", async () => {
  const sub = "Email Address,First Name,Last Name,MEMBER_RATING,OPTIN_TIME,LEID\na@example.com,A,One,2,2024-01-01 10:00:00,11\nb@example.com,B,Two,3,2024-02-01 10:00:00,12\ninfo@example.com,,,1,2024-03-01 10:00:00,13\n";
  const uns = "Email Address,First Name,Last Name,UNSUB_TIME,LEID\nc@example.com,C,Three,2025-01-01 10:00:00,21\nd@example.com,D,Four,2025-01-02 10:00:00,22\n";
  const cln = "Email Address,CLEAN_TIME,LEID\ne@example.com,2025-03-01 10:00:00,31\n";
  const zip = zipStore([{ name: "members_export_x/subscribed_members_export_x.csv", data: Buffer.from(sub) },
    { name: "members_export_x/unsubscribed_members_export_x.csv", data: Buffer.from(uns) },
    { name: "members_export_x/cleaned_members_export_x.csv", data: Buffer.from(cln) }], 8);
  assert.equal(sniff(zip), "zip");
  const texts = await fileToTexts("export.zip", new Uint8Array(zip), "windows-1252");
  assert.equal(texts.length, 3);
  const ds = prepare(texts, {});
  assert.equal(ds.platform, "mailchimp");
  const r = audit(ds, { asOf: AS_OF, price: 13, blockSize: 500 });
  assert.equal(r.totals.contacts, 6);
  assert.equal(r.totals.marketing_contacts, 5); // cleaned excluded
  assert.deepEqual(f(r, "A1").affected_ids, ["21", "22"]);
  assert.deepEqual(f(r, "A4").role_ids, ["13"]);
  assert.equal(f(r, "A5").not_applicable, true);
  const files = actionFiles(applyTier(r, true), ds);
  const a1 = files.find((x) => x.name.startsWith("A1"));
  assert.match(a1.csv, /^Email Address\r\nc@example.com\r\nd@example.com\r\n$/);
  // status override for a file whose name carries no status
  const ds2 = prepare([{ name: "export.csv", text: "Email Address,LEID\nz@example.com,99\n" }], { platform: "mailchimp", fileStatus: { "export.csv": "unsubscribed" } });
  assert.deepEqual(f(audit(ds2, { asOf: AS_OF }), "A1").affected_ids, ["99"]);
});

test("Generic CSV: Salesforce-style labels, no ID column → row numbers, opt-out and bounce", () => {
  const csv = "First Name;Last Name;Email;Account Name;Email Opt Out;Email Bounced Reason;Created Date;Last Activity\n" +
    "Ann;Lee;ann@example.com;Acme Inc.;true;;2020-01-01;2026-10-01\nAnn;Lee;ann@example.com;Acme;false;;2020-01-01;2026-10-01\n" +
    "Bo;Kim;bo@example.com;Beta;false;Mailbox full;2019-01-01;\n";
  const r = runAudit(csv, { asOf: AS_OF });
  assert.equal(r.platform, "generic");
  assert.equal(r.data_issues.delimiter_semicolon, 1);
  assert.equal(r.data_issues.no_id_column_row_numbers_used, 1);
  assert.deepEqual(f(r, "A1").affected_ids, ["row-1-2", "row-1-4"]);
  assert.deepEqual(f(r, "A3").groups, [["row-1-2", "row-1-3"]]);
});

test("detectPlatform", () => {
  assert.equal(detectPlatform(["Record ID", "Email", "Marketing contact status"]), "hubspot");
  assert.equal(detectPlatform(["Email Address", "MEMBER_RATING", "LEID"]), "mailchimp");
  assert.equal(detectPlatform(["Email", "Name"]), "generic");
  assert.deepEqual(Object.keys(mapHeader(["Record ID", "constructor", "__proto__"]).fieldIndex), ["id"]);
});

test("file intake: UTF-16 BOM, UTF-16 without BOM, Big5 fallback, Excel/PDF detection, damaged zip", async () => {
  const s = "Record ID,Email\n1,王@example.com\n";
  const le = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(s, "utf16le")]);
  assert.equal(decodeBytes(le).text, s);
  assert.equal(decodeBytes(Buffer.from(s, "utf16le")).encoding, "utf-16le");
  const big5 = new Uint8Array([0xa4, 0xa4, 0xa4, 0xe5]); // 中文 in Big5
  const d = decodeBytes(big5, "big5");
  assert.equal(d.text, "中文");
  assert.equal(d.note, "not_utf8_decoded_as_big5");
  await assert.rejects(fileToTexts("a.xls", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0]), "big5"), (e) => e.code === "E_EXCEL");
  await assert.rejects(fileToTexts("a.pdf", new Uint8Array(Buffer.from("%PDF-1.4")), "big5"), (e) => e.code === "E_NOT_CSV");
  const xlsx = zipStore([{ name: "xl/workbook.xml", data: Buffer.from("<w/>") }]);
  await assert.rejects(fileToTexts("a.xlsx", new Uint8Array(xlsx)), (e) => e.code === "E_EXCEL");
  await assert.rejects(fileToTexts("a.zip", new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3])), (e) => e.code === "E_ZIP_DAMAGED");
  await assert.rejects(fileToTexts("a.zip", new Uint8Array(zipStore([{ name: "readme.md", data: Buffer.from("x") }]))), (e) => e.code === "E_ZIP_NO_CSV");
});

test("engine error codes for the UI", () => {
  assert.throws(() => runAudit("\n\n"), (e) => e.code === "E_EMPTY");
  assert.throws(() => runAudit("Email,名字\na@example.com,x\n", { platform: "hubspot" }), (e) => e.code === "E_NO_ID_LANG");
  assert.throws(() => runAudit("Email,Name\na@example.com,x\n", { platform: "hubspot" }), (e) => e.code === "E_NO_ID");
  assert.throws(() => runAudit("Rec�rd,Email\n1,a\n"), (e) => e.code === "E_ENCODING");
});

test("tier-aware savings: whole blocks only, contracted tier, headroom", () => {
  assert.equal(computeSavings({ billable: 2400, removable: 300, price: 50, blockSize: 1000 }).blocks_saved, 0);
  assert.equal(computeSavings({ billable: 2400, removable: 450, price: 50, blockSize: 1000 }).estimated_monthly_saving, 50);
  const s = computeSavings({ billable: 12000, removable: 2500, price: 250, blockSize: 5000, contracted: 20000 });
  assert.equal(s.tier_now, 20000); assert.equal(s.tier_after, 10000); assert.equal(s.estimated_monthly_saving, 500);
  assert.equal(s.headroom_before_next_tier, 8000);
  assert.equal(computeSavings({ billable: 10, removable: 10, price: 5, blockSize: 1000 }).tier_after, 1000); // never below one block
  for (const bad of [-1, NaN, Infinity, "x", null, ""]) assert.equal(computeSavings({ billable: 10, removable: 1, price: bad }), null);
});

test("dates: formats, per-column D/M inference, unreadable dates are skipped not guessed", () => {
  const iso = (d) => d && d.toISOString();
  assert.equal(iso(parseDate("2024/1/15")), "2024-01-15T00:00:00.000Z");
  assert.equal(iso(parseDate("2024年1月15日 下午 3:05")), "2024-01-15T15:05:00.000Z");
  assert.equal(iso(parseDate("15/01/2024")), "2024-01-15T00:00:00.000Z");
  assert.equal(iso(parseDate("01/15/2024 3:05 PM")), "2024-01-15T15:05:00.000Z");
  assert.equal(parseDate("03/04/2024"), null);
  assert.equal(iso(parseDate("03/04/2024", true)), "2024-04-03T00:00:00.000Z");
  assert.equal(iso(parseDate("Jan 15, 2024")), "2024-01-15T00:00:00.000Z");
  assert.equal(iso(parseDate("2024-01-15T10:00:00.123+08:00")), "2024-01-15T02:00:00.123Z");
  assert.equal(inferDayFirst(["03/04/2024", "25/04/2024"]), true);
  assert.equal(inferDayFirst(["03/04/2024", "04/25/2024"]), false);
  const csv = "Record ID,Marketing contact status,Last marketing email open date,Create date\n" +
    "1,Marketing contact,03/04/2020,\n2,Marketing contact,someday,2010-01-01\n3,Marketing contact,,\n";
  const r = runAudit(csv, { asOf: AS_OF });
  assert.deepEqual(f(r, "A2").affected_ids, []); // 03/04/2020 is ambiguous with no evidence → skipped
  assert.equal(f(r, "A2").skipped_unreadable_dates, 2);
  assert.equal(f(r, "A2").skipped_no_dates, 1);
});

test("compareResults: resolved and new issues between two exports", () => {
  const before = runAudit("Record ID,Email,Marketing contact status,Unsubscribed from all email\n1,a@example.com,Marketing contact,True\n2,b@example.com,Marketing contact,True\n3,c@example.com,Marketing contact,False\n", { asOf: AS_OF });
  const after = runAudit("Record ID,Email,Marketing contact status,Unsubscribed from all email\n1,a@example.com,Non-marketing contact,True\n2,b@example.com,Marketing contact,True\n3,c@example.com,Marketing contact,True\n", { asOf: AS_OF });
  const c = compareResults(before, after);
  const a1 = c.checks.find((x) => x.id === "A1");
  assert.deepEqual([a1.before, a1.after, a1.resolved, a1.new], [2, 2, 1, 1]);
  assert.equal(c.marketing_contacts.delta, -1);
});

test("free tier shows whole example duplicate groups and never more than 10 IDs", () => {
  const rows = ["Record ID,Email"];
  for (let i = 1; i <= 40; i++) rows.push(`${i},dup${Math.ceil(i / 4)}@example.com`);
  const free = applyTier(runAudit(rows.join("\n"), { asOf: AS_OF }), false);
  const a3 = f(free, "A3");
  assert.equal(a3.groups.length, 2);
  assert.ok(a3.groups.every((g) => g.length === 4));
  assert.ok(a3.affected_ids.length <= 10);
  assert.throws(() => actionFiles(free, null), /paid plan/);
});

test("streaming parser: same records as the buffered parser, rows counted", () => {
  const text = 'a,b\r\n1,"x\ny"\r\n\r\n2,"q""t"\n3,\n"4"z,5\n';
  const buffered = parseCSV(text);
  const streamed = [];
  const res = parseCSV(text, { onRow: (c) => streamed.push(c) });
  assert.deepEqual(streamed, buffered.records);
  assert.equal(res.rowCount, 4);
  assert.deepEqual(buffered.records[3], ["4z", "5"]);
});
