"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const excel = require("./phase2-excel");
const analysis = require("./phase2-analysis");
const data = require("./phase2-data");
const cell = (value, percentFormat = false) => ({ value: String(value), percentFormat, type: "n", formula: false });
const row = (n, item, clicks, impressions, ctr, percent = false) => ({ number: n, cells: [cell(n), cell(item), cell(clicks), cell(impressions), cell(ctr, percent)] });
const sheet = (name, rows) => ({ name, range: "A1:E2", rows });

test("real URL workbook detects its actual header and keeps all 30 rows", () => {
  const f = path.resolve(__dirname, "../../reports/seo-recovery-2026-11-04/phase2-data/inbox/naver/실제기간조회/pages-top30-original.xlsx");
  const tables = excel.extractTables(excel.readWorkbook(f));
  assert.equal(tables.length, 1); assert.equal(tables[0].headerRows, 1); assert.equal(tables[0].rows.length, 30);
  assert.equal(tables[0].rows[0].clicks, 283); assert.equal(tables[0].rows[0].impressions, 37460);
  assert.equal(tables[0].periodStatus, "PERIOD_UNVERIFIED");
});
test("real query workbook preserves rounded zero CTR with nonzero clicks", () => {
  const f = path.resolve(__dirname, "../../reports/seo-recovery-2026-11-04/phase2-data/inbox/naver/실제기간조회/queries-top30-original.xlsx");
  const t = excel.extractTables(excel.readWorkbook(f))[0]; const r = t.rows.find(x => x.item === "ltv계산기");
  assert.equal(t.rows.length, 30); assert.equal(r.clicks, 3); assert.equal(r.reported_ctr, 0); assert(r.ctr > 0);
});
test("headerless tables retain their first data row and support multiple sheets", () => {
  const t = excel.extractTables({ sheets: [sheet("URLs", [row(1, "https://www.finmaphub.com/tools/compound-interest", 8, 1000, 0.8)]), sheet("Queries", [row(1, "복리 계산기", 5, 1000, "0.5%")])] });
  assert.equal(t.length, 2); assert.equal(t[0].headerRows, 0); assert.equal(t[0].rows[0].clicks, 8); assert.equal(t[1].dataset, "queries");
});
test("percent text, Excel numeric percent style and percent-point headers are distinct", () => {
  assert.equal(excel.ctrValue(cell("0.8%"), "", 8, 1000).value, 0.008);
  assert.equal(excel.ctrValue(cell(0.008, true), "CTR(%)", 8, 1000).value, 0.008);
  assert.equal(excel.ctrValue(cell(0.8), "CTR(%)", 8, 1000).value, 0.008);
});
test("ambiguous headerless CTR is rejected instead of guessed", () => {
  assert.throws(() => excel.ctrValue(cell(0.0004), "", 2, 10000), /AMBIGUOUS/);
});
test("table numbers are report ordinals and do not create SERP rank", () => {
  const r = excel.extractTables({ sheets: [sheet("Q", [row(7, "query", 1, 10, "10%")])] })[0].rows[0];
  assert.equal(r.report_list_number, 7); assert.equal(r.position, undefined);
});
test("owner lock files and unsupported legacy XLS do not get parsed as workbooks", () => {
  assert.equal(excel.readWorkbook("~$open.xlsx").skipped, "EXCEL_OWNER_LOCK_FILE");
  assert.throws(() => excel.zipEntries(Buffer.from("not an XLSX")), /UNSUPPORTED_XLS/);
});
test("duplicate and mixed URL/query records are rejected", () => {
  assert.throws(() => excel.extractTables({ sheets: [sheet("D", [row(1,"same",1,10,"10%"),row(2,"same",2,10,"20%")])] }), /DUPLICATE/);
  assert.throws(() => excel.extractTables({ sheets: [sheet("M", [row(1,"https://www.finmaphub.com/",1,10,"10%"),row(2,"query",2,10,"20%")])] }), /MIXED/);
});
test("period-unverified Naver references keep null dates", () => {
  const r = data.normalize(Buffer.from("Query,Clicks,Impressions\nquery,1,20\n"), { engine:"naver",dataset:"queries",start:null,end:null,periodVerification:"PERIOD_UNVERIFIED",property:"https://www.finmaphub.com/",filterScope:"unknown",finality:"unknown" });
  assert.equal(r.rows[0].period_start, null); assert.equal(r.rows[0].period_end, null);
});
test("unexported property ID requires an explicit FinMap source-verification flag", () => {
  const m={engine:"gsc",dataset:"pages",start:"2026-08-01",end:"2026-08-31",property:"FINMAP_PROPERTY_UNVERIFIED",filterScope:"web",finality:"unknown"};
  const input=Buffer.from("Page,Clicks,Impressions\nhttps://www.finmaphub.com/,1,2\n");
  assert.throws(()=>data.normalize(input,m),/EXACT_EXPORTED_PROPERTY/);
  assert.equal(data.normalize(input,{...m,propertyVerification:"FINMAP_URLS_VERIFIED_PROPERTY_ID_NOT_EXPORTED"}).rows.length,1);
});
test("filters use file contents and keep calendar scope separate from search filters", () => {
  const p=data.parseCsv("필터,값\n검색 유형,웹(텍스트 기반)\n날짜,2026. 9. 1.-2026. 9. 30.\n");
  const m=analysis.filterMetadata(p);assert.equal(m.start,"2026-09-01");assert.equal(m.end,"2026-09-30");assert(!m.filterScope.includes("2026"));
  assert.equal(analysis.classifyHeader(["인기 검색어"]),"queries");
});
test("observational windows preserve missing days and ratio-of-sums CTR", () => {
  const w=analysis.windows([{date:"2026-09-01",clicks:1,impressions:10,position:2},{date:"2026-09-03",clicks:1,impressions:90,position:10}],[{id:"test",start:"2026-09-01",end:"2026-09-03"}])[0];
  assert.equal(w.coverage,"PARTIAL_DATA");assert.equal(w.rows,2);assert.equal(w.ctr,0.02);assert.equal(w.position,9.2);
});
test("same 90-day Naver daily source verifies all column dates including trailing zeros", () => {
  const f=path.resolve(__dirname,"../../reports/seo-recovery-2026-11-04/phase2-data/inbox/naver/실제기간조회/daily-original.csv");
  const r=data.normalize(fs.readFileSync(f),{engine:"naver",dataset:"daily",start:"2026-08-06",end:"2026-11-03",property:"https://www.finmaphub.com/",filterScope:"unknown",finality:"unknown"});
  assert.equal(r.rows.length,90);assert.deepEqual(r.missingCalendarDates,[]);assert.equal(r.rows.at(-1).date,"2026-11-03");
  assert.equal(analysis.aggregate(r.rows).impressions,126348);assert.equal(analysis.aggregate(r.rows).clicks,795);
});
test("query text containing a header phrase is not discarded as a header", () => {
  const t=excel.extractTables({sheets:[sheet("Query",[row(1,"검색 키워드 도구",1,10,"10%")])]});
  assert.equal(t[0].rows.length,1);assert.equal(t[0].rows[0].item,"검색 키워드 도구");
});
