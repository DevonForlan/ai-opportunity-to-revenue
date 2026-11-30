// Held-out: A3 duplicates with planted groups (known membership) and planted non-duplicates.
import { test } from "node:test";
import { runAudit } from "../../engine/audit.js";
import { assert, AS_OF, RECENT, F, groupIds, sorted, toText, buildHubspotMain } from "./helpers.mjs";

const main = buildHubspotMain();
const E = main.expect;
const res = await runAudit(main.text, { asOf: AS_OF });
const a3 = F(res, "A3");
const groups = (a3?.groups ?? []).map(groupIds);
const hasGroup = (ids) => groups.some((g) => JSON.stringify(g) === JSON.stringify([...ids].sort()));
const key = (g) => JSON.stringify(g);

test("MUST: A3 groups are reported", () => {
  assert.ok(a3, "A3 finding missing");
  assert.ok(Array.isArray(a3.groups), "A3.groups must be an array");
});

test("MUST: email match is case-insensitive (3-member group)", () => {
  assert.ok(hasGroup(E.A3groups[0]), `groups: ${JSON.stringify(groups)}`);
});

test("MUST: Gmail dot and +tag variants are the same address", () => {
  assert.ok(hasGroup(E.A3groups[1]), `groups: ${JSON.stringify(groups)}`);
});

test("MUST: same name + company with Inc./, Inc/INC suffix variants is a group", () => {
  assert.ok(hasGroup(E.A3groups[2]), `groups: ${JSON.stringify(groups)}`);
});

test("SHOULD: Chinese company suffix variants (股份有限公司 / 有限公司) match", () => {
  assert.ok(hasGroup(E.A3groups[3]), `groups: ${JSON.stringify(groups)}`);
});

test("SHOULD: Japanese 株式会社 prefix/suffix variants match", () => {
  assert.ok(hasGroup(E.A3groups[4]), `groups: ${JSON.stringify(groups)}`);
});

test("MUST: planted non-duplicates are not grouped (John A./John B., same name other company, blank names, other domain)", () => {
  const inGroup = new Set(groups.flat());
  for (const id of E.A3nonDup) assert.ok(!inGroup.has(id), `${id} wrongly grouped`);
});

test("MUST: exactly 5 groups and 8 extra records", () => {
  assert.equal(groups.length, 5, `groups: ${JSON.stringify(groups)}`);
  assert.equal(a3.extra_records, 8);
});

test("SHOULD: A3 count / affected_ids are consistent with groups", () => {
  const all = sorted(groups.flat());
  // count may be groups, extra records or members; affected ids must be members of groups
  for (const id of a3.affected_ids ?? []) assert.ok(all.includes(String(id)), `affected id ${id} not in any group`);
  assert.ok([5, 8, 13].includes(a3.count), `A3.count=${a3.count}`);
});

test("SHOULD: a group never contains the same record twice", () => {
  for (const g of groups) assert.equal(new Set(g).size, g.length, key(g));
});

// ---------- generic file: transitive email + name/company groups ----------
test("SHOULD: generic CSV — whitespace/case-insensitive name+company match, different first name is not a duplicate", async () => {
  const H = ["Contact ID", "First Name", "Last Name", "Account Name", "Email", "Contact Owner", "Created Date", "Last Activity"];
  const base = { "Contact Owner": "Owner", "Created Date": "2024-01-01", "Last Activity": "2026-10-01" };
  const rows = [
    { "Contact ID": "G1", "First Name": "Ana", "Last Name": "Silva", "Account Name": "Tailspin Example Ltd", Email: "ana1@example.com" },
    { "Contact ID": "G2", "First Name": " ana ", "Last Name": "SILVA", "Account Name": "Tailspin Example Ltd.", Email: "ana2@example.com" },
    { "Contact ID": "G3", "First Name": "Anna", "Last Name": "Silva", "Account Name": "Tailspin Example Ltd", Email: "anna@example.com" },
    { "Contact ID": "G4", "First Name": "Bo", "Last Name": "Chen", "Account Name": "Wingtip Example GmbH", Email: "bo@example.com" },
    { "Contact ID": "G5", "First Name": "Bo", "Last Name": "Chen", "Account Name": "Wingtip Example", Email: "bo.chen@example.org" },
  ].map((r) => ({ ...base, ...r }));
  const r = await runAudit(toText(H, rows), { asOf: AS_OF, platform: "generic" });
  const gs = (F(r, "A3")?.groups ?? []).map(groupIds).map((g) => JSON.stringify(g)).sort();
  assert.deepEqual(gs, [JSON.stringify(["G1", "G2"]), JSON.stringify(["G4", "G5"])]);
});

test("MUST: records without email or name are never grouped together", async () => {
  const H = ["Record ID", "Email", "First Name", "Last Name", "Company Name", "Marketing contact status", "Last marketing email open date"];
  const rows = [1, 2, 3, 4].map((i) => ({ "Record ID": String(i), Email: "", "First Name": "", "Last Name": "", "Company Name": "",
    "Marketing contact status": "Marketing contact", "Last marketing email open date": RECENT }));
  const r = await runAudit(toText(H, rows), { asOf: AS_OF });
  assert.equal(F(r, "A3")?.count ?? 0, 0);
  assert.equal((F(r, "A3")?.groups ?? []).length, 0);
});
