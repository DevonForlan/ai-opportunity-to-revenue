// Held-out: Mailchimp audience export (zip of per-status CSVs), fileStatus override, file decoding.
import { test } from "node:test";
import { runAudit } from "../../engine/audit.js";
import { fileToTexts } from "../../engine/files.js";
import { assert, AS_OF, F, sorted, checkIds, issue, toText, makeZip, textsFrom } from "./helpers.mjs";

const BASE = ["EMAIL", "FNAME", "LNAME", "MEMBER_RATING", "OPTIN_TIME", "OPTIN_IP", "CONFIRM_TIME", "CONFIRM_IP", "LATITUDE",
  "LONGITUDE", "GMTOFF", "DSTOFF", "TIMEZONE", "CC", "REGION", "LAST_CHANGED", "LEID", "EUID", "NOTES", "TAGS"];
const UNSUB = [...BASE, "UNSUB_TIME", "UNSUB_CAMPAIGN_TITLE", "UNSUB_CAMPAIGN_ID", "UNSUB_REASON"];
const CLEAN = [...BASE, "CLEAN_TIME", "CLEAN_CAMPAIGN_TITLE", "CLEAN_CAMPAIGN_ID"];

function mcRows(n, leidBase, prefix, extra = {}) {
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ EMAIL: `${prefix}${i}@example.com`, FNAME: `Mc${prefix}${i}`, LNAME: "Sample",
    MEMBER_RATING: String((i % 5) + 1), OPTIN_TIME: "2024-03-04 10:11:12", OPTIN_IP: "", CONFIRM_TIME: "2024-03-04 10:12:00",
    CONFIRM_IP: "", LATITUDE: "", LONGITUDE: "", GMTOFF: "", DSTOFF: "", TIMEZONE: "", CC: "TW", REGION: "",
    LAST_CHANGED: "2026-01-02 03:04:05", LEID: String(leidBase + i), EUID: `e${leidBase + i}`, NOTES: "", TAGS: "", ...extra });
  return rows;
}
const SUB_N = 480, UNS_N = 30, CLN_N = 50;
const subCsv = toText(BASE, mcRows(SUB_N, 100000, "s"));
const unsCsv = toText(UNSUB, mcRows(UNS_N, 200000, "u", { UNSUB_TIME: "2025-05-05 05:05:05", UNSUB_REASON: "N/A (Unsubscribed by admin)" }));
const clnCsv = toText(CLEAN, mcRows(CLN_N, 300000, "c", { CLEAN_TIME: "2025-06-06 06:06:06" }));
const UNS_IDS = Array.from({ length: UNS_N }, (_, i) => String(200000 + i)).sort();

const zip = makeZip([
  { name: "subscribed_members_export_0a1b2c3d.csv", data: subCsv },
  { name: "unsubscribed_members_export_0a1b2c3d.csv", data: unsCsv },
  { name: "cleaned_members_export_0a1b2c3d.csv", data: clnCsv },
]);

test("MUST: fileToTexts extracts all three CSVs from a Mailchimp .zip", async () => {
  const texts = textsFrom(await fileToTexts("members_export_0a1b2c3d.zip", zip));
  assert.ok(Array.isArray(texts), "fileToTexts must yield an array of {name,text}");
  assert.equal(texts.length, 3);
  const byName = Object.fromEntries(texts.map((t) => [t.name.split("/").pop(), t.text]));
  assert.equal(byName["unsubscribed_members_export_0a1b2c3d.csv"].replace(/^﻿/, ""), unsCsv);
});

test("MUST: Mailchimp zip — unsubscribed are billable-but-unreachable (A1), cleaned are not billable", async () => {
  const texts = textsFrom(await fileToTexts("members_export_0a1b2c3d.zip", zip));
  const r = await runAudit(texts, { asOf: AS_OF });
  assert.equal(r.platform, "mailchimp");
  assert.equal(r.totals.marketing_contacts, SUB_N + UNS_N);
  assert.equal(F(r, "A1").count, UNS_N);
  assert.deepEqual(sorted(F(r, "A1").affected_ids), UNS_IDS);
  assert.equal(r.removable_marketing_contacts, UNS_N);
});

