// Platform adapters: header aliases → canonical fields, platform detection, value interpretation and billing
// rules. The audit engine (audit.js) only sees canonical fields, so adding a CRM means adding an adapter here.
// Evidence for each alias table: research/phase4_launch/01_HUBSPOT_EXPORT_FORMAT.md (HubSpot),
// 04_MULTI_CRM_EXPANSION.md + crm_export_schemas.json (Mailchimp, generic/Salesforce/Zoho labels).
// Matching is case-, space- and full-width-insensitive (NFKC).
import { HUBSPOT_LABELS, HUBSPOT_DEFAULT_LABELS } from "./hubspot_labels.js";

// Canonical fields (names kept from HubSpot internal names for backward compatibility of results).
export const CANONICAL = ["id", "firstname", "lastname", "email", "phone", "company", "lifecyclestage",
  "hubspot_owner_id", "hs_marketable_status", "hs_email_optout", "hs_email_hard_bounce_reason_enum",
  "hs_email_last_open_date", "hs_email_last_click_date", "notes_last_updated", "createdate", "record_source",
  "status", "unsub_time", "clean_time", "hs_marketable_until_renewal", "hs_email_quarantined", "hs_email_bad_address",
  "notes_last_contacted", "hs_last_sales_activity_timestamp", "hs_sales_email_last_opened",
  "hs_sales_email_last_clicked", "hs_sales_email_last_replied"];

const HUBSPOT_BASE_ALIASES = {
  id: ["record id", "hs_object_id", "contact id", "id"],
  firstname: ["first name", "firstname"],
  lastname: ["last name", "lastname"],
  email: ["email", "email address"],
  phone: ["phone number", "phone"],
  company: ["company name", "company"],
  lifecyclestage: ["lifecycle stage", "lifecyclestage"],
  hubspot_owner_id: ["contact owner", "hubspot_owner_id"],
  hs_marketable_status: ["marketing contact status", "hs_marketable_status"],
  hs_email_optout: ["unsubscribed from all email", "hs_email_optout"],
  hs_email_hard_bounce_reason_enum: ["email hard bounce reason", "hs_email_hard_bounce_reason_enum"],
  hs_email_last_open_date: ["last marketing email open date", "hs_email_last_open_date"],
  hs_email_last_click_date: ["last marketing email click date", "hs_email_last_click_date"],
  notes_last_updated: ["last activity date", "notes_last_updated"],
  createdate: ["create date", "createdate"],
  record_source: ["record source", "hs_object_source_label", "original source", "original traffic source",
    "hs_analytics_source"],
};
// Researched labels (incl. zh-TW/ja/de/fr/es, PARTIALLY VERIFIED) merged over the base list.
const HUBSPOT_ALIASES = Object.fromEntries([...new Set([...Object.keys(HUBSPOT_BASE_ALIASES),
  ...Object.keys(HUBSPOT_LABELS)])].map((k) => [k, [...(HUBSPOT_BASE_ALIASES[k] || []), ...(HUBSPOT_LABELS[k] || [])]]));
// Standard HubSpot columns that no check uses (so they are not counted as "custom" in A6), plus label patterns that
// HubSpot generates per pipeline stage or subscription type.
const HUBSPOT_KNOWN_PATTERNS = [/^opted out of email:/, /^date entered /, /^date exited /, /^cumulative time in /,
  /^latest time in /, /^became an? .* date$/, /^time in /, /^time to move from /];
const HUBSPOT_KNOWN = [...HUBSPOT_DEFAULT_LABELS, "associated company", "associated company id", "job title", "city", "country/region",
  "state/region", "lead status", "website url", "mobile phone number", "last modified date",
  "original source drill-down 1", "original source drill-down 2", "latest source", "last engagement date",
  "hs_lead_status", "jobtitle", "lastmodifieddate", "street address", "postal code", "industry",
  "number of employees", "annual revenue", "time zone", "preferred language", "associated deal",
  "first conversion", "recent conversion", "first conversion date", "recent conversion date"];

const MAILCHIMP_ALIASES = {
  id: ["leid", "euid"],
  email: ["email address", "email"],
  firstname: ["first name", "fname"],
  lastname: ["last name", "lname"],
  company: ["company"],
  phone: ["phone number", "phone"],
  createdate: ["optin_time", "confirm_time"],
  status: ["status", "audience status"],
  unsub_time: ["unsub_time"],
  clean_time: ["clean_time"],
};
// Mailchimp system columns (names VERIFIED for OPTIN_TIME/CONFIRM_TIME/LEID/EUID/MEMBER_RATING/LAST_CHANGED;
// the UNSUB_* and CLEAN_* names are UNVERIFIED and only used as hints).
const MAILCHIMP_KNOWN = ["member_rating", "optin_ip", "confirm_ip", "latitude", "longitude", "gmtoff", "dstoff",
  "timezone", "cc", "region", "last_changed", "notes", "tags", "unsub_campaign_title", "unsub_campaign_id",
  "unsub_reason", "unsub_reason_other", "clean_campaign_title", "clean_campaign_id", "address", "birthday"];

