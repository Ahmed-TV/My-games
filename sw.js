const CACHE="ahmed-tv-green-v3";
self.addEventListener("install",e=>{
e.waitUntil(caches.open(CACHE).then(async c=>{
await c.addAll(["./","./index.html"]);
let res=await fetch("./index.html");
let txt=await res.text();
let links=[...txt.matchAll(/href="([^"]+\.html)"/g)].map(m=>m[1]);
for(let l of links){try{await c.add(l)}catch(_ ){}}
}))});
self.addEventListener("fetch",e=>{
e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{let copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return res})));
});
