import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const pages=readdirSync('.').filter(name=>name.endsWith('.html'));
const errors=[];
const htmlOf=new Map(pages.map(name=>[name,readFileSync(name,'utf8')]));
const localTarget=value=>{
  if(!value||/^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(value))return null;
  const [pathname,fragment='']=value.split('#');
  return { pathname:decodeURIComponent((pathname||'').split('?')[0]),fragment:decodeURIComponent(fragment) };
};
for(const [name,html] of htmlOf){
  if(!/<!doctype html>/i.test(html))errors.push(name+': missing doctype');
  if(!/<html\s+lang="en"/i.test(html))errors.push(name+': missing document language');
  if(!/<title>.+<\/title>/i.test(html))errors.push(name+': missing title');
  if(!/name="viewport"/i.test(html))errors.push(name+': missing responsive viewport');
  if(!/name="description"/i.test(html))errors.push(name+': missing meta description');
  const h1=(html.match(/<h1\b/g)||[]).length;
  if(h1!==1)errors.push(name+': expected one H1, found '+h1);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  for(const id of ids.filter((x,i)=>ids.indexOf(x)!==i))errors.push(name+': repeated id '+id);
  for(const tag of html.match(/<img\b[^>]*>/g)||[]){
    if(!/\balt="[^"]*"/.test(tag))errors.push(name+': image missing alternative text');
  }
  for(const tag of html.match(/<(?:a|img|script|link)\b[^>]*>/g)||[]){
    const match=tag.match(/\b(?:href|src)="([^"]*)"/);
    if(!match)continue;
    const target=localTarget(match[1]);
    if(!target)continue;
    const pathname=target.pathname || name;
    const rel=(pathname.endsWith('/')?pathname+'index.html':pathname).replace(/^\//, '');
    if(!existsSync(resolve(dirname(name),rel)))errors.push(name+': missing '+pathname);
    if(target.fragment&&htmlOf.has(rel)){
      const linked=htmlOf.get(rel);
      if(!linked.includes('id="'+target.fragment+'"'))errors.push(name+': missing anchor #'+target.fragment+' in '+rel);
    }
  }
}
for(const name of ['index.html','projects.html','contact.html','certificates.html']){
  const html=htmlOf.get(name)||'';
  if(!html.includes('privacy.html'))errors.push(name+': privacy link missing');
}
// Root URLs are the single canonical source. Historical repository paths must
// remain crawlable redirects, not independently indexed portfolio pages.
const origin='https://saqibkakar.com/';
const canonicalPages=['index.html','projects.html','services.html','experience.html','skills.html','certificates.html','contact.html','privacy.html'];
const sitemap=readFileSync('sitemap.xml','utf8');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
for(const name of canonicalPages){
 const html=htmlOf.get(name)||'', canonical=origin+(name==='index.html'?'':name);
 const desc=html.match(/<meta name="description" content="([^"]+)">/)?.[1];
 if(!desc||desc.length<140||desc.length>155)errors.push(name+': description should be 140–155 characters');
 if(!html.includes('<link rel="canonical" href="'+canonical+'">'))errors.push(name+': incorrect canonical');
 if(!html.includes('<meta property="og:url" content="'+canonical+'">'))errors.push(name+': incorrect social URL');
 if(!html.includes('<meta property="og:site_name" content="Saqib Kakar">'))errors.push(name+': inconsistent social brand');
 if(!html.includes('<meta property="og:description" content="'+desc+'">')||!html.includes('<meta name="twitter:description" content="'+desc+'">'))errors.push(name+': inconsistent social description');
 if(!html.includes('<meta name="twitter:title"'))errors.push(name+': missing social title');
 if(!urls.includes(canonical))errors.push(name+': missing from sitemap');
 if(html.includes('href="index.html"'))errors.push(name+': noncanonical home link');
 const legacyPath='Muhammad_Saqib_Portfolio/'+name;
 if(!existsSync(legacyPath))errors.push(name+': historical redirect missing');
 else {
  const legacy=readFileSync(legacyPath,'utf8');
  if(!legacy.includes('<meta name="robots" content="noindex,follow">')||!legacy.includes('<link rel="canonical" href="'+canonical+'">')||!legacy.includes('window.location.replace("'+canonical+'"'))errors.push(name+': incorrect legacy redirect');
 }
}
if(urls.length!==canonicalPages.length||new Set(urls).size!==urls.length)errors.push('Sitemap contains duplicate or unexpected URLs');
if(!readFileSync('robots.txt','utf8').includes('Sitemap: '+origin+'sitemap.xml'))errors.push('Missing robots sitemap reference');
if(!htmlOf.get('index.html')?.includes('class="seo-heading">Saqib Kakar — Software Engineer and Web Developer in Quetta'))errors.push('Missing descriptive home heading');
if(errors.length){
  console.error('Portfolio validation failed:\n'+errors.map(x=>' - '+x).join('\n'));
  process.exit(1);
}
console.log('Validated '+pages.length+' HTML pages, asset references, headings, links and IDs.');
