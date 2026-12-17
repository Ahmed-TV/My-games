const SCOPE=new URL(self.registration.scope).pathname;
const PREFIX="ahmed-tv"+SCOPE.replace(/[^a-z0-9]+/gi,"-");
const CACHE=PREFIX+"v16";
async function put(cache,url){
 try{
  const res=await fetch(url,{cache:"reload"});
  if(res&&res.ok){await cache.put(url,res.clone());return res;}
 }catch(_){}
 return null;
}
async function cachePage(cache,url,deep){
 const res=await put(cache,url);
 if(!res||!deep)return;
 let txt="";
 try{txt=await res.text();}catch(_){return;}
 const found=new Set();
 const re=/(?:href|src)\s*=\s*["']([^"']+)["']/gi;
 let m;
 while((m=re.exec(txt))){
  let u=m[1].trim();
  if(!u||u.startsWith("#")||u.startsWith("data:")||u.startsWith("blob:")||u.startsWith("mailto:")||u.startsWith("tel:")||u.startsWith("javascript:"))continue;
  try{
   const abs=new URL(u,url);
   if(abs.origin!==self.location.origin)continue;
   abs.hash="";
   found.add(abs.href);
  }catch(_){}
 }
 // أصوات وصور مكتوبة جوه الكود نفسه
 const re2=/["']([^"']+\.(?:mp3|wav|ogg|m4a|png|jpg|jpeg|webp|gif|svg|css|js|json)(?:\?[^"']*)?)["']/gi;
 while((m=re2.exec(txt))){
  try{
   const abs=new URL(m[1],url);
   if(abs.origin===self.location.origin){abs.hash="";found.add(abs.href);}
  }catch(_){}
 }

 const re3=/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi;
 while((m=re3.exec(txt))){
  try{const abs=new URL(m[1].trim(),url);if(abs.origin===self.location.origin){abs.hash="";found.add(abs.href);}}catch(_){}
 }
 const re4=/(?:srcset|data-src|poster)\s*=\s*["']([^"']+)["']/gi;
 while((m=re4.exec(txt))){
  m[1].split(",").forEach(part=>{
   const u=part.trim().split(/\s+/)[0];
   try{const abs=new URL(u,url);if(abs.origin===self.location.origin){abs.hash="";found.add(abs.href);}}catch(_){}
  });
 }
 const list=[...found];
 for(let i=0;i<list.length;i+=6){
  await Promise.all(list.slice(i,i+6).map(u=>put(cache,u)));
 }
}
async function downloadAll(){
 const cache=await caches.open(CACHE);
 const index=new URL("./index.html",self.registration.scope).href;
 const root=new URL("./",self.registration.scope).href;
 await put(cache,root);
 const res=await put(cache,index);
 // ملفات الشاشة نفسها: الصوت واللوجو والأيقونات
 for(const f of ["./welcome.mp3","./manifest.json","./icon-192.png","./icon-512.png","./ahmed-tv-logo.jpg","./logo.png","./banner.png","./banner.jpg","./banner.jpeg","./banner.webp","./Banner.png"]){
  try{await put(cache,new URL(f,self.registration.scope).href);}catch(_){}
 }
 try{await put(cache,"https://raw.githubusercontent.com/Ahmed-TV/My-games/main/banner%20(1).webp");}catch(_){}
 if(!res)return;
 let txt="";
 try{txt=await res.text();}catch(_){return;}
 const pages=new Set();
 const re=/href\s*=\s*["']([^"']+\.html(?:\?[^"']*)?)["']/gi;
 let m;
 while((m=re.exec(txt))){
  try{
   const abs=new URL(m[1],index);
   if(abs.origin===self.location.origin){abs.hash="";pages.add(abs.href);}
  }catch(_){}
 }
 // أصول صفحة البداية
 await cachePage(cache,index,true);
 const list=[...pages].filter(u=>u!==index);
 for(let i=0;i<list.length;i+=4){
  await Promise.all(list.slice(i,i+4).map(u=>cachePage(cache,u,true)));
 }
}
self.addEventListener("install",e=>{
 self.skipWaiting();
 e.waitUntil(downloadAll());
});
self.addEventListener("activate",e=>{
 e.waitUntil((async()=>{
  const keys=await caches.keys();
  // امسح نسخ الموقع ده بس، ومتلمسش كاش المواقع التانية
  await Promise.all(keys.filter(k=>new RegExp("^"+PREFIX+"v\\d+$").test(k)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener("message",e=>{
 if(e.data&&e.data.type==="DOWNLOAD_ALL"){
  e.waitUntil(downloadAll().then(async()=>{
   const cs=await self.clients.matchAll();
   cs.forEach(c=>c.postMessage({type:"DOWNLOAD_DONE",scope:SCOPE}));
  }));
 }
});
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const hit=await cache.match(e.request,{ignoreSearch:true});
  if(hit)return hit;
  try{
   const res=await fetch(e.request);
   if(res&&res.ok&&new URL(e.request.url).origin===self.location.origin){
    cache.put(e.request,res.clone()).catch(()=>{});
   }
   return res;
  }catch(_){
   if(e.request.mode==="navigate"){
    const index=await cache.match(new URL("./index.html",self.registration.scope).href,{ignoreSearch:true});
    if(index)return index;
   }
   throw _;
  }
 })());
});
