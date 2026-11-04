"use strict";
// Public GET only. No browser, cookies, JS, API calls, or indexing requests.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cheerio = require("cheerio");
const ROOT = path.resolve(__dirname, "../.."), BASE = path.join(ROOT, "reports/seo-recovery-2026-11-04/phase3a-diagnosis");
const SITE = "https://www.finmaphub.com";
const core = ["/tools/dsr-ltv-calculator", "/tools/compound-interest", "/tools/cagr-calculator", "/tools/home-buying-budget-calculator", "/tools/mortgage-loan-calculator", "/tools/dca-calculator", "/market/real-estate/seoul-top100", "/tools/goal-simulator", "/en/tools/compound-interest", "/en/tools/goal-simulator", "/en/posts/investingInfo/tnx-basics", "/en/posts/economicInfo/fx-basics", "/posts/personalFinance/compound-vs-dca-calculator-guide"];
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
function write(rel, body) { const file = path.join(BASE, rel); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, body, { flag: "wx" }); }
function analyze(html) {
  const $ = cheerio.load(html), main = $("main").first().length ? $("main").first() : $("article").first().length ? $("article").first() : $("body");
  const plain = main.clone(); plain.find("script,style,nav,footer,header").remove();
  const jsonld = []; $("script[type='application/ld+json']").each((i,e) => { try { jsonld.push({ valid: true, data: JSON.parse($(e).text()) }); } catch { jsonld.push({ valid: false }); } });
  let next = null; try { next = JSON.parse($("#__NEXT_DATA__").text()); } catch {}
  return { title: $("title").text(), description: $("meta[name='description']").attr("content") || null,
    canonicals: $("link[rel='canonical']").map((i,e)=>$(e).attr("href")).get(), metaRobots: $("meta[name='robots'],meta[name='googlebot']").map((i,e)=>({name:$(e).attr("name"),content:$(e).attr("content")})).get(),
    hreflang: $("link[rel='alternate'][hreflang]").map((i,e)=>({lang:$(e).attr("hreflang"),href:$(e).attr("href")})).get(),
    h1: $("h1").map((i,e)=>$(e).text().replace(/\s+/g," ").trim()).get(), mainText: plain.text().replace(/\s+/g," ").trim(),
    inputs: main.find("input,select,textarea").length, buttons: main.find("button").length,
    links: $("a[href]").map((i,e)=>({href:$(e).attr("href"),text:$(e).text().replace(/\s+/g," ").trim()})).get(), jsonld,
    next: next ? { buildId: next.buildId, page: next.page, locale: next.locale, isFallback: next.isFallback, hasPageProps: !!next.props?.pageProps } : null };
}
async function get(target, userAgent) {
  const checkedAt = new Date().toISOString(), chain = []; let url = new URL(target, SITE).href;
  try {
    for (let i = 0; i < 6; i++) {
      if (new URL(url).origin !== SITE) throw new Error("REDIRECT_OUTSIDE_AUTHORIZED_SITE");
      const begin = Date.now(), response = await fetch(url, { method:"GET", redirect:"manual", headers:{"User-Agent":userAgent,Accept:"text/html,application/xml,text/plain;q=0.8"}, signal:AbortSignal.timeout(20000) });
      const headers = Object.fromEntries(["content-type","cache-control","x-robots-tag","x-nextjs-cache","age","last-modified","etag","vary","server","x-cache","location"].map(k=>[k,response.headers.get(k)]).filter(([,v])=>v!=null));
      chain.push({ url, status:response.status, headers, headerResponseMs:Date.now()-begin });
      if (response.status >= 300 && response.status < 400 && headers.location) { url=new URL(headers.location,url).href; await response.body?.cancel(); continue; }
      const body = Buffer.from(await response.arrayBuffer()), id = sha(Buffer.from(target+userAgent)).slice(0,20);
      const file="evidence/live/"+id+(headers["content-type"]?.includes("html")?".html":".txt"); write(file,body);
      return { target, checkedAt, userAgent, finalUrl:url, status:response.status, headers, chain, bytes:body.length, sha256:sha(body), bodyFile:file,
        parsed:headers["content-type"]?.includes("html")?analyze(body.toString("utf8")):null, evidence:"DIRECT_PUBLIC_GET_CURRENT_RESPONSE_NOT_BOT_LOG_OR_INDEX_INSPECTION" };
    }
    throw Error("REDIRECT_LIMIT");
  } catch(e) { return { target, checkedAt, userAgent, chain, status:null, error:e.message, cause:e.cause?.code || null, evidence:"LIVE_UNVERIFIED" }; }
}
async function main() {
  const stage=process.argv[2] || "core", ua="FinmapPhase3AReadOnly/1.0 (+https://www.finmaphub.com)", targets=[];
  if(stage==="core") {
    [...core,"/robots.txt","/sitemap.xml","/sitemap-0.xml","/sitemap-ko.xml","/sitemap-en.xml"].forEach(p=>targets.push([p,ua]));
    targets.push(["/tools/compound-interest","Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)"]);
    targets.push(["/tools/compound-interest","Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"]);
  } else if(stage==="content") {
    const previous=JSON.parse(fs.readFileSync(path.join(BASE,"evidence/live-core.json"),"utf8")); const fetched=new Set(previous.map(r=>r.target));
    const csv=require("./phase2-data").parseCsv(fs.readFileSync(path.join(ROOT,"reports/seo-recovery-2026-11-04/phase2-analysis/runs/20261104T144807899Z-92a334/new-post-observation.csv"),"utf8"));
    [...csv.records.map(r=>r.url),...['','/en'].flatMap(prefix=>['personalFinance','economicInfo','investingInfo'].map(c=>prefix+'/category/'+c))].filter(p=>!fetched.has(p)).forEach(p=>targets.push([p,ua]));
  } else throw Error("UNKNOWN_STAGE");
  const results=[];
  for(const [target,agent] of targets) { const r=await get(target,agent); results.push(r); console.log(JSON.stringify({target,status:r.status,error:r.error||null,bytes:r.bytes||null})); await new Promise(resolve=>setTimeout(resolve,500)); }
  write("evidence/live-"+stage+".json",JSON.stringify(results,null,2)+"\n");
}
if(require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={analyze,core};
