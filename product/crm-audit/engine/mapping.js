// Header -> field mapping. Display labels VERIFIED against HubSpot's "default contact properties"
// article (2026-11-30); internal names from HubSpot API docs. Matching is case/space-insensitive.

export const FIELD_ALIASES = {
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
};

// Columns that are standard HubSpot properties but not used by any check (not "custom").
const KNOWN_OTHER = new Set(["associated company", "associated company id", "job title", "city", "country/region",
  "state/region", "lead status", "original source", "website url", "mobile phone number", "last modified date"]);

export const normHeader = (h) => String(h).replace(/^﻿/, "").trim().toLowerCase().replace(/\s+/g, " ");

export function mapHeader(header) {
  const lookup = new Map();
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) for (const a of aliases) lookup.set(a, field);
  const fieldIndex = {};
  const custom = [];
  const duplicates = [];
  header.forEach((h, idx) => {
    const key = normHeader(h);
    const field = lookup.get(key);
    if (field) {
      if (field in fieldIndex) duplicates.push(h); else fieldIndex[field] = idx;
    } else if (key && !KNOWN_OTHER.has(key)) {
      custom.push({ name: String(h).trim(), index: idx });
    }
  });
  const missing = Object.keys(FIELD_ALIASES).filter((f) => !(f in fieldIndex));
  return { fieldIndex, custom, missing, duplicateColumns: duplicates };
}

// Value normalisation. Export value formats are NOT verified -> accept the plausible variants.
export function isTrue(v) {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s || s.startsWith("non-marketing") || s.startsWith("non marketing")) return false;
  return s === "true" || s === "yes" || s === "1" || s === "marketing contact" || s === "marketing";
}
