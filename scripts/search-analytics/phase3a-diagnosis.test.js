"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const a=require('./phase3a-diagnosis'),live=require('./phase3a-live'),d=require('./phase2-data');
const base=path.resolve(__dirname,'../../reports/seo-recovery-2026-11-04/phase3a-diagnosis');
test('rolling averages require a complete window and preserve counts-based CTR',()=>{
  const rows=[{date:'2026-01-01',clicks:1,impressions:10},{date:'2026-01-02',clicks:1,impressions:100}];
  const r=a.rolling(rows,2);assert.equal(r[0].impressions,null);assert.equal(r[1].impressions_per_day,55);assert.equal(r[1].ctr,2/110);
});
test('descriptive break scan locates an imposed step despite weekday variation',()=>{
  const rows=Array.from({length:70},(_,i)=>({date:new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10),impressions:Math.round((i<28?3000:700)*(1+(i%7===0?0.2:0))),clicks:i<28?15:5}));
  const r=a.breakScan(rows,'impressions',14,true);assert.equal(r.best_one_break.first_after_date,rows[28].date);assert.equal(r.one_break_segments[0].days,28);assert(r.sse_reduction>0.9);
});
test('HTML audit reads initial response without running script or inventing index status',()=>{
  const r=live.analyze('<html><head><title>T</title><link rel="canonical" href="https://www.finmaphub.com/a"></head><body><main><h1>A</h1><input/><script>throw Error("never run");</script><p>Visible</p></main></body></html>');
  assert.deepEqual(r.h1,['A']);assert.equal(r.inputs,1);assert(!r.mainText.includes('never run'));assert.equal(r.next,null);assert(!('indexed' in r));
});
test('normalizing links retains query variants and rejects unrelated domains',()=>{
  assert.equal(a.normalizedHref('/market/real-estate/seoul-top100?band=all'),'/market/real-estate/seoul-top100?band=all');assert.equal(a.normalizedHref('https://example.com/a'),null);assert.equal(a.normalizedHref('/posts/personalFinance/en/a'),'/en/posts/personalFinance/a');
});
test('actual query absence is null and spacing variants are not assigned metrics',()=>{
  const rows=d.parseCsv(fs.readFileSync(path.join(base,'data/naver-query-investigation.csv'),'utf8')).records;
  const x=rows.find(r=>r.query==='ltv 계산기');assert.equal(x.impressions,'');assert.equal(x.historical_status,'NOT_IN_TOP_N');assert.equal(x.similar_observed_variants,'ltv계산기');
  const y=rows.find(r=>r.query==='ltv계산기');assert.equal(y.clicks,'3');assert.equal(y.actual_finmap_url,'');assert.equal(y.current_rank,'');
  rows.filter(r=>r.family.startsWith('MORTGAGE_')).forEach(r=>{assert.equal(r.intended_owner,'');assert(r.owner_condition.includes('payment intent'));});
});
test('new content audit separates absent contextual links from actual category discovery',()=>{
  const rows=d.parseCsv(fs.readFileSync(path.join(base,'data/new-content-link-audit.csv'),'utf8')).records;assert.equal(rows.length,16);assert.equal(rows.filter(r=>r.contextual_inbound==='0').length,7);
  rows.forEach(r=>{assert.equal(r.sitemap_live,'true');assert.equal(r.category_live_anchor,'true');assert.equal(r.current_index,'CHECK_REQUIRED');});
});
test('actual live evidence has no unintended noindex or missing self canonical on scoped pages',()=>{
  const rows=d.parseCsv(fs.readFileSync(path.join(base,'data/current-url-audit.csv'),'utf8')).records;assert.equal(rows.length,28);
  rows.forEach(r=>{assert.equal(r.http,'200');assert.equal(r.canonical_self,'true');assert.equal(r.h1_count,'1');assert(!/noindex/i.test(r.meta_robots));assert.equal(r.current_index,'INDEXING_EVIDENCE_REQUIRED');});
});
