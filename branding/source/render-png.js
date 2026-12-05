const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const jobs=JSON.parse(fs.readFileSync(process.argv[2]));const b=await chromium.launch();const p=await b.newPage();
for(const [svg,png,w,h] of jobs){await p.setViewportSize({width:w,height:h});
 await p.setContent(`<html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${fs.readFileSync(svg).toString('base64')}" style="width:${w}px;height:${h}px;display:block"></body></html>`);
 await p.waitForTimeout(50); await p.screenshot({path:png,omitBackground:true,clip:{x:0,y:0,width:w,height:h}});}
await b.close();})();
