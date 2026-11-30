// Date parsing for CRM exports. Accepts ISO 8601 (with or without time/zone/fraction), epoch milliseconds,
// Y/M/D with "-", "/", "." or 年月日, D/M/Y or M/D/Y (order inferred per column, see inferDayFirst), and
// English month names ("Jan 15, 2024", "15 January 2024"). Times are optional; AM/PM and 上午/下午 accepted.
// Values without a zone are read as UTC (checks work at day precision). Returns a Date or null; never throws.

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10,
  nov: 11, dec: 12, january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9,
  october: 10, november: 11, december: 12 };
const TIME_PART = "(?:[ T]+(上午|下午)?\\s*(\\d{1,2}):(\\d{2})(?::(\\d{2})(\\.\\d+)?)?\\s*([AaPp][Mm])?)?";
const RE_ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(\.\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/;
const RE_YMD = new RegExp("^(\\d{4})[/.](\\d{1,2})[/.](\\d{1,2})" + TIME_PART + "$");
const RE_CJK = new RegExp("^(\\d{4})年(\\d{1,2})月(\\d{1,2})日?" + TIME_PART + "$");
const RE_DMY = new RegExp("^(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4})" + TIME_PART + "$");
const RE_MON1 = new RegExp("^([A-Za-z]{3,9})\\.? (\\d{1,2}),? (\\d{4})" + TIME_PART + "$");
const RE_MON2 = new RegExp("^(\\d{1,2})[ -]([A-Za-z]{3,9})\\.?[ -](\\d{4})" + TIME_PART + "$");

function make(y, mo, d, h = 0, mi = 0, s = 0, ms = 0) {
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d, h, mi, s, ms));
  // reject rolled-over dates such as 2026-02-31
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

function clock(m, i) { // m[i..i+5] = 上午/下午, h, mi, s, .frac, am/pm
  if (m[i + 1] === undefined) return [0, 0, 0, 0];
  let h = Number(m[i + 1]);
  const pm = (m[i + 5] && m[i + 5].toLowerCase() === "pm") || m[i] === "下午";
  const am = (m[i + 5] && m[i + 5].toLowerCase() === "am") || m[i] === "上午";
  if ((pm || am) && (h < 1 || h > 12)) return null;
  if (pm && h < 12) h += 12;
  if (am && h === 12) h = 0;
  const ms = m[i + 4] ? Math.round(Number("0" + m[i + 4]) * 1000) : 0;
  return [h, Number(m[i + 2]), Number(m[i + 3] || 0), ms];
}

// dayFirst: true (D/M/Y), false (M/D/Y) or null (unknown: an ambiguous value such as 03/04/2024 returns null).
export function parseDate(v, dayFirst = null) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (/^\d{12,13}$/.test(s)) return new Date(Number(s));
  let m = s.match(RE_ISO);
  if (m) {
    const [, y, mo, d, h, mi, se, frac, tz] = m;
    if (!tz) return make(+y, +mo, +d, +(h || 0), +(mi || 0), +(se || 0), frac ? Math.round(Number("0" + frac) * 1000) : 0);
    const base = make(+y, +mo, +d, +(h || 0), +(mi || 0), +(se || 0), frac ? Math.round(Number("0" + frac) * 1000) : 0);
    if (!base) return null;
    if (tz === "Z") return base;
    const sign = tz[0] === "-" ? -1 : 1;
    const digits = tz.replace(/[^0-9]/g, "");
    const offset = sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2)));
    return new Date(base.getTime() - offset * 60000);
  }
  let t;
  if ((m = s.match(RE_YMD)) || (m = s.match(RE_CJK))) {
    if (!(t = clock(m, 4))) return null;
    return make(+m[1], +m[2], +m[3], ...t);
  }
  if ((m = s.match(RE_DMY))) {
    const a = +m[1], b = +m[2];
    let df = dayFirst;
    if (a > 12 && b <= 12) df = true; else if (b > 12 && a <= 12) df = false; else if (a === b) df = true;
    if (df === null) return null;
    if (!(t = clock(m, 4))) return null;
    return df ? make(+m[3], b, a, ...t) : make(+m[3], a, b, ...t);
  }
  if ((m = s.match(RE_MON1))) {
    const mo = MONTHS[m[1].toLowerCase()];
    if (!mo || !(t = clock(m, 4))) return null;
    return make(+m[3], mo, +m[2], ...t);
  }
  if ((m = s.match(RE_MON2))) {
    const mo = MONTHS[m[2].toLowerCase()];
    if (!mo || !(t = clock(m, 4))) return null;
    return make(+m[3], mo, +m[1], ...t);
  }
  return null;
}

// Decide D/M/Y vs M/D/Y for one column from its values: any first part > 12 means day-first, any second part > 12
// means month-first. Returns true / false / null (no evidence, or contradictory evidence).
export function inferDayFirst(values) {
  let dayFirst = false, monthFirst = false;
  for (const v of values) {
    const m = String(v ?? "").trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-]\d{4}/);
    if (!m) continue;
    if (+m[1] > 12) dayFirst = true;
    if (+m[2] > 12) monthFirst = true;
    if (dayFirst && monthFirst) return null;
  }
  return dayFirst ? true : monthFirst ? false : null;
}
