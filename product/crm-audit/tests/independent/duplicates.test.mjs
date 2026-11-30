// A3 duplicate detection — held-out tests designed from the PRD/spec only.
// Spec: duplicates = same email (incl. normalisation) OR same first+last name + company.
// MUST = spec-defined behaviour; SHOULD = reasonable expectation the spec leaves ambiguous.
import { test } from "node:test";
import assert from "node:assert/strict";
import { row, audit, sameGroup, idsOf, finding } from "./_util.mjs";

function pair(a, b) {
  const A = row(a), B = row(b);
  const filler = [row(), row(), row()];
  const r = audit([A, ...filler, B]);
  return { r, A, B, dup: sameGroup(r, A.id, B.id), filler };
}

// ---------- email-based ----------
test("MUST: email differing only in case is a duplicate", () => {
  const { dup } = pair({ email: "Case.Test@Example.com" }, { email: "case.test@example.com" });
  assert.ok(dup);
});

test("MUST: email with leading/trailing whitespace is a duplicate", () => {
  const { dup } = pair({ email: "  ws.test@example.com " }, { email: "ws.test@example.com" });
  assert.ok(dup);
});

test("SHOULD: Gmail dots are ignored (fake local part at gmail.com)", () => {
  const { dup } = pair({ email: "qa.fake.person.zz9@gmail.com" }, { email: "qafakepersonzz9@gmail.com" });
  assert.ok(dup);
});

test("SHOULD: Gmail +tag is ignored", () => {
  const { dup } = pair({ email: "qafakezz8+newsletter@gmail.com" }, { email: "qafakezz8@gmail.com" });
  assert.ok(dup);
});

test("SHOULD: googlemail.com == gmail.com", () => {
  const { dup } = pair({ email: "qafakezz7@googlemail.com" }, { email: "qafakezz7@gmail.com" });
  assert.ok(dup);
});

test("SHOULD (false-positive trap): dots are significant on non-Gmail domains", () => {
  const { dup } = pair({ email: "j.qa@example.com" }, { email: "jqa@example.com" });
  assert.ok(!dup, "dot-stripping must be limited to Gmail");
});

test("SHOULD: full-width (全形) email equals its half-width form (NFKC)", () => {
  const { dup } = pair({ email: "ｆｗ．ｔｅｓｔ＠ｅｘａｍｐｌｅ．ｃｏｍ" }, { email: "fw.test@example.com" });
  assert.ok(dup);
});

test("MUST: blank emails are never grouped as duplicates of each other", () => {
  const { dup } = pair({ email: "" }, { email: "" });
  assert.ok(!dup);
});

test("MUST (per spec 'same email'): two different people on one shared role inbox are grouped", () => {
  // Spec says same email => duplicate. In HubSpot email is unique per contact, so this is a real dup.
  const { dup } = pair({ email: "info@example.org", first: "Alpha", last: "Tester" },
                      { email: "info@example.org", first: "Beta", last: "Probe" });
  assert.ok(dup);
});

// ---------- name + company ----------
test("MUST: same first+last name + company (different emails) is a duplicate", () => {
  const { dup } = pair({ first: "Qatest", last: "Sample", company: "Fakeco Widgets" },
                      { first: "Qatest", last: "Sample", company: "Fakeco Widgets" });
  assert.ok(dup);
});

test("SHOULD: name/company match is case- and whitespace-insensitive", () => {
  const { dup } = pair({ first: "Qatest", last: "Sample", company: "Fakeco Widgets" },
                      { first: " qatest", last: "SAMPLE ", company: "fakeco  widgets" });
  assert.ok(dup);
});

test("SHOULD: NFC vs NFD accented names match", () => {
  const nfc = "José", nfd = "José";
  const { dup } = pair({ first: nfc, last: "Ficticio", company: "Fakeco Andina" },
                      { first: nfd, last: "Ficticio", company: "Fakeco Andina" });
  assert.ok(dup);
});

test("SHOULD: Chinese name with 姓/名 swapped between columns matches", () => {
  const { dup } = pair({ first: "測試", last: "王", company: "範例科技" },
                      { first: "王", last: "測試", company: "範例科技" });
  assert.ok(dup);
});

test("SHOULD: Chinese name with internal space matches (小 明 vs 小明)", () => {
  const { dup } = pair({ first: "測試", last: "王", company: "範例科技" },
                      { first: "測 試", last: "王", company: "範例科技" });
  assert.ok(dup);
});

test("SHOULD: Chinese full name in one column vs split columns matches", () => {
  const { dup } = pair({ first: "王測試", last: "", company: "範例科技" },
                      { first: "測試", last: "王", company: "範例科技" });
  assert.ok(dup);
});

test("SHOULD: Japanese name with full-width space (U+3000) matches", () => {
  const { dup } = pair({ first: "太郎", last: "試験", company: "サンプル商事" },
                      { first: "太郎　", last: "　試験", company: "サンプル商事" });
  assert.ok(dup);
});

test("SHOULD (acceptable miss, informational): kanji vs kana reading of same name", () => {
  const { dup } = pair({ first: "太郎", last: "試験", company: "サンプル商事" },
                      { first: "タロウ", last: "シケン", company: "サンプル商事" });
  // No assertion: matching readings needs a dictionary; out of scope for v0.1 (no fuzzy matching).
  console.log(`  [info] kanji vs kana matched: ${dup}`);
});