test("SHOULD: Mailchimp totals.contacts counts every row in every file (incl. cleaned)", async () => {
  const r = await runAudit(textsFrom(await fileToTexts("members_export_0a1b2c3d.zip", zip)), { asOf: AS_OF });
  assert.equal(r.totals.contacts, SUB_N + UNS_N + CLN_N);
});

test("MUST: Mailchimp savings — 510 billed, block 500, remove 30 -> 1,000 -> 500, saving = 1 block", async () => {
  const r = await runAudit(textsFrom(await fileToTexts("members_export_0a1b2c3d.zip", zip)), { asOf: AS_OF, price: 10, blockSize: 500 });
  assert.equal(r.savings.tier_now, 1000);
  assert.equal(r.savings.tier_after, 500);
  assert.equal(r.savings.blocks_saved, 1);
  assert.equal(r.savings.estimated_monthly_saving, 10);
});

test("SHOULD: Mailchimp has no owner/lifecycle -> A5 not evaluated", async () => {
  const r = await runAudit(textsFrom(await fileToTexts("members_export_0a1b2c3d.zip", zip)), { asOf: AS_OF });
  assert.ok(!checkIds(r.evaluated).includes("A5"));
});

// ---------- neutral file names + fileStatus ----------
const neutral = [
  { name: "part-a.csv", text: subCsv }, { name: "part-b.csv", text: unsCsv }, { name: "part-c.csv", text: clnCsv },
];

// POST-ACCEPTANCE TEST-BUG FIX (after the recorded first run, RESULTS.md #7): the original "neutral" files still
// carried UNSUB_TIME / CLEAN_TIME columns, which legitimately reveal their status. This test now uses files with no
// status signal at all, as the tester's post-run notes describe. Expected values are unchanged.
const noSignal = [
  { name: "part-a.csv", text: subCsv }, { name: "part-b.csv", text: toText(BASE, mcRows(UNS_N, 200000, "u")) },
  { name: "part-c.csv", text: toText(BASE, mcRows(CLN_N, 300000, "c")) },
];
test("MUST: unknown file status is counted as billed and reported", async () => {
  const r = await runAudit(noSignal, { asOf: AS_OF, platform: "mailchimp" });
  assert.equal(r.totals.marketing_contacts, SUB_N + UNS_N + CLN_N);
  assert.equal(issue(r, "mailchimp_status_unknown"), SUB_N + UNS_N + CLN_N);
});

test("MUST: fileStatus assigns statuses to neutrally named files", async () => {
  const r = await runAudit(neutral, { asOf: AS_OF, platform: "mailchimp",
    fileStatus: { "part-a.csv": "subscribed", "part-b.csv": "unsubscribed", "part-c.csv": "cleaned" } });
  assert.equal(r.totals.marketing_contacts, SUB_N + UNS_N);
  assert.deepEqual(sorted(F(r, "A1").affected_ids), UNS_IDS);
  assert.ok(!issue(r, "mailchimp_status_unknown"));
});

test("MUST: fileStatus overrides the status guessed from a file name", async () => {
  const files = [{ name: "unsubscribed_members_export_x.csv", text: unsCsv }, { name: "subscribed_members_export_x.csv", text: subCsv }];
  const r = await runAudit(files, { asOf: AS_OF, platform: "mailchimp", fileStatus: { "unsubscribed_members_export_x.csv": "subscribed" } });
  assert.equal(F(r, "A1").count, 0);
  assert.equal(r.totals.marketing_contacts, SUB_N + UNS_N);
});

test("SHOULD: non-subscribed file counts as billed but archived file does not", async () => {
  const files = [{ name: "a.csv", text: toText(BASE, mcRows(5, 500000, "n")) }, { name: "b.csv", text: toText(BASE, mcRows(7, 600000, "r")) }];
  const r = await runAudit(files, { asOf: AS_OF, platform: "mailchimp", fileStatus: { "a.csv": "nonsubscribed", "b.csv": "archived" } });
  assert.equal(r.totals.marketing_contacts, 5);
});

