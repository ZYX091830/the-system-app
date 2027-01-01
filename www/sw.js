const C="system-v2.4.2",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)));});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const nav=e.request.mode==="navigate"||e.request.destination==="document";
  if(nav){
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));}return r;}).catch(()=>caches.match(e.request).then(m=>m||caches.match("index.html"))));
  }else{
    e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));}return r;})));
  }
});

const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open("system_reminders_db",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function check(){
  let shown=0;
  try{
    const db=await idb(),get=k=>req(db.transaction("kv").objectStore("kv").get(k));
    const items=(await get("items"))||[],sent=new Set((await get("sent"))||[]),now=Date.now();
    for(const x of items){
      const left=x.due-now,grace=x.punishAt?x.punishAt-now:0;
      let stage="",body="";
      if(x.kind==="offer"){if(left>0){stage="offer";body="Bonus quest waiting: "+x.title;}}
      else if(x.kind==="penalty"){if(left>0){stage="penalty";body="Penalty quest: finish one focus session today.";}}
      else if(left<0){if(x.punishAt&&grace>0&&grace<864e5){stage="grace";body="Penalty within 24 hours: "+x.title;}else{stage="late";body="Overdue: "+x.title;}}
      else if(left<36e5){stage="hour";body="Due within 1 hour: "+x.title;}
      else if(left<864e5){stage="day";body="Due within 24 hours: "+x.title;}
      const key=x.id+"|"+x.due+"|"+stage;
      if(!stage||sent.has(key)||shown>=3)continue;
      await self.registration.showNotification("System // Warning",{body,tag:key,icon:"icon-192.png",data:{tab:x.tab}});
      sent.add(key);shown++;
    }
    await req(db.transaction("kv","readwrite").objectStore("kv").put([...sent].slice(-200),"sent"));
  }catch(e){}
  if(!shown)await self.registration.showNotification("System // Status Synced",{body:"Nothing new is due.",tag:"sync",silent:true,icon:"icon-192.png",data:{tab:"today"}});
}
self.addEventListener("push",e=>e.waitUntil(check()));
self.addEventListener("notificationclick",e=>{e.notification.close();const tab=(e.notification.data||{}).tab||"today";
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(all=>{const w=all.find(c=>c.url.startsWith(self.registration.scope));if(w){w.postMessage({open:tab});return w.focus();}return clients.openWindow("./?open="+tab);}));});