// File intake: byte sniffing, text decoding and a minimal ZIP reader (stored + deflate entries via the
// platform's DecompressionStream). HubSpot e-mails large exports as .zip and Mailchimp exports a .zip with one
// CSV per status, so unzipping locally removes a manual step. Nothing here touches the network.

import { codedError } from "./csv.js";

const SIG_ZIP = [0x50, 0x4b, 0x03, 0x04];
const startsWith = (b, sig) => sig.every((x, i) => b[i] === x);

export function sniff(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (startsWith(b, SIG_ZIP)) return "zip";
  if (startsWith(b, [0xd0, 0xcf, 0x11, 0xe0])) return "xls";
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46])) return "pdf";
  return "text";
}

// Returns { text, encoding, note }. Order: BOM → UTF-16 heuristic (NUL bytes) → strict UTF-8 → fallback.
// fallback is a WHATWG label such as "big5", "shift_jis", "windows-1252" (chosen by the user / UI language).
export function decodeBytes(bytes, fallback = "windows-1252") {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const dec = (label, opts) => new TextDecoder(label, opts).decode(b);
  if (startsWith(b, [0xef, 0xbb, 0xbf])) return { text: dec("utf-8"), encoding: "utf-8", note: null };
  if (startsWith(b, [0xff, 0xfe])) return { text: dec("utf-16le"), encoding: "utf-16le", note: null };
  if (startsWith(b, [0xfe, 0xff])) return { text: dec("utf-16be"), encoding: "utf-16be", note: null };
  const n = Math.min(b.length, 4000);
  let evenNul = 0, oddNul = 0;
  for (let i = 0; i < n; i++) if (b[i] === 0) { if (i % 2) oddNul++; else evenNul++; }
  if (n >= 4 && oddNul > n / 8 && evenNul < n / 100) return { text: dec("utf-16le"), encoding: "utf-16le", note: null };
  if (n >= 4 && evenNul > n / 8 && oddNul < n / 100) return { text: dec("utf-16be"), encoding: "utf-16be", note: null };
  try {
    return { text: dec("utf-8", { fatal: true }), encoding: "utf-8", note: null };
  } catch {
    try {
      return { text: dec(fallback), encoding: fallback, note: "not_utf8_decoded_as_" + fallback };
    } catch {
      return { text: dec("windows-1252"), encoding: "windows-1252", note: "not_utf8_decoded_as_windows-1252" };
    }
  }
}

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

async function inflateRaw(data) {
  if (typeof DecompressionStream === "undefined") throw codedError("E_ZIP_UNSUPPORTED", "This browser cannot open ZIP files. Unzip it first.");
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Lists and extracts entries. Returns [{ name, bytes }] for files (directories skipped). Throws a readable Error
// for encrypted, ZIP64 or unsupported archives. maxTotal guards against zip bombs.
export async function unzip(bytes, maxTotal = 1024 * 1024 * 1024) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (u32(b, i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw codedError("E_ZIP_DAMAGED", "The ZIP file is damaged (no directory found).");
  const count = u16(b, eocd + 10);
  let p = u32(b, eocd + 16);
  if (p === 0xffffffff || count === 0xffff) throw codedError("E_ZIP_UNSUPPORTED", "ZIP64 archives are not supported. Unzip the file first.");
  const out = [];
  let total = 0;
  for (let k = 0; k < count; k++) {
    if (u32(b, p) !== 0x02014b50) throw codedError("E_ZIP_DAMAGED", "The ZIP file is damaged (bad directory entry).");
    const flags = u16(b, p + 8), method = u16(b, p + 10);
    const csize = u32(b, p + 20), usize = u32(b, p + 24);
    const nlen = u16(b, p + 28), xlen = u16(b, p + 30), clen = u16(b, p + 32);
    const local = u32(b, p + 42);
    const name = new TextDecoder(flags & 0x800 ? "utf-8" : "utf-8").decode(b.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (name.endsWith("/")) continue;
    if (flags & 1) throw codedError("E_ZIP_ENCRYPTED", "The ZIP file is password-protected. Unzip it first.");
    total += usize;
    if (total > maxTotal) throw codedError("E_TOO_BIG", "The ZIP file expands to more than 1 GB, which this tool does not support.");
    if (u32(b, local) !== 0x04034b50) throw codedError("E_ZIP_DAMAGED", "The ZIP file is damaged (bad entry header).");
    const start = local + 30 + u16(b, local + 26) + u16(b, local + 28);
    const data = b.subarray(start, start + csize);
    let content;
    if (method === 0) content = data.slice();
    else if (method === 8) content = await inflateRaw(data);
    else throw codedError("E_ZIP_UNSUPPORTED", `Unsupported compression in ZIP entry "${name}". Unzip the file first.`);
    out.push({ name, bytes: content });
  }
  return out;
}

export const isXlsxEntries = (entries) => entries.some((e) => e.name === "xl/workbook.xml");

// Turns one uploaded file into CSV texts: [{ name, text, encoding, note }]. Throws readable errors for formats
// that are not supported (xlsx/xls/pdf). Used by the UI and by tests.
export async function fileToTexts(name, bytes, fallback) {
  const kind = sniff(bytes);
  if (kind === "xls")
    throw codedError("E_EXCEL", "This looks like an Excel file. In Excel choose File → Save As → \"CSV UTF-8\", then load the CSV.");
  if (kind === "pdf") throw codedError("E_NOT_CSV", "This is a PDF. Export your contacts as CSV instead.");
  if (kind === "zip") {
    const entries = await unzip(bytes);
    if (isXlsxEntries(entries))
      throw codedError("E_EXCEL", "This looks like an Excel file. In Excel choose File → Save As → \"CSV UTF-8\", then load the CSV.");
    const csvs = entries.filter((e) => /\.(csv|tsv)$/i.test(e.name) && !/(^|\/)__MACOSX\//.test(e.name));
    if (!csvs.length) throw codedError("E_ZIP_NO_CSV", "The ZIP file contains no CSV files.");
    return csvs.map((e) => ({ name: e.name.split("/").pop(), ...decodeBytes(e.bytes, fallback) }));
  }
  return [{ name, ...decodeBytes(bytes, fallback) }];
}
