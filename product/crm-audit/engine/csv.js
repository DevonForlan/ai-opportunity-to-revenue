// RFC 4180 CSV parser: quoted fields, "" escapes, newlines inside quotes, BOM, CRLF/LF/CR.
// The delimiter (, ; TAB |) is detected from the header line unless given. Never throws on malformed input;
// problems are counted in `issues`.

// Errors with a stable .code so the UI can show a translated message (engine messages stay English).
export function codedError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

export function detectDelimiter(text) {
  const counts = { ",": 0, ";": 0, "\t": 0, "|": 0 };
  let inQuotes = false;
  for (let i = 0; i < text.length && i < 100000; i++) {
    const ch = text[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && (ch === "\n" || ch === "\r")) break;
    else if (!inQuotes && ch in counts) counts[ch]++;
  }
  let best = ",";
  for (const d of [";", "\t", "|"]) if (counts[d] > counts[best]) best = d;
  return best;
}

export function parseCSV(text, opts = {}) {
  const issues = {};
  const note = (k, n = 1) => { issues[k] = (issues[k] || 0) + n; };
  if (typeof text !== "string") throw new TypeError("parseCSV expects a string");
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const delim = opts.delimiter || detectDelimiter(text);
  if (delim !== ",") note(delim === "\t" ? "delimiter_tab" : delim === ";" ? "delimiter_semicolon" : "delimiter_pipe");
  // Fields are cut with slice() (no per-character string building). With opts.onRow(cells, rowNo) the records are
  // streamed to the callback and not kept, so a large file is never held twice in memory.
  const D = delim.charCodeAt(0), Q = 34, CR = 13, LF = 10;
  const n = text.length;
  const onRow = opts.onRow || null;
  const records = [];
  let header = null;
  let rowNo = 0;
  let row = [];
  const endRow = () => {
    if (!(row.length === 1 && row[0] === "")) { // skip blank lines
      if (!header) header = row.map((h) => h.trim());
      else {
        let cells = row;
        if (cells.length !== header.length) {
          note("row_width_mismatch");
          cells = cells.length > header.length ? cells.slice(0, header.length)
            : cells.concat(Array(header.length - cells.length).fill(""));
        }
        if (onRow) onRow(cells, rowNo++, header); else records.push(cells);
      }
    }
    row = [];
  };
  let i = 0;
  while (i < n) {
    let field;
    if (text.charCodeAt(i) === Q) {
      let start = i + 1, j = start, parts = null;
      for (;;) {
        const q = text.indexOf('"', j);
        if (q < 0) { note("unterminated_quote"); field = (parts ? parts.join("") : "") + text.slice(start); i = n; break; }
        if (text.charCodeAt(q + 1) === Q) { (parts ||= []).push(text.slice(start, q + 1)); j = start = q + 2; continue; }
        field = (parts ? parts.join("") : "") + text.slice(start, q);
        i = q + 1;
        break;
      }
      // characters after the closing quote (malformed, e.g. "ab"c) are kept, as before
      let k = i;
      while (k < n) { const c = text.charCodeAt(k); if (c === D || c === CR || c === LF) break; if (c === Q) note("stray_quote"); k++; }
      if (k > i) { field += text.slice(i, k); i = k; }
    } else {
      let j = i;
      while (j < n) { const c = text.charCodeAt(j); if (c === D || c === CR || c === LF) break; if (c === Q) note("stray_quote"); j++; }
      field = text.slice(i, j);
      i = j;
    }
    row.push(field);
    if (i >= n) break;
    const c = text.charCodeAt(i);
    if (c === D) {
      i++;
      if (i >= n) row.push(""); // trailing delimiter at end of file
      continue;
    }
    endRow();
    i += c === CR && text.charCodeAt(i + 1) === LF ? 2 : 1;
  }
  if (row.length) endRow();
  if (!header) return { header: [], records: [], issues, rowCount: 0 };
  return { header, records, issues, rowCount: onRow ? rowNo : records.length };
}

export function toCSV(rows) {
  const esc = (v) => {
    let s = v == null ? "" : String(v);
    // Spreadsheet formula injection guard: a cell starting with = + - @ (or tab/CR), including their full-width
    // forms (checked after NFKC), is prefixed with '.
    if (/^[=+\-@\t\r]/.test(s.slice(0, 2).normalize("NFKC"))) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return rows.map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
}