const GENERIC_ALIASES = {
  id: ["id", "record id", "contact id", "lead id", "person id", "record id"],
  email: ["email", "e-mail", "email address", "emailaddress", "mail", "電子郵件", "電子郵件地址", "メールアドレス"],
  firstname: ["first name", "firstname", "first_name", "given name", "fname", "名", "名字"],
  lastname: ["last name", "lastname", "last_name", "surname", "family name", "lname", "姓", "姓氏"],
  company: ["company", "company name", "organization", "organisation", "account name", "account_name", "account",
    "公司", "公司名稱", "会社名"],
  hubspot_owner_id: ["owner", "contact owner", "lead owner", "record owner", "assigned to", "ownerid", "負責人"],
  lifecyclestage: ["lifecycle stage", "stage", "lead status", "lead_status"],
  createdate: ["created", "created date", "create date", "created at", "created time", "created_time",
    "createddate", "date added", "建立日期", "建立時間"],
  notes_last_updated: ["last activity", "last activity date", "last activity time", "last_activity_time",
    "lastactivitydate", "last active", "last contacted", "最後活動日期"],
  hs_email_optout: ["unsubscribed", "opt out", "email opt out", "email_opt_out", "hasoptedoutofemail", "opted out",
    "do not email", "unsubscribed from all email"],
  hs_email_hard_bounce_reason_enum: ["bounced", "email bounced", "hard bounce", "bounce reason", "isemailbounced",
    "email bounced reason", "emailbouncedreason"],
  hs_marketable_status: ["marketing contact", "marketing contact status", "marketing status"],
  status: ["status", "subscription status", "email status", "subscriber status"],
  phone: ["phone", "phone number", "mobile", "電話"],
};

export const normHeader = (h) => String(h ?? "").normalize("NFKC").replace(/^﻿/, "")
  .replace(/[‘’ʼ]/g, "'").trim().toLowerCase().replace(/\s+/g, " ").replace(/\s*:$/, "");

const makeLookup = (aliases) => {
  const m = new Map();
  for (const [field, list] of Object.entries(aliases)) for (const a of list) if (!m.has(normHeader(a))) m.set(normHeader(a), field);
  return m;
};

// Value helpers -----------------------------------------------------------------------------------------------
const TRUE_WORDS = new Set(["true", "yes", "y", "1", "checked", "x", "是", "はい", "marketing contact", "marketing",
  "行銷聯絡人", "マーケティングコンタクト"]);
const FALSE_WORDS = new Set(["false", "no", "n", "0", "unchecked", "否", "いいえ", "none", "null", "n/a", "-", "--", "---", "(no value)"]);

// Marketing status / boolean columns. "Non-marketing ..." (incl. "set to become non-marketing") is false.
export function isTrue(v) {
  const s = String(v ?? "").normalize("NFKC").trim().toLowerCase();
  if (!s || /^non[- ]?marketing/.test(s) || s.includes("非行銷") || s.includes("set to become")) return false;
  return TRUE_WORDS.has(s);
}
// A bounce-reason style column: any non-empty value that is not an explicit "no".
export function isFlagged(v) {
  const s = String(v ?? "").normalize("NFKC").trim().toLowerCase();
  return !!s && !FALSE_WORDS.has(s);
}

function mailchimpStatus(c, fileName, override) {
  if (override) return override;
  const s = String(c.status || "").toLowerCase().replace(/[^a-z]/g, "");
  if (["subscribed", "unsubscribed", "cleaned", "nonsubscribed", "transactional", "archived", "pending"].includes(s))
    return s === "transactional" ? "nonsubscribed" : s;
  if (c.unsub_time) return "unsubscribed";
  if (c.clean_time) return "cleaned";
  const f = String(fileName || "").toLowerCase().replace(/[^a-z]/g, "");
  if (f.includes("unsubscribed")) return "unsubscribed";
  if (f.includes("nonsubscribed")) return "nonsubscribed";
  if (f.includes("cleaned")) return "cleaned";
  if (f.includes("subscribed") || f.includes("members")) return "subscribed";
  return null;
}

