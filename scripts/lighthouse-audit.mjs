import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const root=resolve('.'), reports=resolve('lighthouse-reports');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.pdf':'application/pdf','.xml':'application/xml','.txt':'text/plain'};
const server=createServer(async(req,res)=>{
  try{
    const {pathname}=new URL(req.url,'http://localhost');
    const path=resolve(root,'.'+(pathname==='/'?'/index.html':decodeURIComponent(pathname)));
    if(!path.startsWith(root+sep))throw Error('Invalid path');
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(data);
  }catch{res.writeHead(404);res.end('Not found')}
});
await mkdir(reports,{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
try{
 for(const mode of ['mobile','desktop']){
  const output=resolve(reports,mode+'.json');
  const args=['node_modules/lighthouse/cli/index.js',url,'--quiet','--output=json','--output-path='+output,'--only-categories=performance,accessibility,best-practices,seo','--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage',...(mode==='desktop'?['--preset=desktop']:[])];
  await new Promise((ok,fail)=>{
    const child=spawn(process.execPath,args,{stdio:'inherit',env:{...process.env,CHROME_PATH:chromium.executablePath()}});
    child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Lighthouse '+mode+' exited '+code)));
  });
  const report=JSON.parse(await readFile(output,'utf8'));
  if(report.runtimeError)throw Error(report.runtimeError.message);
  console.log(mode.toUpperCase(),Object.fromEntries(Object.entries(report.categories).map(([key,value])=>[key,Math.round(value.score*100)])));
  for(const id of ['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','color-contrast']){
    const audit=report.audits[id];console.log(id,audit?.displayValue??audit?.score??'unavailable');
    if(id==='color-contrast'&&audit?.score===0)for(const item of audit.details?.items||[])console.log('  contrast:',item.node?.selector,item.node?.explanation);
  }
 }
}finally{server.close()}
