// Held-out: savings (block/tier) math, hand computed.
// Model (from the UI copy "Your tier now -> needed after cleanup (N blocks of SIZE at PRICE)"): tier(n) = ceil(n / block) * block;
// tier_now = max(tier(billed), contracted); tier_after = tier(billed - pending - removable); saving = (tier_now - tier_after)/block * price.
import { test } from "node:test";
import { runAudit } from "../../engine/audit.js";
import { assert, AS_OF, issue, buildHsBulk } from "./helpers.mjs";

const near = (a, b) => Math.abs(a - b) < 1e-9;
async function run(spec, opts) {
  return runAudit(buildHsBulk(spec), { asOf: AS_OF, ...opts });
}

test("MUST: block 1,000 — 5,200 billed, remove 300 -> 6,000 -> 5,000 (1 block, 50/month); non-marketing ignored", async () => {
  const r = await run({ marketing: 5200, unsub: 300, nonMktUnsub: 100 }, { price: 50, blockSize: 1000 });
  assert.equal(r.totals.marketing_contacts, 5200);
  assert.equal(r.removable_marketing_contacts, 300);
  assert.equal(r.savings.tier_now, 6000);
  assert.equal(r.savings.tier_after, 5000);
  assert.equal(r.savings.blocks_saved, 1);
  assert.equal(r.savings.estimated_monthly_saving, 50);
  assert.ok(near(r.savings.linear_estimate, 15), `linear ${r.savings.linear_estimate}`);
});

test("MUST: block 1,000 — remove 150 from 5,200 does not cross a boundary -> saving 0", async () => {
  const r = await run({ marketing: 5200, unsub: 150 }, { price: 50, blockSize: 1000 });
  assert.equal(r.savings.tier_now, 6000);
  assert.equal(r.savings.tier_after, 6000);
  assert.equal(r.savings.blocks_saved, 0);
  assert.equal(r.savings.estimated_monthly_saving, 0);
  assert.ok(near(r.savings.linear_estimate, 7.5));
});

test("MUST: block 5,000 — 9,000 billed remove 1,500 -> stays 10,000 (0); remove 4,100 -> 5,000 (250)", async () => {
  const a = await run({ marketing: 9000, unsub: 1500 }, { price: 250, blockSize: 5000 });
  assert.equal(a.savings.tier_now, 10000);
  assert.equal(a.savings.tier_after, 10000);
  assert.equal(a.savings.estimated_monthly_saving, 0);
  const b = await run({ marketing: 9000, unsub: 4100 }, { price: 250, blockSize: 5000 });
  assert.equal(b.savings.tier_after, 5000);
  assert.equal(b.savings.blocks_saved, 1);
  assert.equal(b.savings.estimated_monthly_saving, 250);
});

test("MUST: block 10,000 — 12,000 billed remove 2,500 -> 20,000 -> 10,000 (1 block, 100)", async () => {
  const r = await run({ marketing: 12000, unsub: 2500 }, { price: 100, blockSize: 10000 });
  assert.equal(r.savings.tier_now, 20000);
  assert.equal(r.savings.tier_after, 10000);
  assert.equal(r.savings.blocks_saved, 1);
  assert.equal(r.savings.estimated_monthly_saving, 100);
  assert.ok(near(r.savings.linear_estimate, 25));
});

test("MUST: contracted tier above actual — contracted 15,000, 9,000 billed, remove 4,100 -> 2 blocks of 5,000 (500)", async () => {
  const r = await run({ marketing: 9000, unsub: 4100 }, { price: 250, blockSize: 5000, contracted: 15000 });
  assert.equal(r.savings.tier_now, 15000);
  assert.equal(r.savings.tier_after, 5000);
  assert.equal(r.savings.blocks_saved, 2);
  assert.equal(r.savings.estimated_monthly_saving, 500);
});

test("SHOULD: headroom_before_next_tier reflects room left in current tier (6,000 - 5,200 = 800)", async () => {
  const r = await run({ marketing: 5200, unsub: 300 }, { price: 50, blockSize: 1000 });
  const h = r.savings.headroom_before_next_tier;
  const now = typeof h === "number" ? h : (h?.now ?? h?.before);
  assert.equal(now, 800);
});

test("SHOULD: exactly on a boundary — 6,000 billed is tier 6,000 (not 7,000)", async () => {
  const r = await run({ marketing: 6000, unsub: 1 }, { price: 50, blockSize: 1000 });
  assert.equal(r.savings.tier_now, 6000);
  assert.equal(r.savings.tier_after, 6000);
});

test("SHOULD: price 0 gives a saving of 0 (not null)", async () => {
  const r = await run({ marketing: 5200, unsub: 300 }, { price: 0, blockSize: 1000 });
  assert.ok(r.savings, "savings should be computed for price 0");
  assert.equal(r.savings.estimated_monthly_saving, 0);
  assert.equal(r.savings.blocks_saved, 1);
});

test("MUST: invalid price -> savings null and invalid_price_ignored reported", async () => {
  const r = await run({ marketing: 1200, unsub: 300 }, { price: "abc", blockSize: 1000 });
  assert.equal(r.savings, null);
  assert.ok(issue(r, "invalid_price_ignored"), `data_issues: ${JSON.stringify(r.data_issues)}`);
});

test("SHOULD: negative / NaN / Infinity price -> savings null", async () => {
  for (const price of [-5, NaN, Infinity]) {
    const r = await run({ marketing: 1200, unsub: 300 }, { price, blockSize: 1000 });
    assert.equal(r.savings, null, `price ${price}`);
  }
});

test("MUST: no price -> savings null, removable still reported", async () => {
  const r = await run({ marketing: 1200, unsub: 300 }, { blockSize: 1000 });
  assert.equal(r.savings, null);
  assert.equal(r.removable_marketing_contacts, 300);
});

test("SHOULD: numeric-string price '50' is accepted", async () => {
  const r = await run({ marketing: 5200, unsub: 300 }, { price: "50", blockSize: 1000 });
  assert.ok(r.savings);
  assert.equal(r.savings.estimated_monthly_saving, 50);
});
