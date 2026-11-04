"use strict";
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),cheerio=require('cheerio');
const ROOT=path.resolve(__dirname,'../../../..'),OUT=path.dirname(__dirname),d=require(path.join(ROOT,'scripts/search-analytics/phase2-data'));
function once(file,body){if(fs.existsSync(file)){assert(fs.readFileSync(file).equals(Buffer.from(body)));return;}fs.writeFileSync(file,body,{flag:'wx'});}
async function main(){
  const posts=await import(pathToFileURL(path.join(ROOT,'lib/posts.js')).href),post=posts.getPostBySlugStrict('ko','four-account-salary-automation'),$=cheerio.load(post.contentHtml),results=[];
  $('a[href]').each((i,e)=>{const href=$(e).attr('href');if(!href.startsWith('/'))return;const m=href.match(/^\/(?:en\/)?posts\/([^/]+)\/([^?#/]+)$/);assert(m,'UNEXPECTED_INTERNAL_ROUTE '+href);const lang=href.startsWith('/en/')?'en':'ko',target=posts.getPostBySlugStrict(lang,m[2]);assert.equal(target.lang,lang);assert(fs.existsSync(path.join(ROOT,'content/posts',m[1],lang,m[2]+'.md')));results.push({href,anchor:$(e).text(),local_post_exists:true,locale:lang,live_http:href==='/posts/personalFinance/home-price-by-monthly-mortgage-payment'?200:null,live_http_status:href==='/posts/personalFinance/home-price-by-monthly-mortgage-payment'?'VERIFIED_CURRENT_PREDEPLOY':'NOT_RECHECKED'});});
  assert.equal(results.length,6);once(path.join(__dirname,'internal-link-local-check.csv'),d.csv(results,Object.keys(results[0])));
  const reports=fs.readdirSync(OUT).filter(f=>/^0[1-6]-.+\.md$/.test(f));assert.equal(reports.length,6);let links=0;
  for(const name of reports){const text=fs.readFileSync(path.join(OUT,name),'utf8');assert(!text.includes('\uFFFD'));assert(!/[^\r\n][ \t]+\r?$/m.test(text));const prose=text.replace(/```[\s\S]*?```/g,'');for(const m of prose.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){if(/^[a-z]+:/i.test(m[1]))continue;assert(fs.existsSync(path.resolve(OUT,m[1])),'BROKEN_REPORT_LINK '+name+' '+m[1]);links++;}}
  const form=d.parseCsv(fs.readFileSync(path.join(OUT,'data/performance-observation-form.csv'),'utf8')).records;assert.equal(form.length,20);form.forEach(r=>{assert.equal(r.clicks,'');assert.equal(r.impressions,'');assert.equal(r.current_index,'CHECK_REQUIRED');});
  const ins=d.parseCsv(fs.readFileSync(path.join(OUT,'data/source-target-inspection.csv'),'utf8')).records;assert.equal(ins.length,2);ins.forEach(r=>{assert.equal(r.verdict,'');assert.equal(r.current_state,'CHECK_REQUIRED');});
  const report={checkedAt:new Date().toISOString(),verdict:'PASS',reports:6,localLinksVerified:links,localInternalPostRoutes:6,existingExternalHttp:'NOT_RUN',performanceTemplateRows:20,currentIndexTemplateRows:2,searchResultsInvented:false};fs.writeFileSync(path.join(__dirname,'artifact-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