test("SHOULD: English middle initial is ignored (John A. vs John)", () => {
  const { dup } = pair({ first: "Qajohn A.", last: "Fakesmith", company: "Fakeco Ltd" },
                      { first: "Qajohn", last: "Fakesmith", company: "Fakeco Ltd" });
  assert.ok(dup);
});

test("SHOULD (false-positive trap): different middle initials are different people", () => {
  const { dup } = pair({ first: "Qajohn A.", last: "Fakesmith", company: "Fakeco Ltd" },
                      { first: "Qajohn B.", last: "Fakesmith", company: "Fakeco Ltd" });
  assert.ok(!dup);
});

test("SHOULD (acceptable miss, informational): nicknames Robert vs Bob", () => {
  const { dup } = pair({ first: "Robert", last: "Qanick", company: "Fakeco Nick" },
                      { first: "Bob", last: "Qanick", company: "Fakeco Nick" });
  console.log(`  [info] nickname matched: ${dup}`);
});

for (const [a, b] of [
  ["Fakeco Inc.", "Fakeco Inc"],
  ["Fakeco Inc.", "Fakeco Incorporated"],
  ["Fakeco, Inc.", "Fakeco"],
  ["Fakeco Co., Ltd.", "Fakeco Co Ltd"],
  ["Fakeco Co., Ltd.", "Fakeco"],
  ["範例科技股份有限公司", "範例科技公司"],
  ["範例科技股份有限公司", "範例科技"],
  ["株式会社サンプル", "サンプル株式会社"],
  ["株式会社サンプル", "サンプル"],
  ["（株）サンプル", "株式会社サンプル"],
]) {
  test(`SHOULD: company suffix normalisation "${a}" == "${b}"`, () => {
    const { dup } = pair({ first: "Qaco", last: "Normtest", company: a },
                        { first: "Qaco", last: "Normtest", company: b });
    assert.ok(dup);
  });
}

// ---------- false-positive traps ----------
test("MUST (false positive): same name, different company is NOT a duplicate", () => {
  const { dup } = pair({ first: "Qacommon", last: "Name", company: "Fakeco Alpha" },
                      { first: "Qacommon", last: "Name", company: "Fakeco Beta" });
  assert.ok(!dup);
});

test("MUST (false positive): same company, different people is NOT a duplicate", () => {
  const { dup } = pair({ first: "Qaone", last: "Person", company: "Fakeco Shared" },
                      { first: "Qatwo", last: "Human", company: "Fakeco Shared" });
  assert.ok(!dup);
});

test("MUST (false positive): empty names at the same company are NOT duplicates", () => {
  const { dup } = pair({ first: "", last: "", company: "Fakeco Empty" },
                      { first: "", last: "", company: "Fakeco Empty" });
  assert.ok(!dup);
});

test("MUST (false positive): empty names and empty company are NOT duplicates", () => {
  const { r, A, B } = pair({ first: "", last: "", company: "" }, { first: "", last: "", company: "" });
  assert.ok(!idsOf(r, "A3").has(A.id) && !idsOf(r, "A3").has(B.id));
});

test("SHOULD (false positive): same name with BOTH companies blank is NOT a duplicate", () => {
  const { dup } = pair({ first: "Qajohn", last: "Fakesmith", company: "" },
                      { first: "Qajohn", last: "Fakesmith", company: "" });
  assert.ok(!dup, "common names with no company are too weak a signal");
});

test("SHOULD (false positive): only first name + company (last blank) is NOT a duplicate", () => {
  const { dup } = pair({ first: "Qaonly", last: "", company: "Fakeco Partial" },
                      { first: "Qaonly", last: "", company: "Fakeco Partial" });
  assert.ok(!dup);
});

test("SHOULD (false positive): whitespace-only email values are not grouped", () => {
  const { dup } = pair({ email: "   " }, { email: " " });
  assert.ok(!dup);
});

// ---------- group integrity ----------
test("MUST: groups are disjoint, transitive (email A~B, name B~C => one group), and affected_ids == union of groups", () => {
  const A = row({ email: "trans@example.com", first: "Qaa", last: "One", company: "X1" });
  const B = row({ email: "TRANS@example.com", first: "Qab", last: "Two", company: "Fakeco T" });
  const C = row({ email: "other.trans@example.com", first: "Qab", last: "Two", company: "Fakeco T" });
  const r = audit([A, B, C, row(), row()]);
  const f = finding(r, "A3");
  assert.ok(sameGroup(r, A.id, B.id, C.id), JSON.stringify(f.groups));
  const all = f.groups.flat();
  assert.equal(new Set(all).size, all.length, "groups overlap");
  assert.deepEqual(new Set(all), new Set(f.affected_ids));
  assert.equal(f.count, f.affected_ids.length);
});

test("MUST: a record never forms a duplicate with itself (duplicate Record ID rows)", () => {
  const A = row({ email: "self@example.com" });
  const r = audit([A, { ...A }, row()]);
  const f = finding(r, "A3");
  for (const g of f.groups) assert.ok(new Set(g).size === g.length && g.length >= 2, JSON.stringify(g));
});
