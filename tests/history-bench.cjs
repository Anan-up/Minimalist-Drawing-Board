const { chromium } = require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
  try{
    const files=[...process.argv.slice(2),resolve(__dirname,'../index.html')];
    console.log('Browser',browser.version(),' | history capture (ms)');
    for(const file of files){
      const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,offline:true});
      await p.goto(pathToFileURL(resolve(file)).href);
      console.log(file,await p.evaluate(()=>{
        addLayer();addLayer();pushHistory();
        const layer=activeLayer(),times=[];
        for(let i=0;i<35;i++){
          const rect={x:35+i*29,y:86+i*11,w:68,h:14};
          layer.ctx.fillRect(rect.x,rect.y,rect.w,rect.h);
          const start=performance.now();
          pushHistory({layer,rect});
          if(i>=5)times.push(performance.now()-start);
        }
        times.sort((a,b)=>a-b);
        return {n:times.length,median:(times[14]+times[15])/2,p95:times[28],avg:times.reduce((a,b)=>a+b)/times.length};
      }));
      await p.close();
    }
  }finally{await browser.close()}
})();
