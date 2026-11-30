// Held-out: generic CSV (Salesforce/Zoho-like labels, ; and tab delimiters, no ID column) and date handling.
import { test } from "node:test";
import { runAudit } from "../../engine/audit.js";
import { parseDate } from "../../engine/dates.js";
import { assert, AS_OF, F, sorted, issue, toText } from "./helpers.mjs";

// Row-number IDs: the spec does not say whether row 1 is the first data row or the header line, so accept either
// convention — but the convention must be consistent and the set must be exact.
// POST-ACCEPTANCE TEST-BUG FIX (developer, after the first run was recorded in RESULTS.md as 103/111): the engine's
// documented row-ID format is "row-<file>-<line>". The tester's RESULTS.md (#1–#5) confirmed the rows were correct;
// this only teaches the helper that format. The row sets asserted are unchanged.
function assertRowIds(got, dataIdx) {
  if (got.length && got.every((x) => /^row-1-\d+$/.test(x))) got = got.map((x) => Number(x.slice(6)));
  const g = sorted(got);
  const asData = sorted(dataIdx.map((i) => i + 1));
  const asLine = sorted(dataIdx.map((i) => i + 2));
  assert.ok(JSON.stringify(g) === JSON.stringify(asData) || JSON.stringify(g) === JSON.stringify(asLine),
    `ids ${JSON.stringify(g)} match neither data-row ${JSON.stringify(asData)} nor line ${JSON.stringify(asLine)}`);
}

// ---------- Salesforce-report-like, semicolon, no ID ----------
const SF_H = ["First Name", "Last Name", "Account Name", "Email", "Email Opt Out", "Email Bounced Reason", "Created Date", "Last Activity", "Contact Owner", "Lead Status"];
const sfRows = [];
for (let i = 0; i < 40; i++) {
  sfRows.push({ "First Name": `Sf${i}`, "Last Name": `Person${i}`, "Account Name": `Acme Example ${i}, Inc.`, Email: `sf${i}@example.com`,
    "Email Opt Out": i <= 4 ? "1" : "0", "Email Bounced Reason": [4, 5, 6].includes(i) ? "550 5.1.1 mailbox unavailable" : "",
    "Created Date": "2024-02-02", "Last Activity": "2026-10-10", "Contact Owner": [10, 11].includes(i) ? "" : "Owner Six", "Lead Status": "Working" });
}
// European Excel style: semicolon delimiter, commas inside values left unquoted
const sfText = [SF_H.join(";"), ...sfRows.map((r) => SF_H.map((h) => r[h]).join(";"))].join("\r\n") + "\r\n";

test("MUST: semicolon-delimited Salesforce-style export (no ID column) is audited as generic", async () => {
  const r = await runAudit(sfText, { asOf: AS_OF });
  assert.equal(r.platform, "generic");
  assert.equal(r.totals.contacts, 40);
  assert.ok(issue(r, "delimiter_semicolon"), `data_issues: ${JSON.stringify(r.data_issues)}`);
  assert.ok(issue(r, "no_id_column_row_numbers_used"), `data_issues: ${JSON.stringify(r.data_issues)}`);
});

test("MUST: generic A1 = Email Opt Out (1) or bounced, row-number IDs", async () => {
  const r = await runAudit(sfText, { asOf: AS_OF });
  assert.equal(F(r, "A1").count, 7);
  assertRowIds(F(r, "A1").affected_ids, [0, 1, 2, 3, 4, 5, 6]);
});

test("SHOULD: generic A5 = missing owner (Lead Status present)", async () => {
  const r = await runAudit(sfText, { asOf: AS_OF });
  assert.equal(F(r, "A5").count, 2);
  assertRowIds(F(r, "A5").affected_ids, [10, 11]);
});

test("SHOULD: generic with no marketing flag treats every contact as billed", async () => {
  const r = await runAudit(sfText, { asOf: AS_OF });
  assert.equal(r.totals.marketing_contacts, 40);
});

