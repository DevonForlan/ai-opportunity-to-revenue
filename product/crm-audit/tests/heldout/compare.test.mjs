// Held-out: compareResults on before/after HubSpot exports with known resolved/new counts.
import { test } from "node:test";
import { runAudit, compareResults } from "../../engine/audit.js";
import { assert, AS_OF, RECENT, toText, cmpEntry, num, F } from "./helpers.mjs";

const H = ["Record ID", "Email", "First Name", "Last Name", "Company Name", "Contact owner", "Lifecycle Stage",
  "Marketing contact status", "Unsubscribed from all email", "Last marketing email open date", "Create Date"];
function build(ids, unsubIds, noOwnerIds) {
  return toText(H, ids.map((id) => ({ "Record ID": String(id), Email: `cmp${id}@example.com`, "First Name": `Cmp${id}`, "Last Name": "Sample",
    "Company Name": `Compare Example ${id}`, "Contact owner": noOwnerIds.includes(id) ? "" : "Owner Eight", "Lifecycle Stage": "Lead",
    "Marketing contact status": "Marketing contact", "Unsubscribed from all email": unsubIds.includes(id) ? "True" : "False",
    "Last marketing email open date": RECENT, "Create Date": "2023-01-01 10:00" })));
}
const r = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
const beforeIds = r(300001, 300100);
const afterIds = r(300001, 300103);
const before = await runAudit(build(beforeIds, r(300001, 300010), r(300051, 300055)), { asOf: AS_OF });
const after = await runAudit(build(afterIds, [...r(300007, 300010), 300020, 300021, 300101], [...r(300053, 300055), 300102]), { asOf: AS_OF });
const cmp = compareResults(before, after);

test("MUST: fixtures sanity — before A1=10/A5=5, after A1=7/A5=4", () => {
  assert.equal(F(before, "A1").count, 10);
  assert.equal(F(after, "A1").count, 7);
  assert.equal(F(before, "A5").count, 5);
  assert.equal(F(after, "A5").count, 4);
});

test("MUST: compareResults A1 — 6 resolved, 3 new", () => {
  const e = cmpEntry(cmp, "A1");
  assert.ok(e, `no A1 entry in ${JSON.stringify(cmp).slice(0, 400)}`);
  assert.equal(num(e.resolved ?? e.resolved_ids ?? e.resolved_count), 6);
  assert.equal(num(e.new ?? e.new_ids ?? e.new_count ?? e.added), 3);
});

test("MUST: compareResults A5 — 2 resolved, 1 new", () => {
  const e = cmpEntry(cmp, "A5");
  assert.ok(e);
  assert.equal(num(e.resolved ?? e.resolved_ids ?? e.resolved_count), 2);
  assert.equal(num(e.new ?? e.new_ids ?? e.new_count ?? e.added), 1);
});

test("SHOULD: compareResults reports before/after counts per check", () => {
  const e = cmpEntry(cmp, "A1");
  assert.equal(num(e.before ?? e.before_count), 10);
  assert.equal(num(e.after ?? e.after_count), 7);
});

test("SHOULD: compareResults identical inputs -> 0 resolved, 0 new for every check", () => {
  const c = compareResults(before, before);
  for (const id of ["A1", "A5"]) {
    const e = cmpEntry(c, id);
    assert.equal(num(e.resolved ?? e.resolved_ids ?? e.resolved_count), 0);
    assert.equal(num(e.new ?? e.new_ids ?? e.new_count ?? e.added), 0);
  }
});
