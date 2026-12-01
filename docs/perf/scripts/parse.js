// usage: node parse.js <dir>  -> prints per-run table + medians as JSON-ish text
const fs=require('fs'),path=require('path');
const dir=process.argv[2];
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};
const out={};
for (const form of ['mobile','desktop']){
  const rows=[];
  for (let i=1;i<=5;i++){
    const r=JSON.parse(fs.readFileSync(path.join(dir,`${form}-${i}.report.json`),'utf8'));
    const a=r.audits;
    const bd=a['lcp-breakdown-insight']?.details?.items||[];
    const tbl=bd.find(x=>x.type==='table'); const node=bd.find(x=>x.type==='node');
    const sub={}; (tbl?.items||[]).forEach(x=>sub[x.subpart]=x.duration);
    const m=a.metrics?.details?.items?.[0]||{};
    rows.push({run:i,
      lcp:a['largest-contentful-paint'].numericValue,
      observedLcp:m.observedLargestContentfulPaint,
      throttling:r.configSettings.throttlingMethod,
      element:node?`${node.nodeLabel} [${node.selector}] top=${node.boundingRect?.top}`:'(none)',
      ttfb:sub.timeToFirstByte, loadDelay:sub.resourceLoadDelay, loadDuration:sub.resourceLoadDuration, renderDelay:sub.elementRenderDelay,
      serverResponse:a['server-response-time']?.numericValue,
      perfScore:r.categories.performance.score});
  }
  out[form]={rows,
    medianLcp:med(rows.map(r=>r.lcp)),
    medianObservedLcp:med(rows.map(r=>r.observedLcp)),
    medianBreakdown:{ttfb:med(rows.map(r=>r.ttfb)),loadDelay:med(rows.map(r=>r.loadDelay)),loadDuration:med(rows.map(r=>r.loadDuration)),renderDelay:med(rows.map(r=>r.renderDelay))}};
}
console.log(JSON.stringify(out,null,1));