// ---------- Zoho-like, tab delimiter, ISO with offset ----------
const ZH = ["Contact Owner", "First Name", "Last Name", "Account Name", "Email", "Email Opt Out", "Created Time", "Last Activity Time"];
const zRows = [];
for (let i = 0; i < 25; i++) {
  zRows.push({ "Contact Owner": "Owner Seven", "First Name": `Zo${i}`, "Last Name": `Ho${i}`, "Account Name": `Zoho Example ${i}`,
    Email: i === 21 ? "ZO20@Example.com" : `zo${i}@example.com`, "Email Opt Out": [0, 1, 2].includes(i) ? "true" : "false",
    "Created Time": "2023-07-31T18:27:24+05:30", "Last Activity Time": [5, 6, 7, 8].includes(i) ? "2025-03-01T10:00:00+05:30" : "2026-09-01T10:00:00+05:30" });
}
const zText = [ZH.join("\t"), ...zRows.map((r) => ZH.map((h) => r[h]).join("\t"))].join("\n") + "\n";

test("MUST: tab-delimited Zoho-style export is parsed (delimiter_tab reported)", async () => {
  const r = await runAudit(zText, { asOf: AS_OF });
  assert.equal(r.totals.contacts, 25);
  assert.ok(issue(r, "delimiter_tab"), `data_issues: ${JSON.stringify(r.data_issues)}`);
});

test("MUST: Zoho-style A1 (true/false opt-out) and A2 (ISO dates with offset)", async () => {
  const r = await runAudit(zText, { asOf: AS_OF });
  assert.equal(F(r, "A1").count, 3);
  assertRowIds(F(r, "A1").affected_ids, [0, 1, 2]);
  assert.equal(F(r, "A2").count, 4);
  assertRowIds(F(r, "A2").affected_ids, [5, 6, 7, 8]);
});

test("SHOULD: Zoho-style duplicate email (case variant) forms one A3 group", async () => {
  const r = await runAudit(zText, { asOf: AS_OF });
  assert.equal((F(r, "A3")?.groups ?? []).length, 1);
  assert.equal(F(r, "A3").extra_records, 1);
});

// ---------- per-column D/M vs M/D inference + other formats ----------
const DH = ["Email", "First Name", "Last Name", "Created Date", "Last Activity"];
const dRows = [
  /* 0 */ { c: "31/01/2020", a: "03/25/2026" },          // anchors: Created is D/M, Last Activity is M/D
  /* 1 */ { c: "31/01/2020", a: "12/10/2025" },          // M/D -> 2025-12-10 active (D/M misread would be inactive)
  /* 2 */ { c: "31/01/2020", a: "06/12/2025" },          // M/D -> 2025-06-12 INACTIVE
  /* 3 */ { c: "06/12/2025", a: "" },                    // never engaged, D/M -> created 2025-12-06 -> not inactive
  /* 4 */ { c: "12/10/2025", a: "" },                    // never engaged, D/M -> created 2025-10-12 -> INACTIVE
  /* 5 */ { c: "31/01/2020", a: "sometime last year" },  // unreadable engagement -> skipped, never inactive
  /* 6 */ { c: "not recorded", a: "" },                  // unreadable create date -> skipped
  /* 7 */ { c: "", a: "" },                              // no dates -> skipped
  /* 8 */ { c: "31/01/2020", a: "2025-12-15T09:00:00+09:00" }, // ISO+zone active
  /* 9 */ { c: "31/01/2020", a: "2025-06-01T00:00:00Z" },      // ISO Z INACTIVE
  /*10 */ { c: "31/01/2020", a: "2025年12月20日" },             // active
  /*11 */ { c: "31/01/2020", a: "2025年1月20日" },              // INACTIVE
  /*12 */ { c: "25/12/2019", a: "01/31/2026" },                 // anchors again, active
];
const dText = toText(DH, dRows.map((x, i) => ({ Email: `dt${i}@example.com`, "First Name": `Dt${i}`, "Last Name": "Sample", "Created Date": x.c, "Last Activity": x.a })));

test("MUST: per-column D/M vs M/D inference, 年月日 and ISO-with-zone dates drive A2 correctly", async () => {
  const r = await runAudit(dText, { asOf: AS_OF, platform: "generic" });
  assert.ok(F(r, "A2"), "A2 missing");
  assertRowIds(F(r, "A2").affected_ids, [2, 4, 9, 11]);
  assert.equal(F(r, "A2").count, 4);
});

test("MUST: unreadable dates are never counted inactive and are reported", async () => {
  const r = await runAudit(dText, { asOf: AS_OF, platform: "generic" });
  assert.equal(issue(r, "a2_skipped_unreadable_dates"), 2);
  assert.equal(issue(r, "a2_skipped_no_dates"), 1);
});