test("SHOULD: 'Email Address / First Name / Last Name' header variant auto-detects as Mailchimp", async () => {
  const H = ["Email Address", "First Name", "Last Name", "MEMBER_RATING", "OPTIN_TIME", "LEID", "EUID", "TAGS"];
  const rows = Array.from({ length: 6 }, (_, i) => ({ "Email Address": `ea${i}@example.com`, "First Name": `F${i}`, "Last Name": "L",
    MEMBER_RATING: "3", OPTIN_TIME: "2024-01-01 00:00:00", LEID: String(900 + i), EUID: `x${i}`, TAGS: "" }));
  const r = await runAudit([{ name: "unsubscribed_members_export_9.csv", text: toText(H, rows) }], { asOf: AS_OF });
  assert.equal(r.platform, "mailchimp");
  assert.equal(F(r, "A1").count, 6);
});

// ---------- file decoding ----------
test("MUST: UTF-16LE (BOM) CSV is decoded", async () => {
  const text = "Record ID,Email,First Name,Marketing contact status\n1,u16@example.com,測試,Marketing contact\n";
  const bytes = new Uint8Array(Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(text, "utf16le")]));
  const texts = textsFrom(await fileToTexts("u16.csv", bytes));
  assert.ok(texts[0].text.includes("測試"));
  const r = await runAudit(texts, { asOf: AS_OF });
  assert.equal(r.totals.contacts, 1);
});

test("SHOULD: UTF-16LE tab-delimited ('Unicode text') file audits correctly", async () => {
  const text = "Record ID\tEmail\tMarketing contact status\tUnsubscribed from all email\n1\tt1@example.com\tMarketing contact\tTrue\n2\tt2@example.com\tMarketing contact\tFalse\n";
  const bytes = new Uint8Array(Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(text, "utf16le")]));
  const r = await runAudit(textsFrom(await fileToTexts("u16tab.csv", bytes)), { asOf: AS_OF });
  assert.equal(r.totals.contacts, 2);
  assert.equal(F(r, "A1").count, 1);
});

test("MUST: non-UTF-8 bytes fall back to the given encoding (windows-1252)", async () => {
  const head = Buffer.from("Record ID,First Name,Email\n1,Jos", "latin1");
  const bytes = new Uint8Array(Buffer.concat([head, Buffer.from([0xE9]), Buffer.from(",jose@example.com\n", "latin1")]));
  const texts = textsFrom(await fileToTexts("cp1252.csv", bytes, "windows-1252"));
  assert.ok(texts[0].text.includes("José"), texts[0].text);
});

test("SHOULD: Shift_JIS fallback decodes Japanese", async () => {
  const bytes = new Uint8Array(Buffer.concat([Buffer.from("Record ID,First Name\n1,", "latin1"), Buffer.from([0x83, 0x65, 0x83, 0x58, 0x83, 0x67]), Buffer.from("\n")]));
  const texts = textsFrom(await fileToTexts("sjis.csv", bytes, "shift_jis"));
  assert.ok(texts[0].text.includes("テスト"), texts[0].text);
});

test("SHOULD: .xlsx (zip with xl/workbook.xml) is rejected with E_EXCEL", async () => {
  const x = makeZip([{ name: "[Content_Types].xml", data: "<Types/>" }, { name: "xl/workbook.xml", data: "<workbook/>" }]);
  await assert.rejects(() => fileToTexts("contacts.xlsx", x), (e) => e instanceof Error && e.code === "E_EXCEL");
});

test("SHOULD: legacy .xls (OLE header) is rejected with E_EXCEL", async () => {
  const b = new Uint8Array(512); b.set([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]);
  await assert.rejects(() => fileToTexts("contacts.xls", b), (e) => e instanceof Error && e.code === "E_EXCEL");
});

test("SHOULD: zip with no CSV -> E_ZIP_NO_CSV; encrypted -> E_ZIP_ENCRYPTED; truncated -> E_ZIP_* coded error", async () => {
  await assert.rejects(() => fileToTexts("x.zip", makeZip([{ name: "readme.txt", data: "hello" }])), (e) => e instanceof Error && e.code === "E_ZIP_NO_CSV");
  await assert.rejects(() => fileToTexts("x.zip", makeZip([{ name: "a.csv", data: "Record ID\n1\n" }], { encryptFlag: true })), (e) => e instanceof Error && e.code === "E_ZIP_ENCRYPTED");
  await assert.rejects(() => fileToTexts("x.zip", zip.slice(0, Math.floor(zip.length / 2))), (e) => e instanceof Error && /^E_ZIP_/.test(e.code ?? ""));
});
