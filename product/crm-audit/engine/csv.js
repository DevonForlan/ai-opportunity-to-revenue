// RFC 4180 CSV parser: quoted fields, "" escapes, newlines inside quotes, BOM, CRLF/LF/CR.
// Never throws on malformed input; problems are counted in `issues`.

export function parseCSV(text) {
  const issues = {};
  const note = (k, n = 1) => { issues[k] = (issues[k] || 0) + n; };
  if (typeof text !== "string") throw new TypeError("parseCSV expects a string");
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = "";
  let i = 0;
  let inQuotes = false;
  const n = text.length;
  const endField = () => { row.push(field); field = ""; };
  const endRow = () => {
    endField();
    if (!(row.length === 1 && row[0] === "")) rows.push(row); // skip blank lines
    row = [];
  };
  while (i < n) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i += 1; continue;
      }
      field += ch; i += 1; continue;
    }
    if (ch === '"') {
      if (field === "") { inQuotes = true; } else { field += ch; note("stray_quote"); }
      i += 1; continue;
    }
    if (ch === ",") { endField(); i += 1; continue; }
    if (ch === "\r" || ch === "\n") {
      endRow();
      i += ch === "\r" && text[i + 1] === "\n" ? 2 : 1;
      continue;
    }
    field += ch; i += 1;
  }
  if (inQuotes) note("unterminated_quote");
  if (field !== "" || row.length) endRow();
  if (!rows.length) return { header: [], records: [], issues };
  const header = rows[0].map((h) => h.trim());
  const records = [];
  for (let r = 1; r < rows.length; r++) {
    let cells = rows[r];
    if (cells.length !== header.length) {
      note("row_width_mismatch");
      cells = cells.length > header.length ? cells.slice(0, header.length)
        : cells.concat(Array(header.length - cells.length).fill(""));
    }
    records.push(cells);
  }
  return { header, records, issues };
}

export function toCSV(rows) {
  const esc = (v) => {
    let s = v == null ? "" : String(v);
    // Spreadsheet formula injection guard: a cell starting with = + - @ (or tab/CR) is prefixed with '.
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return rows.map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
}
