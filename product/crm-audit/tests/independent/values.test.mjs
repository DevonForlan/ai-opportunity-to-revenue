// Value interpretation for A1, A4, A5, A6 — held-out tests from the spec.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isTrue } from "../../engine/mapping.js";
import { row, audit, idsOf, finding } from "./_util.mjs";

// ---------- marketing contact status ----------
for (const v of ["true", "TRUE", "True", " true ", "Marketing contact", "marketing contact", "MARKETING CONTACT"]) {
  test(`MUST: marketing status "${v}" counts as marketing`, () => {
    const c = row({ mkt: v, unsub: "true" });
    const r = audit([c, row()]);
    assert.ok(idsOf(r, "A1").has(c.id));
  });
}
for (const v of ["Yes", "yes", "1"]) {
  test(`SHOULD: marketing status "${v}" counts as marketing`, () => {
    const c = row({ mkt: v, unsub: "true" });
    assert.ok(idsOf(audit([c, row()]), "A1").has(c.id));
  });
}
for (const v of ["false", "FALSE", "Non-marketing contact", "non-marketing contact", "No", "0", ""]) {
  test(`MUST: marketing status "${v}" is NOT marketing`, () => {
    const c = row({ mkt: v, unsub: "true" });
    assert.ok(!idsOf(audit([c, row()]), "A1").has(c.id));
  });
}
test("SHOULD: 'Set to non-marketing on next update' is not counted as removable again", () => {
  const c = row({ mkt: "Set to become non-marketing on next update", unsub: "true" });
  const r = audit([c, row()], { pricePer1000: 10 });
  assert.equal(r.removable_marketing_contacts, 0);
});
test("SHOULD: 'Non-marketing' must never match just because it contains the word 'marketing'", () => {
  for (const v of ["Non-marketing contact", "non marketing", "Not a marketing contact", "nonmarketing"])
    assert.equal(isTrue(v), false, v);
});

// ---------- unsubscribed / bounce ----------
for (const v of ["true", "TRUE", "Yes", "yes", "1", " true "]) {
  test(`MUST: unsubscribed "${v}" => A1`, () => {
    const c = row({ unsub: v });
    assert.ok(idsOf(audit([c, row()]), "A1").has(c.id));
  });
}
for (const v of ["false", "No", "0", "", " "]) {
  test(`MUST: unsubscribed "${JSON.stringify(v)}" => not A1`, () => {
    const c = row({ unsub: v });
    assert.ok(!idsOf(audit([c, row()]), "A1").has(c.id));
  });
}
test("MUST: non-empty hard bounce reason => A1", () => {
  const c = row({ bounce: "Unknown user" });
  assert.ok(idsOf(audit([c, row()]), "A1").has(c.id));
});
test("SHOULD: whitespace-only hard bounce reason is empty => not A1", () => {
  const c = row({ bounce: "   " });
  assert.ok(!idsOf(audit([c, row()]), "A1").has(c.id));
});
test("MUST: marketing-status column missing => A1 not '0 problems'", () => {
  const rows = [row({ unsub: "true" }), row({ unsub: "true" }), row()];
  const H = ["Record ID", "Email", "Unsubscribed from all email", "Email hard bounce reason"];
  const r = audit(rows, {}, { head: H });
  const f = finding(r, "A1");
  assert.ok(r.not_evaluated.includes("A1") || f.count > 0, "evaluated with 0 problems");
});