// Adapters ----------------------------------------------------------------------------------------------------
// Each adapter: id, name, lookup, known (Set of non-custom headers), signature (header keys that identify it),
// prepare(contact, ctx) → sets c.billable / c.optedOut / c.bounced / c.marketingKnown, billing description.
export const PLATFORMS = {
  hubspot: {
    id: "hubspot", name: "HubSpot",
    lookup: makeLookup(HUBSPOT_ALIASES),
    known: new Set(HUBSPOT_KNOWN.map(normHeader)),
    knownPatterns: HUBSPOT_KNOWN_PATTERNS,
    signature: ["id", "hs_marketable_status", "lifecyclestage", "hubspot_owner_id", "hs_email_optout",
      "hs_email_hard_bounce_reason_enum", "hs_email_last_open_date", "hs_marketable_until_renewal"]
      .flatMap((f) => HUBSPOT_ALIASES[f]).filter((a) => a !== "id").map(normHeader),
    requiresId: true,
    requiredFields: ["lifecyclestage", "hubspot_owner_id"],
    billingField: "hs_marketable_status",
    billing: "Marketing Hub bills by marketing contacts; HubSpot sells marketing contacts in tiers.",
    removeAction: "Set as non-marketing contacts (no email can reach them).",
    prepare(c) {
      c.billable = isTrue(c.p.hs_marketable_status);
      c.pending = c.billable && isTrue(c.p.hs_marketable_until_renewal); // already set to become non-marketing
      c.optedOut = isTrue(c.p.hs_email_optout);
      c.bounced = isFlagged(c.p.hs_email_hard_bounce_reason_enum) || isTrue(c.p.hs_email_quarantined) ||
        isTrue(c.p.hs_email_bad_address);
    },
  },
  mailchimp: {
    id: "mailchimp", name: "Mailchimp",
    lookup: makeLookup(MAILCHIMP_ALIASES),
    known: new Set(MAILCHIMP_KNOWN.map(normHeader)),
    signature: ["leid", "euid", "member_rating", "optin_time", "confirm_time", "last_changed"],
    requiresId: false,
    requiredFields: [],
    billingField: null, // billable is derived from status
    billing: "Mailchimp counts subscribed, unsubscribed and non-subscribed contacts toward your plan; archived " +
      "and cleaned contacts do not count.",
    removeAction: "Archive these contacts (archived contacts do not count toward your Mailchimp plan).",
    prepare(c, ctx) {
      const st = mailchimpStatus(c.p, ctx.fileName, ctx.fileStatus);
      c.status = st;
      if (!st) ctx.note("mailchimp_status_unknown");
      c.billable = st === "subscribed" || st === "unsubscribed" || st === "nonsubscribed" || st === null;
      c.optedOut = st === "unsubscribed";
      c.bounced = false; // cleaned contacts are already non-billable
    },
  },
  generic: {
    id: "generic", name: "Generic CSV",
    lookup: makeLookup(GENERIC_ALIASES),
    known: new Set(["full name", "name", "title", "job title", "city", "country", "state", "address", "website",
      "industry", "notes", "tags", "description", "姓名", "職稱"].map(normHeader)),
    signature: [],
    requiresId: false,
    requiredFields: ["lifecyclestage", "hubspot_owner_id"],
    billingField: "hs_marketable_status",
    billing: "If your platform bills by contact count, unsubscribed and bounced contacts are usually paid for but " +
      "unreachable. Check your platform's billing rules.",
    removeAction: "Remove, archive or suppress these contacts according to your platform's billing rules.",
    prepare(c, ctx) {
      const st = String(c.p.status || "").toLowerCase();
      c.optedOut = isTrue(c.p.hs_email_optout) || /unsub|opt.?out|退訂/.test(st);
      c.bounced = isFlagged(c.p.hs_email_hard_bounce_reason_enum) || /bounce|cleaned|退信/.test(st);
      c.billable = ctx.has("hs_marketable_status") ? isTrue(c.p.hs_marketable_status) : true;
    },
  },
};

export function detectPlatform(header) {
  const keys = header.map(normHeader);
  const score = (p) => keys.filter((k) => p.signature.includes(k) || /^hs_/.test(k) && p.id === "hubspot").length;
  const hs = score(PLATFORMS.hubspot), mc = score(PLATFORMS.mailchimp);
  if (hs >= 2 && hs >= mc) return "hubspot";
  if (mc >= 1) return "mailchimp";
  if (keys.includes("record id") || keys.includes("hs_object_id")) return "hubspot";
  return "generic";
}

export function mapHeader(header, platformId = "hubspot") {
  const platform = PLATFORMS[platformId] || PLATFORMS.generic;
  const fieldIndex = Object.create(null);
  const custom = [];
  const duplicates = [];
  header.forEach((h, idx) => {
    const key = normHeader(h);
    const field = platform.lookup.get(key);
    if (field) {
      if (field in fieldIndex) duplicates.push(String(h)); else fieldIndex[field] = idx;
    } else if (key && !platform.known.has(key) && !(platform.knownPatterns || []).some((re) => re.test(key))) {
      custom.push({ name: String(h).trim(), index: idx });
    }
  });
  const relevant = Object.keys(Object.fromEntries([...platform.lookup.values()].map((f) => [f, 1])));
  const missing = relevant.filter((f) => !(f in fieldIndex));
  return { fieldIndex, custom, missing, duplicateColumns: duplicates, platform: platform.id };
}
