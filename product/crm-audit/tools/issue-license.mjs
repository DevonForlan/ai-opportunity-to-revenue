// Seller-side: issue a license key after a purchase.
// Usage: node tools/issue-license.mjs <path/to/private.jwk.json> <buyer email> [plan=pro] [exp=YYYY-MM-DD]
// The key contains only a SHA-256 hash of the email, the plan and the expiry date.
import { readFileSync } from "node:fs";
import { sha256Hex, signLicense } from "../engine/license.js";

const [privPath, email, plan = "pro", exp = null] = process.argv.slice(2);
if (!privPath || !email) { console.error("usage: node tools/issue-license.mjs <private.jwk.json> <email> [plan] [exp]"); process.exit(2); }
if (exp && !/^\d{4}-\d{2}-\d{2}$/.test(exp)) { console.error("exp must be YYYY-MM-DD"); process.exit(2); }
const key = await signLicense({ v: 1, sub: await sha256Hex(email), plan, exp }, JSON.parse(readFileSync(privPath, "utf8")));
console.log(key);
