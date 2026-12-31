'use strict';
// No account, fingerprint, user-entered text or persistent visitor ID.
(() => {
 const rpc='https://elfrcktoazwrdjgbdcad.supabase.co/rest/v1/rpc/send_duel_feedback'
 const publicKey='sb_publishable_JFAwW_sgHrWYn7wFjyEmlw_zqukW0xY'
 const version='p80.1', setting='aircans:duel:share', cache='aircans:duel:pending:'+version
 const onlinePage=location.origin==='https://snjor-kii.github.io'&&location.pathname.startsWith('/airsongs1v1/')
 const dnt=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'
 let enabled=onlinePage&&!dnt, active=false, queue=[], timer=null, wait=1200, busy=false, aborter=null, firstSeen=null
 try{
   if(localStorage.getItem(setting)!==null)enabled=onlinePage&&localStorage.getItem(setting)==='on'
   const priorVersions=['p69.1','p77.1','p78.1']
   for(const prev of priorVersions){
   const previous='aircans:duel:pending:'+prev
   if(localStorage.getItem(previous)!==null){
     if(enabled){
       const legacy=JSON.parse(localStorage.getItem(previous)||'[]')
       const queued=JSON.parse(localStorage.getItem(cache)||'[]')
       if(Array.isArray(legacy)&&Array.isArray(queued)){
         const keep=legacy.filter(x=>priorVersions.includes(x?.row?.version)&&x.until>Date.now())
         localStorage.setItem(cache,JSON.stringify(keep.concat(queued).slice(-300)))
       }
     }
     localStorage.removeItem(previous)
   }
   }
   const saved=JSON.parse(localStorage.getItem(cache)||'[]')
   if(enabled&&Array.isArray(saved))queue=saved.filter(x=>x&&x.until>Date.now()&&[version,...priorVersions].includes(x.row?.version)).slice(-300)
 }catch{}
 const persist=()=>{try{if(queue.length)localStorage.setItem(cache,JSON.stringify(queue));else localStorage.removeItem(cache)}catch{}}
 const ui=()=>{
   const toggle=document.querySelector('#feedbackToggle')
   if(!toggle)return
   toggle.hidden=!onlinePage
   toggle.setAttribute('aria-checked',String(enabled))
   toggle.textContent=enabled?'已开启':'已关闭'
   toggle.onclick=()=>{
     set(!enabled)
     try{localStorage.setItem(setting,enabled?'on':'off')}catch{}
   }
   const details=document.querySelector('#feedbackDetails')
   if(details&&!onlinePage)details.textContent='本地试玩仅在本机记录进度。'
 }
 window.syncFeedbackSetting=ui
 function set(value){
   enabled=value&&onlinePage
   if(!enabled){clearTimeout(timer);timer=null;queue=[];firstSeen=null;aborter?.abort();persist()}
   ui()
 }
 window.addEventListener('storage',e=>{if(e.key===setting)set(e.newValue===null?!dnt:e.newValue==='on')})
 ui()
 function later(ms){
   if(!enabled||busy||timer!==null||!queue.length)return
   timer=setTimeout(()=>{timer=null;send()},ms)
 }
 async function send(){
   if(busy||!enabled||!queue.length||navigator.onLine===false)return
   queue=queue.filter(x=>x.until>Date.now());persist()
   if(!queue.length)return
   busy=true
   const part=queue.slice(0,20), ids=new Set(part.map(t=>t.row.id))
   aborter=new AbortController()
   const timeout=setTimeout(()=>aborter.abort(),12000)
   let retry=650
   try{
     const response=await fetch(rpc,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',
       headers:{apikey:publicKey,'Content-Type':'application/json'},body:JSON.stringify({batch:part.map(x=>x.row)}),keepalive:true,signal:aborter.signal})
     if(!response.ok||await response.json()!==part.length)throw Error('pending')
     queue=queue.filter(t=>!ids.has(t.row.id));persist();wait=1200
   }catch{retry=wait;wait=Math.min(90000,wait*2)}
   finally{clearTimeout(timeout);busy=false;aborter=null;later(retry)}
 }
 const index=i=>Number.isInteger(i)&&i>=0&&i<tracks.length?i:null
 function store(e){
   if(!enabled)return
   const row={id:e.id,game:e.game,version,kind:e.type}
   if(e.k!=null)row.k=e.k
   if(e.type==='pick'||e.type==='pair_view'||e.type==='undo'){
     row.a=e.a;row.b=e.b
     if(e.type==='undo')row.ref=e.ref
     else row.route=e.route
     if(e.type==='pick'){
       row.win=e.w; row.predicted=index(e.suggest)
       row.heard=(e.heard.includes(e.a)?1:0)+(e.heard.includes(e.b)?2:0)
       row.seconds=Math.min(300,Math.max(0,Math.round(e.ms/1000)))
     }
   }else if(e.type==='play'||e.type==='nominate'){
     row.song=e.i
     if(e.type==='play')row.automatic=!!e.auto
   }else if(e.type==='result')row.song=e.king
   else if(!['nominate_miss','poster','save_image','share_image','continue','restart'].includes(e.type))return
   // A page load alone shouldn't report a game, or count a crawler.
   if(!active&&e.type==='pair_view'){firstSeen=row;return}
   const until=Date.now()+7*86400000
   if(firstSeen){queue.push({row:firstSeen,until});firstSeen=null}
   active=true;queue.push({row,until});queue=queue.slice(-300);persist()
   if(e.type==='result')send();else later(1600)
 }
 window.aircansStore=store
 window.addEventListener('online',send)
 window.addEventListener('pageshow',()=>later(1000))
 window.addEventListener('pagehide',send)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)send()})
 if(!enabled)persist();else later(2000)
})()
