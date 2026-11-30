// Seller-side: issue a license key after a purchase.
// Usage: node tools/issue-license.mjs <path/to/private.jwk.json> [--plan pro|agency] [--exp YYYY-MM-DD]
//        [--seats N] [--order <your payment platform's order reference>]
// The key carries a random (or given) order reference, the plan and the expiry date — never the buyer's email.
// Keep your own record of order reference ↔ buyer in your payment platform; see docs/RUNBOOK.md.
import { readFileSync } from "node:fs";
import { newLicensePayload, signLicense } from "../engine/license.js";

const args = process.argv.slice(2);
const opt = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const privPath = args[0];
if (!privPath || privPath.startsWith("--")) {
  console.error("usage: node tools/issue-license.mjs <private.jwk.json> [--plan pro|agency] [--exp YYYY-MM-DD] [--seats N] [--order REF]");
  process.exit(2);
}
const plan = opt("--plan", "pro");
if (!["pro", "agency"].includes(plan)) { console.error("plan must be pro or agency"); process.exit(2); }
try {
  const payload = newLicensePayload({ plan, exp: opt("--exp", "2099-12-31"), seats: opt("--seats"), orderRef: opt("--order") });
  const key = await signLicense(payload, JSON.parse(readFileSync(privPath, "utf8")));
  console.log(JSON.stringify({ order_ref: payload.sub, plan: payload.plan, exp: payload.exp, seats: payload.seats ?? null }));
  console.log(key);
} catch (err) { console.error(err.message); process.exit(2); }