// ---------- A4 ----------
for (const local of ["info", "sales", "support", "admin", "contact", "noreply", "no-reply", "marketing", "hello", "office", "INFO", "Sales"]) {
  const must = ["info", "sales", "INFO", "Sales"].includes(local);
  test(`${must ? "MUST" : "SHOULD"}: role inbox ${local}@ is flagged in A4`, () => {
    const c = row({ email: `${local}@example.com` });
    assert.ok(idsOf(audit([c, row()]), "A4").has(c.id));
  });
}
for (const e of ["no-at-sign.example.com", "qa@", "@example.com", "qa@@example.com", "qa test@example.com", "qa@example", "qa@example..com", "qa@.example.com", "qa@example.com,", "qa@example.com.", "qa@-example.com"]) {
  test(`SHOULD: invalid email "${e}" is flagged in A4`, () => {
    const c = row({ email: e });
    assert.ok(idsOf(audit([c, row()]), "A4").has(c.id));
  });
}
for (const e of ["information.officer@example.com", "salesforce.admin.qa@example.com", "qa.o'neil@example.com", "qa+tag@example.co.uk", "qa@sub.example.museum", "QA.User@Example.COM", "  qa.trim@example.com "]) {
  test(`SHOULD (false positive): valid personal email "${e}" is NOT flagged in A4`, () => {
    const c = row({ email: e });
    assert.ok(!idsOf(audit([c, row()]), "A4").has(c.id));
  });
}
test("SHOULD: full-width role inbox ｉｎｆｏ＠example.com is flagged (role or invalid)", () => {
  const c = row({ email: "ｉｎｆｏ＠example.com" });
  assert.ok(idsOf(audit([c, row()]), "A4").has(c.id));
});
test("MUST: A4 only covers marketing contacts", () => {
  const c = row({ email: "info@example.com", mkt: "false" });
  assert.ok(!idsOf(audit([c, row()]), "A4").has(c.id));
});
test("SHOULD: marketing contact with a blank email is flagged (cannot be emailed)", () => {
  const c = row({ email: "" });
  const r = audit([c, row()]);
  assert.ok(idsOf(r, "A4").has(c.id) || Object.keys(r.data_issues).some((k) => /email/i.test(k)));
});
test("MUST: invalid_ids and role_ids are disjoint and their union == affected_ids", () => {
  const rows = [row({ email: "info@example.com" }), row({ email: "bad.example.com" }), row()];
  const f = finding(audit(rows), "A4");
  const inv = new Set(f.invalid_ids), role = new Set(f.role_ids);
  for (const x of inv) assert.ok(!role.has(x));
  assert.deepEqual(new Set([...inv, ...role]), new Set(f.affected_ids));
});

// ---------- A5 ----------
test("MUST: missing lifecycle stage OR owner => A5", () => {
  const a = row({ stage: "" }), b = row({ owner: "" }), c = row();
  const r = audit([a, b, c]);
  assert.ok(idsOf(r, "A5").has(a.id) && idsOf(r, "A5").has(b.id) && !idsOf(r, "A5").has(c.id));
});
test("MUST: A5 covers all contacts, not only marketing", () => {
  const a = row({ stage: "", mkt: "false" });
  assert.ok(idsOf(audit([a, row()]), "A5").has(a.id));
});
test("SHOULD: whitespace-only lifecycle stage counts as missing", () => {
  const a = row({ stage: "   " });
  assert.ok(idsOf(audit([a, row()]), "A5").has(a.id));
});
test("MUST: both A5 columns absent => A5 not_evaluated", () => {
  const H = ["Record ID", "Email", "Marketing contact status"];
  const r = audit([row(), row()], {}, { head: H });
  assert.ok(r.not_evaluated.includes("A5"));
});
test("SHOULD: only one A5 column present (owner missing) => still evaluated on the other, or clearly partial", () => {
  const H = ["Record ID", "Email", "Lifecycle Stage", "Marketing contact status"];
  const a = row({ stage: "" });
  const r = audit([a, row()], {}, { head: H });
  assert.ok(idsOf(r, "A5").has(a.id) || r.not_evaluated.includes("A5"), "evaluated but missed the blank lifecycle stage");
});

// ---------- A6 ----------
test("MUST: custom column filled on 0.5% flagged, 1.0% not flagged (<1% strict)", () => {
  const rows = Array.from({ length: 200 }, () => row());
  rows[0]["zz_half_pct"] = "x";
  rows[0]["zz_one_pct"] = "x"; rows[1]["zz_one_pct"] = "x";
  for (const r of rows) r["zz_full"] = "x";
  const r = audit(rows, {}, { extraCols: ["zz_half_pct", "zz_one_pct", "zz_full"] });
  const a6 = idsOf(r, "A6");
  assert.ok(a6.has("zz_half_pct"));
  assert.ok(!a6.has("zz_one_pct"));
  assert.ok(!a6.has("zz_full"));
});
test("SHOULD: whitespace-only custom values count as empty", () => {
  const rows = Array.from({ length: 200 }, () => ({ ...row(), zz_blank: "   " }));
  const r = audit(rows, {}, { extraCols: ["zz_blank"] });
  assert.ok(idsOf(r, "A6").has("zz_blank"));
});
test("SHOULD: standard HubSpot columns (Phone Number, Job Title, City) are not treated as custom properties", () => {
  const rows = Array.from({ length: 200 }, () => row());
  const r = audit(rows, {}, { extraCols: ["Phone Number", "Job Title", "City", "Associated Company"] });
  const a6 = idsOf(r, "A6");
  for (const c of ["Phone Number", "Job Title", "City", "Associated Company"]) assert.ok(!a6.has(c), c);
});
test("SHOULD: A6 with 0 contacts does not flag every column", () => {
  const r = audit([], {}, { extraCols: ["zz_a", "zz_b"] });
  assert.ok(finding(r, "A6").count === 0 || r.not_evaluated.includes("A6"));
});