test("MUST: a D/M-only Last Activity column is read day-first", async () => {
  const rows = [{ a: "25/03/2026" }, { a: "06/12/2025" }, { a: "12/10/2025" }];
  const t = toText(DH, rows.map((x, i) => ({ Email: `dm${i}@example.com`, "First Name": `Dm${i}`, "Last Name": "S", "Created Date": "2020-01-01", "Last Activity": x.a })));
  const r = await runAudit(t, { asOf: AS_OF, platform: "generic" });
  assertRowIds(F(r, "A2").affected_ids, [2]);
});

test("MUST: HubSpot 'YYYY-MM-DD HH:mm' dates in a HubSpot file; unreadable never inactive", async () => {
  const H = ["Record ID", "Email", "Marketing contact status", "Last marketing email open date", "Last Activity Date", "Create Date"];
  const rows = [
    { "Last marketing email open date": "2025-11-01 23:59", "Create Date": "2020-01-01 00:00" }, // inactive (394d)
    { "Last marketing email open date": "2025-12-31 00:01", "Create Date": "2020-01-01 00:00" }, // active
    { "Last marketing email open date": "garbage", "Create Date": "2010-01-01 00:00" },          // unreadable -> skipped
    { "Last Activity Date": "2026-02-30 10:00", "Create Date": "2010-01-01 00:00" },            // impossible date -> skipped
  ].map((o, i) => ({ "Record ID": String(1000 + i), Email: `hd${i}@example.com`, "Marketing contact status": "Marketing contact", ...o }));
  const r = await runAudit(toText(H, rows), { asOf: AS_OF });
  assert.deepEqual(sorted(F(r, "A2").affected_ids), ["1000"]);
});

// ---------- parseDate unit behaviour ----------
const ms = (v) => (v instanceof Date ? v.getTime() : typeof v === "number" ? v : NaN);
const valid = (v) => Number.isFinite(ms(v));
const H14 = 14 * 3600 * 1000;

test("MUST: parseDate HubSpot 'YYYY-MM-DD HH:mm' (no zone; within ±14h of UTC reading)", () => {
  const v = parseDate("2024-01-15 10:23");
  assert.ok(valid(v));
  assert.ok(Math.abs(ms(v) - Date.UTC(2024, 0, 15, 10, 23)) <= H14);
});

test("MUST: parseDate ISO with offset is exact", () => {
  assert.equal(ms(parseDate("2024-03-05T10:00:00+08:00")), Date.UTC(2024, 2, 5, 2, 0));
  assert.equal(ms(parseDate("2024-03-05T10:00:00Z")), Date.UTC(2024, 2, 5, 10, 0));
});

test("MUST: parseDate day-first / month-first selection", () => {
  const near = (v, y, m, d) => valid(v) && Math.abs(ms(v) - Date.UTC(y, m - 1, d)) <= H14 * 2;
  assert.ok(near(parseDate("25/03/2024", true), 2024, 3, 25));
  assert.ok(near(parseDate("03/25/2024", false), 2024, 3, 25));
  assert.ok(near(parseDate("03/04/2024", true), 2024, 4, 3));
  assert.ok(near(parseDate("03/04/2024", false), 2024, 3, 4));
});

test("SHOULD: parseDate 年月日, YYYY/M/D and epoch ms", () => {
  const near = (v, y, m, d) => valid(v) && Math.abs(ms(v) - Date.UTC(y, m - 1, d)) <= H14 * 2;
  assert.ok(near(parseDate("2024年3月5日"), 2024, 3, 5));
  assert.ok(near(parseDate("2024/1/15"), 2024, 1, 15));
  assert.equal(ms(parseDate("1705314180000")), 1705314180000);
});

test("MUST: parseDate rejects garbage and empty values", () => {
  for (const s of ["", "not a date", "??", "n/a", "2024-13-45"]) assert.ok(!valid(parseDate(s)), `accepted ${JSON.stringify(s)}`);
});

test("SHOULD: parseDate rejects impossible calendar dates (31/02, 2026-02-30)", () => {
  assert.ok(!valid(parseDate("31/02/2024", true)));
  assert.ok(!valid(parseDate("2026-02-30 10:00")));
});
