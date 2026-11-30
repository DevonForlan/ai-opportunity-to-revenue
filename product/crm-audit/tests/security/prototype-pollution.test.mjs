// SEC: header names such as __proto__ / constructor flow into mapping.fieldIndex, contact.custom and issue keys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runAudit, loadContacts } from "../../engine/audit.js";
import { mapHeader } from "../../engine/mapping.js";

const NAMES = ["__proto__", "constructor", "prototype", "toString", "hasOwnProperty", "valueOf", "__defineGetter__"];

function csvWith(values) {
  const rows = [["Record ID", ...NAMES, "Email", "Marketing contact status"].join(",")];
  for (let i = 1; i <= 200; i++) rows.push([i, ...NAMES.map(() => values(i)), `u${i}@ex.com`, "true"].join(","));
  return rows.join("\n");
}

test("hostile header names never pollute Object.prototype or crash the audit", () => {
  const r = runAudit(csvWith(() => '"{""polluted"":true}"'), { asOf: "2026-11-30" });
  assert.equal(({}).polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);
  assert.equal(typeof ({}).toString, "function");
  assert.equal(r.totals.contacts, 200);
  const m = mapHeader(["__proto__", "constructor", "Record ID"]);
  assert.deepEqual(Object.keys(m.fieldIndex), ["id"], "only real aliases may enter fieldIndex");
  assert.ok(m.missing.length > 0);
});

// DEFECT (low, correctness): contact.custom is a plain {} — assigning custom["__proto__"] = "" is silently ignored
// and reading it returns Object.prototype (truthy), so an EMPTY "__proto__" column is counted as filled and A6
// never reports it; non-empty values are silently dropped. Fix: Object.create(null) or a Map.
test("a custom column named __proto__ is audited like any other column (A6)", () => {
  const r = runAudit(csvWith(() => ""), { asOf: "2026-11-30" });
  const a6 = r.findings.find((f) => f.id === "A6");
  assert.deepEqual([...a6.affected_ids].sort(), [...NAMES].sort(), "every empty custom column must be flagged");
});

test("a custom column named __proto__ keeps its value as own data", () => {
  const { contacts } = loadContacts("Record ID,__proto__\n1,hello\n");
  assert.ok(Object.prototype.hasOwnProperty.call(contacts[0].custom, "__proto__"), "value was dropped");
  assert.equal(contacts[0].custom["__proto__"], "hello");
});
