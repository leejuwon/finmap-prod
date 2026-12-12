"use strict";

// Read-only XLSX adapter; ZIP layout follows the existing GSC indexing audit.
// No workbook automation, formula execution, external links, or dependency changes.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { XMLParser } = require("fast-xml-parser");
const { csv } = require("./phase2-data");
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", parseTagValue: false, parseAttributeValue: false, trimValues: false });
const array = x => x == null ? [] : Array.isArray(x) ? x : [x];
function xml(text) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error("UNSUPPORTED_XML_ENTITY_DECLARATION");
  return parser.parse(text);
}
function zipEntries(buffer) {
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) if (buffer.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error("UNSUPPORTED_XLS_OR_INVALID_XLSX_ZIP");
  const count = buffer.readUInt16LE(end + 10), central = buffer.readUInt32LE(end + 16);
  if (count === 65535 || central === 0xffffffff) throw new Error("ZIP64_UNSUPPORTED");
  const entries = new Map(); let pointer = central, total = 0;
  for (let i = 0; i < count; i++) {
    if (pointer + 46 > buffer.length || buffer.readUInt32LE(pointer) !== 0x02014b50) throw new Error("INVALID_ZIP_CENTRAL_DIRECTORY");
    const flags = buffer.readUInt16LE(pointer + 8), method = buffer.readUInt16LE(pointer + 10), size = buffer.readUInt32LE(pointer + 20), unpacked = buffer.readUInt32LE(pointer + 24);
    const nl = buffer.readUInt16LE(pointer + 28), el = buffer.readUInt16LE(pointer + 30), cl = buffer.readUInt16LE(pointer + 32), local = buffer.readUInt32LE(pointer + 42);
    const name = buffer.subarray(pointer + 46, pointer + 46 + nl).toString("utf8");
    if (flags & 1 || unpacked > 8 * 1024 * 1024 || total + unpacked > 32 * 1024 * 1024) throw new Error("ENCRYPTED_OR_OVERSIZED_WORKBOOK_UNSUPPORTED");
    if (local + 30 > buffer.length || buffer.readUInt32LE(local) !== 0x04034b50) throw new Error("INVALID_ZIP_LOCAL_HEADER");
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    if (start + size > buffer.length) throw new Error("TRUNCATED_ZIP_ENTRY");
    const compressed = buffer.subarray(start, start + size);
    const value = method === 0 ? compressed : method === 8 ? zlib.inflateRawSync(compressed, { maxOutputLength: 8 * 1024 * 1024 }) : null;
    if (!value || value.length !== unpacked || entries.has(name)) throw new Error("UNSUPPORTED_OR_DUPLICATE_ZIP_ENTRY");
    entries.set(name, value.toString("utf8")); total += value.length; pointer += 46 + nl + el + cl;
  }
  return entries;
}
function textValue(node) {
  if (node == null) return "";
  if (typeof node !== "object") return String(node);
  if (Array.isArray(node)) return node.map(textValue).join("");
  if (node["#text"] != null) return String(node["#text"]);
  if (node.t != null) return textValue(node.t);
  return node.r != null ? textValue(node.r) : "";
}
function columnIndex(reference) {
  const letters = String(reference).match(/^[A-Z]+/i)?.[0];
  if (!letters) throw new Error("MISSING_CELL_REFERENCE");
  return [...letters.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
}
function readWorkbook(file) {
  if (!Buffer.isBuffer(file) && path.basename(file).startsWith("~$")) return { skipped: "EXCEL_OWNER_LOCK_FILE", sheets: [] };
  const entries = zipEntries(Buffer.isBuffer(file) ? file : fs.readFileSync(file));
  const workbook = xml(entries.get("xl/workbook.xml") || "").workbook;
  if (!workbook) throw new Error("MISSING_WORKBOOK_XML");
  const rels = array(xml(entries.get("xl/_rels/workbook.xml.rels") || "").Relationships?.Relationship);
  const strings = array(xml(entries.get("xl/sharedStrings.xml") || "<sst/>").sst?.si).map(textValue);
  const styles = xml(entries.get("xl/styles.xml") || "<styleSheet/>").styleSheet;
  const formats = new Map([[9, "0%"], [10, "0.00%"], ...array(styles?.numFmts?.numFmt).map(x => [Number(x.numFmtId), x.formatCode])]);
  const xfs = array(styles?.cellXfs?.xf);
  const sheets = array(workbook.sheets?.sheet).map(sheet => {
    const relation = rels.find(r => r.Id === sheet["r:id"]);
    if (!relation || relation.TargetMode === "External") throw new Error("MISSING_OR_EXTERNAL_WORKSHEET_RELATIONSHIP");
    const target = relation.Target.startsWith("/") ? relation.Target.slice(1) : path.posix.normalize("xl/" + relation.Target);
    if (!target.startsWith("xl/worksheets/") || !entries.has(target)) throw new Error("INVALID_WORKSHEET_TARGET");
    const document = xml(entries.get(target)).worksheet;
    const rows = array(document?.sheetData?.row).map(row => {
      const cells = [];
      for (const c of array(row.c)) {
        let value = c.t === "s" ? strings[Number(c.v)] : c.t === "inlineStr" ? textValue(c.is) : textValue(c.v);
        if (c.t === "s" && value == null) throw new Error("INVALID_SHARED_STRING_INDEX");
        const format = formats.get(Number(xfs[Number(c.s || 0)]?.numFmtId)) || "General";
        cells[columnIndex(c.r)] = { value: value == null ? "" : String(value), type: c.t || "n", format, percentFormat: /(?:^|[^\\])%/.test(format), formula: c.f != null, reference: c.r };
      }
      return { number: Number(row.r), cells };
    });
    return { name: sheet.name, state: sheet.state || "visible", range: document?.dimension?.ref || null, rows };
  });
  return { sheets };
}
function metric(s) {
  if (s == null || String(s).trim() === "") throw new Error("MISSING_EXCEL_METRIC");
  const n = Number(String(s).replace(/[,%\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) throw new Error("INVALID_EXCEL_METRIC");
  return n;
}
function ctrValue(cell, header, clicks, impressions) {
  if (!cell || !String(cell.value).trim()) return { value: null, basis: "MISSING" };
  const n = metric(cell.value), expected = impressions ? clicks / impressions : null;
  let value, basis;
  if (String(cell.value).includes("%")) { value = n / 100; basis = "TEXT_PERCENT"; }
  else if (cell.percentFormat) { value = n; basis = "EXCEL_PERCENT_NUMBER_FORMAT"; }
  else if (String(header).includes("%")) { value = n / 100; basis = "HEADER_PERCENT_POINTS"; }
  else if (n === 0) { value = 0; basis = "ZERO_EQUIVALENT"; }
  else {
    const choices = [n, n / 100].filter(v => v <= 1 && expected != null && Math.abs(v - expected) <= 0.00051);
    if (choices.length !== 1) throw new Error("AMBIGUOUS_HEADERLESS_CTR_FORMAT");
    value = choices[0]; basis = value === n ? "RATIO_VALIDATED_FROM_COUNTS" : "PERCENT_POINTS_VALIDATED_FROM_COUNTS";
  }
  if (value > 1 || expected != null && Math.abs(value - expected) > 0.00051) throw new Error("EXCEL_CTR_COUNT_MISMATCH");
  return { value, basis };
}
function extractTables(book) {
  const tables = [];
  for (const sheet of book.sheets) {
    let headerCtr = "", headerRows = 0; const rows = [], notes = [];
    for (const row of sheet.rows) {
      const cells = row.cells, a = cells[0]?.value || "", b = cells[1]?.value || "";
      if (/^(?:NO|순위|번호)$/i.test(a.trim()) || /^(?:검색\s*(?:웹문서|키워드)|인기\s*(?:페이지|검색어))$/.test(b.trim())) { headerCtr = cells[4]?.value || ""; headerRows++; continue; }
      if (!/^\d+$/.test(a.trim()) || !b.trim()) { notes.push(...cells.filter(Boolean).map(c => c.value)); continue; }
      const clicks = metric(cells[2]?.value), impressions = metric(cells[3]?.value);
      const ctr = ctrValue(cells[4], headerCtr, clicks, impressions);
      if (cells.slice(2, 5).some(c => c?.formula && !c.value)) throw new Error("FORMULA_WITHOUT_CACHED_VALUE");
      rows.push({ report_list_number: Number(a), item: b, clicks, impressions, ctr: impressions ? clicks / impressions : null, reported_ctr: ctr.value, ctr_format_basis: ctr.basis, source_row: row.number, sheet: sheet.name });
    }
    if (!rows.length) continue;
    const pages = rows.filter(r => /^https?:\/\//i.test(r.item));
    if (pages.length && pages.length !== rows.length) throw new Error("MIXED_PAGE_AND_QUERY_TABLE");
    const dataset = pages.length ? "pages" : "queries";
    if (pages.some(r => !["finmaphub.com", "www.finmaphub.com"].includes(new URL(r.item).hostname))) throw new Error("NON_FINMAP_EXCEL_URL");
    if (new Set(rows.map(r => r.item)).size !== rows.length) throw new Error("DUPLICATE_EXCEL_TABLE_ITEM");
    const key = dataset === "pages" ? "Page" : "Query";
    const converted = rows.map(r => ({ [key]: r.item, Clicks: r.clicks, Impressions: r.impressions, CTR: r.reported_ctr, ReportListNumber: r.report_list_number, SourceSheet: r.sheet, SourceRow: r.source_row, CTRFormatBasis: r.ctr_format_basis }));
    tables.push({ dataset, sheet: sheet.name, range: sheet.range, headerRows, rows, notes, periodStatus: "PERIOD_UNVERIFIED", start: null, end: null, convertedCsv: csv(converted, [key, "Clicks", "Impressions", "CTR", "ReportListNumber", "SourceSheet", "SourceRow", "CTRFormatBasis"]) });
  }
  return tables;
}
module.exports = { zipEntries, readWorkbook, extractTables, ctrValue, columnIndex };
