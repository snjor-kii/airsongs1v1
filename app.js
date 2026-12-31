'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const icon=(id)=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const pad=x=>String(x).padStart(2,'0'), clock=t=>'0:'+pad(Math.max(0,Math.ceil(t-.045)));
const cut=(x,n=12)=>Array.from(x).slice(0,n).join(''), esc=x=>x.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const KEY='aircans:personal:swiss32:1', MAIN=AirMatch.FIRST, MAX_PICKS=3;
// File previews cannot use a local CSS image mask in some browsers.
if(/^https?:$/.test(location.protocol))$('.brand')?.classList.add('ice')
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const src=file=>(window.LOCAL_FILES||{})[file]||file;
const uid=()=>crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
let trial=null,minuteStart=null
function record(type,fields={}){
 const id=uid()
 try{window.aircansStore?.({id,game:state.game,type,...fields})}catch{}
 return id
}
function endClock(){
 if(minuteStart!=null&&trial)trial.ms+=Math.max(0,performance.now()-minuteStart)
 minuteStart=null
}
function runClock(){
 if(!trial||locked||document.hidden||$('#sheet').open||minuteStart!=null)return
 minuteStart=performance.now()
}
function startTrial(){
 endClock()
 const {a,b,label}=current
 const pair={k:state.log.length+1,a,b,label,target:state.target,route:current.route||label,suggest:current.suggest??null}
 trial={...pair,ms:0,heard:[],shown:record('pair_view',pair)}
 runClock()
}
function heardPlay(i,auto){
 if(trial&&!current.done&&!trial.heard.includes(i))trial.heard.push(i)
 record('play',{i,auto,where:trial?'duel':'result',...(trial?{k:trial.k,shown:trial.shown,a:trial.a,b:trial.b,label:trial.label}:{})})
}
function recordPick(w,method){
 endClock()
 const p=trial
 trial=null
 return record('pick',{...p,ms:Math.round(p.ms),w,method,side:w===p.a?'L':'R'})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)endClock();else runClock()})
window.addEventListener('pageshow',runClock)

let persist=true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{persist=false}}

function fresh(seed=Math.floor(Math.random()*2147483647)){return {seed,edition:tracks.length,guaranteedFrom:0,popularFrom:0,draws:[],carry:[],game:uid(),log:[],fx:true,auto:false,name:'',date:'',results:false,heard:[],target:null,pins:[],batch:[],batchStart:0}}
function getGame(){
 try{
   const s=JSON.parse(localStorage.getItem(KEY))
   const valid=i=>Number.isInteger(i)&&i>=0&&i<tracks.length
   const list=a=>Array.isArray(a)&&a.length<=MAX_PICKS&&a.every(valid)&&new Set(a).size===a.length
   if(s&&Number.isInteger(s.seed)&&Array.isArray(s.log)&&s.log.every(g=>valid(g.a)&&valid(g.b)&&g.a!==g.b&&(g.a===g.w||g.b===g.w))&&
      Array.isArray(s.carry)&&s.carry.every(valid)&&Array.isArray(s.heard)&&s.heard.every(valid)&&typeof s.name==='string'&&typeof s.date==='string'&&(!s.results||s.log.length>=MAIN)&&list(s.pins)&&list(s.batch)&&
      (s.target===null||(valid(s.target)&&s.batchStart>=MAIN&&s.batch[s.log.length-s.batchStart]===s.target))){
     // Preserve already displayed pairs across append-only catalog releases.
     if(!Array.isArray(s.draws)){
       s.draws=Array(s.frozen||0).fill(53)
     }
     if(s.edition!==tracks.length){
       const until=Math.min(12,s.log.length+1)
       while(s.draws.length<until)s.draws.push(s.edition||53)
       s.edition=tracks.length
     }
     if(!Number.isInteger(s.guaranteedFrom)){
       s.guaranteedFrom=s.log.length?Math.min(s.log.length+1,12):0
       if(!s.log.length)s.draws=[]
     }
     // Keep the current pair and make undo reproduce pre-update draws.
     if(!Number.isInteger(s.popularFrom))s.popularFrom=s.log.length?Math.min(s.log.length+1,12):0
     return s
   }
   const next=fresh()
   // A 24-round bracket cannot resume inside the new draw. Retain its
   // original save and prefer previously unseen titles in the first draw.
   for(const size of [35,33,32]){
     const old=JSON.parse(localStorage.getItem('aircans:personal:play1:'+tracks.slice(0,size).map(t=>t.title).join('|')))
     if(!old?.log?.length)continue
     const used=new Set(old.log.flatMap(g=>[g.a,g.b]))
     next.carry=tracks.map((_,i)=>i).filter(i=>!used.has(i))
     next.fx=old.fx!==false
     next.name=typeof old.name==='string'?old.name:''
     break
   }
   return next
 }catch{}
 return fresh()
}
const oldPools=new Map()
function drawPool(){
 const size=state.draws?.[state.log.length]
 if(!size||size>=tracks.length||size<24)return tracks
 if(!oldPools.has(size))oldPools.set(size,tracks.slice(0,size))
 return oldPools.get(size)
}
function preview(i,view=current){
 const song=tracks[i]
 if(!song.previousClip||view.done||!(view.rows[i]?.games%2))return song
 return {...song,...song.previousClip}
}
let state=getGame(),current,locked=false,toastTimer=0,coverImgs={},token=0;
function message(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2100)}
function smallCover(i){return tracks[i].thumb||tracks[i].cover}
function cardCover(i){return tracks[i].labelArt||tracks[i].cover}
function imageFor(key,priority='auto'){
 if(!coverImgs[key]){
   const pic=new Image()
   pic.fetchPriority=priority
   pic.decoding='async'
   pic.onerror=()=>{if(coverImgs[key]===pic)delete coverImgs[key]}
   pic.src=src(key)
   coverImgs[key]=pic
 }
 return coverImgs[key]
}
function cover(i,hero=false){
 const t=tracks[i]
 return imageFor(hero?t.hd||t.cover:smallCover(i),hero?'high':'auto')
}
function getColor(id,side){
 // Keep the covers true to their source. Vary the blue light with each draw.
 const light=$$('.aura')[side],blues=['#14345b','#0a4169','#113763','#123756','#142f5d','#0c3957']
 light.style.setProperty('--color',blues[(id+side*2)%blues.length])
}
const fx={}
function effect(key){
 if(!fx[key])fx[key]=new Audio(src('media/'+key+'.wav'))
 return fx[key]
}
const saveData=!!navigator.connection?.saveData
window.addEventListener('load',()=>{
 if(state.fx&&!saveData&&!state.results){
   effect('pick').preload='auto'
   effect('tap').preload='auto'
 }
},{once:true})
function sound(type,rate=1,vol=.42){
 if(!state.fx)return;
 const a=effect(type);a.currentTime=0;a.volume=vol;a.playbackRate=rate;a.preservesPitch=false;a.play().catch(()=>{})
}
// The foreground pair goes first. Keep compressed clips rather than decoded
// PCM. A warm-up is never a play event. Use the browser cache if storage is off.
const clips=(()=>{
 const songs=tracks.flatMap(t=>t.previousClip?[t,t.previousClip]:[t])
 const files=[...new Set(songs.map(s=>s.src))]
 const pool=new Map(),running=new Map(),attempts=new Map(),waiting=new Map()
 const slow=saveData||/2g/.test(navigator.connection?.effectiveType||'')
 let focus=[],queue=[],blocked=false
 const available=()=>!document.hidden&&navigator.onLine!==false
 const canWarm=/^https?:$/.test(location.protocol)&&typeof fetch==='function'&&
    typeof URL!=='undefined'&&URL.createObjectURL&&typeof AbortController==='function'&&!window.LOCAL_FILES
 // Paths in this release are immutable. If a clip is replaced, give it a new path.
 let disk
 try{if(canWarm&&window.caches)disk=window.caches.open('aircans:previews:1').catch(()=>null)}catch{}
 async function retrieve(key,urgent,signal){
   let store,hit
   const url=src(key)
   if(disk){
     try{
       hit=await Promise.race([
         disk.then(cache=>{store=cache;return cache?.match(url)}),
         new Promise(resolve=>setTimeout(resolve,120))
       ])
     }catch{}
   }
   if(signal.aborted)return
   const r=hit||await fetch(url,{signal,cache:'force-cache',priority:urgent?'high':'low'})
   if(r.status!==200||/text\/|html/i.test(r.headers.get('content-type')||''))throw Error('media response')
   const blob=await r.blob()
   if(signal.aborted||blob.size<1024)return
   const mime=key.endsWith('.mp3')?'audio/mpeg':'audio/mp4'
   const data=blob.type===mime?blob:blob.slice(0,blob.size,mime)
   pool.set(key,URL.createObjectURL(data))
   if(!hit&&store)store.put(url,new Response(data)).catch(()=>{})
   const ready=waiting.get(key)
   if(ready){waiting.delete(key);ready(pool.get(key))}
 }
 function download(key,urgent){
   const control=new AbortController()
   running.set(key,control)
   const stop=setTimeout(()=>control.abort(),20000)
   attempts.set(key,(attempts.get(key)||0)+1)
   retrieve(key,urgent,control.signal).catch(()=>{}).finally(()=>{
      clearTimeout(stop);running.delete(key)
      if(!pool.has(key)&&attempts.get(key)<2){
        if(focus.includes(key))queue.unshift(key);else queue.push(key)
      }
      pump()
   })
 }
 function pump(){
   if(!canWarm||document.hidden)return
   const limit=slow?1:2
   while(running.size<limit&&queue.length){
     const key=queue[0],urgent=focus.includes(key)
     if(!urgent&&(blocked||focus.some(f=>running.has(f))))return
     queue.shift()
     if(!pool.has(key)&&!running.has(key)&&(attempts.get(key)||0)<2)download(key,urgent)
   }
 }
 function prioritize(view){
   if(!canWarm)return
   const ids=view.done?view.rank.slice(0,5):autoOrder(view)
   focus=ids.map(id=>preview(id,view).src)
   // Interrupt only unrelated transfers if the new pair needs those slots.
   const need=focus.filter(key=>!pool.has(key)&&!running.has(key)).length
   let slots=need+running.size-(slow?1:2)
   for(const [key,job] of running){
     if(slots<=0)break
     if(!focus.includes(key)&&!job.signal.aborted){
       attempts.set(key,0);job.abort();slots--
     }
   }
   queue=[...new Set([...focus,...queue,...files])].filter(key=>!pool.has(key)&&!running.has(key)&&(attempts.get(key)||0)<2)
   pump()
 }
 function resume(){
   if(!canWarm||!available()||!current)return
   for(const key of files)if(!pool.has(key)&&!running.has(key))attempts.delete(key)
   prioritize(current)
 }
 window.addEventListener('online',resume)
 window.addEventListener('pageshow',e=>{if(e.persisted)resume()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()})
 return {prioritize,source:key=>pool.get(key)||src(key),
   onReady:(key,fn)=>{waiting.clear();waiting.set(key,fn)},
   busy:value=>{blocked=value;if(!value){waiting.clear();pump()}}}
})()
let audio=new Audio(),active=null,raf=0,playSeq=0,queue=[],context,node,vol,watch=0
audio.preload='auto'
audio.setAttribute('playsinline','')
audio.setAttribute('webkit-playsinline','')
audio.setAttribute('x5-playsinline','')
const inWeChat=/MicroMessenger/i.test(navigator.userAgent||'')
function unlock(){
 // Keep WeChat on the same native player for taps, relays and retries.
 if(inWeChat||(!window.AudioContext&&!window.webkitAudioContext))return
 try{
   if(!context){
     context=new (window.AudioContext||window.webkitAudioContext)()
     vol=context.createGain();node=context.createMediaElementSource(audio);node.connect(vol);vol.connect(context.destination)
   }
   if(context.state==='suspended'||context.state==='interrupted')context.resume().catch(()=>{})
 }catch{vol=null}
}
function level(v){
 if(vol)vol.gain.setTargetAtTime(v,context.currentTime,.012)
 else try{audio.volume=Math.max(0,Math.min(v,1))}catch{}
}
function showSound(){
 $('#sound').innerHTML=icon(state.fx?'on':'off')+'<span>'+(state.fx?'音效开':'音效关')+'</span>';
 $('#sound').setAttribute('aria-pressed',String(state.fx));$('#sound').setAttribute('aria-label',state.fx?'关闭音效':'开启音效')
 $('#auto').setAttribute('aria-pressed',String(state.auto))
}
const verseBox=$('#verses'),lines=$('#lines')
function clearLines(){
 verseBox.classList.remove('active')
 lines.style.transform=''
 lines.replaceChildren()
}
function startLines(song){
 const cues=song.lyrics
 const nodes=cues.map(([,str])=>{
   const item=document.createElement('span')
   item.textContent=str
   const units=Array.from(str).reduce((z,ch)=>z+(ch.charCodeAt(0)<128?.55:1),0);item.style.maxWidth='100%';item.style.fontSize='min(clamp(13px,4.45vw,19px),'+(89/Math.max(units,1)).toFixed(2)+'vw,calc(var(--row) * .76))'
   item.setAttribute('aria-hidden','true')
   return item
 })
 lines.replaceChildren(...nodes)
 $('#lineWindow').setAttribute('aria-label','《'+song.title+'》试听歌词')
 let last=-1
 return function follow(time){
   let index=0
   // Use the media clock. Compensate for the short upward movement.
   const now=time+(reduced.matches?0:.085)
   while(index+1<cues.length&&cues[index+1][0]<=now)index++
   if(last===index)return
   lines.style.transitionDuration=last>=0&&index===last+1?'185ms':'0ms'
   nodes.forEach((node,j)=>{
      const visible=j===index||j===index+1
      node.className=j===index?'now':j===index+1?'upcoming':''
      node.setAttribute('aria-hidden',String(!visible))
   })
   lines.style.transform='translate3d(0,calc(var(--row) * '+(-index)+'),0)'
   if(last<0)verseBox.classList.add('active')
   last=index
 }
}

function idleUI(){
 clearLines()
 for(const el of $$('.playing')){
  el.classList.remove('playing')
  const btn=el.querySelector('[data-play]'); if(!btn)continue
  btn.setAttribute('aria-busy','false');const song=preview(+btn.dataset.play);btn.querySelector('.listen').innerHTML=icon('play');btn.setAttribute('aria-label','试听《'+song.title+'》')
  const time=btn.querySelector('.time');if(time)time.textContent=clock(song.duration)
  for(const b of btn.querySelectorAll('.lit'))b.classList.remove('lit')
 }
}
function silence(wipe=true){
 playSeq++;clearTimeout(watch);cancelAnimationFrame(raf)
 audio.onended=audio.onerror=audio.onplaying=audio.onwaiting=audio.onstalled=audio.onloadedmetadata=null
 audio.pause();active=null;if(wipe)queue=[]
 idleUI();clips.busy(false)
}
function play(i,seq=false){
 if(locked)return
 unlock()
 if(active===i&&!seq&&!audio.paused){silence();return}
 silence(!seq)
 const button=$('[data-play="'+i+'"]');if(!button)return
 const song=preview(i),my=playSeq,wrap=button.closest('.deck,.listItem,.champion')
 const bars=Array.from(button.querySelectorAll('.wave i')),sub=button.querySelector('.time')
 const length=song.duration,listen=button.querySelector('.listen')
 const sync=!current.done&&!$('#sheet').open&&song.lyrics?.length?startLines(song):null
 let attempt=0,heard=false,started=false,progress=0,stamp=0,waiting=false
 active=i;wrap.classList.add('playing')
 const next=()=>{if(my!==playSeq)return;silence(false);if(queue.length)play(queue.shift(),true)}
 function buffering(flag){
   if(waiting===flag)return
   waiting=flag;clips.busy(flag)
   button.setAttribute('aria-busy',String(flag))
   button.setAttribute('aria-label',(flag?'正在加载，点按取消':'暂停')+'《'+song.title+'》')
   listen.innerHTML=flag?'<i class="spinLoad" aria-hidden="true"></i>':icon('pause')
   if(sub)sub.textContent=flag?'加载中':clock(length-audio.currentTime)
 }
 function draw(){
   if(my!==playSeq)return
   const t=audio.currentTime
   if(t>=length){next();return}
   if(t>progress+.001){
     progress=t;stamp=performance.now()
     if(waiting)buffering(false)
     if(!heard){heard=true;heardPlay(i,seq)}
   }
   if(t>=2&&!state.heard.includes(i)){state.heard.push(i);save()}
   if(sync&&heard)sync(t)
   // New previews include the fade in their audio (including backup files).
   // Leave their tails alone. Apply a gain envelope only to legacy clips.
   if(!song.bakedFade&&t>0){
     const tail=Math.max(0,Math.min(1,(length-t)/1.15))
     level(song.gain*Math.min(t/.06,tail*tail*(3-2*tail)))
   }
   if(sub&&!waiting)sub.textContent=clock(length-t)
   const p=t/length;bars.forEach((b,k)=>b.classList.toggle('lit',k/bars.length<=p))
   raf=requestAnimationFrame(draw)
 }
 function begin(url,resume=0){
   const turn=++attempt
   const valid=()=>my===playSeq&&turn===attempt
   clearTimeout(watch);cancelAnimationFrame(raf)
   started=false;progress=resume;stamp=performance.now()
   audio.onended=audio.onerror=audio.onplaying=audio.onwaiting=audio.onstalled=audio.onloadedmetadata=null
   audio.pause();buffering(true)
   function fail(err){
     if(!valid())return
     const denied=err?.name==='NotAllowedError'
     if(!denied&&turn<3&&!document.hidden&&navigator.onLine!==false){
       const cached=clips.source(song.src),direct=src(song.src)
       const backup=song.backup?src(song.backup):direct
       // A completed download can take over if streaming was slow. Also
       // tolerate clients that reject blob URLs or one of the audio formats.
       const replacement=turn===1&&cached!==url?cached:turn===1&&url!==direct?direct:
         backup!==url?backup:direct.startsWith('data:')?direct:direct+'?retry='+turn
       if(sub)sub.textContent='重试中'
       begin(replacement,heard?Math.min(progress,length-.05):0);return
     }
     silence()
     message(denied?'请点播放键开始试听':navigator.onLine===false?'网络已断开，请联网后重试':'音频加载失败，点播放键重试')
   }
   function onStart(){
     if(!valid()||started)return
     started=true
     draw()
   }
   function check(){
     if(!valid())return
     const elapsed=performance.now()-stamp
     if(elapsed>(turn===1?3000:4200)){fail();return}
     if(elapsed>600)buffering(true)
     watch=setTimeout(check,400)
   }
   audio.onplaying=onStart
   audio.onended=()=>{if(valid())next()}
   audio.onerror=()=>{if(valid()&&audio.error)fail(audio.error)}
   audio.onwaiting=audio.onstalled=()=>{if(valid()&&audio.readyState<3)buffering(true)}
   try{
     if(turn<3&&!url.startsWith('blob:')&&!heard){
       // The user tapped before the prefetch finished. Native streaming starts
       // now. Use the full local file if the stream is still waiting for data.
       clips.onReady(song.src,local=>{
         if(valid()&&!heard&&audio.readyState<2&&audio.currentTime===0)begin(local)
       })
     }
     audio.src=url
     if(resume>0){
       const seek=()=>{if(valid()){try{audio.currentTime=resume}catch{progress=0}}}
       if(audio.readyState>=1)seek();else audio.onloadedmetadata=seek
     }
     level(song.gain)
     watch=setTimeout(check,400)
     // Keep play() synchronous with the touch, even if warm-up hasn't finished.
     const request=audio.play()
     if(request?.then)request.then(onStart,fail)
   }catch(err){fail(err)}
 }
 begin(clips.source(song.src))
}
function autoOrder(view){
 let [a,b]=state.log.length%2?[view.b,view.a]:[view.a,view.b]
 if(state.heard.includes(a)&&!state.heard.includes(b))[a,b]=[b,a]
 return [a,b]
}
function autoStart(){
 if(current.done||!state.auto||document.hidden||$('#sheet').open)return
 const [a,b]=autoOrder(current)
 queue=[b];play(a,true)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
window.addEventListener('pagehide',()=>silence())
function player(i,small=false){
 const s=preview(i)
 return '<button class="'+(small?'listPlay':'preview')+'" data-play="'+i+'" aria-label="试听《'+s.title+'》"><span class="listen">'+icon('play')+'</span>'+(small?'':'<span class="wave" aria-hidden="true">'+s.bars.map(h=>'<i style="height:'+h+'px"></i>').join('')+'</span><span class="time">'+clock(s.duration)+'</span>')+'</button>'
}
function art(i){
 const song=tracks[i]
 if(song.discOnly){
  const pic=src(cardCover(i))
  return '<span class="jacket out"><span class="disc"><span class="vinyl"><i class="rims"></i><img fetchpriority="high" decoding="async" class="labelArt" alt="'+song.album+'原封面" src="'+pic+'" draggable="false"></span></span><span class="sleeve"><span class="check">'+icon('tick')+'</span></span></span>'
 }
 return '<span class="jacket"><span class="disc"><span class="vinyl"><i class="rims"></i></span></span><span class="sleeve"><img fetchpriority="high" decoding="async" alt="'+tracks[i].album+'原封面" src="'+src(cardCover(i))+'" draggable="false"><span class="check">'+icon('tick')+'</span></span></span>'
}
function card(i,side){
 const s=tracks[i]
 return '<article class="deck '+side+'"><button class="choice" data-pick="'+i+'" aria-label="选择《'+s.title+'》">'+art(i)+'<span class="titleline"><strong style="--len:'+Array.from(s.title).length+'">'+s.title+'</strong><span class="artist">'+s.artist+'</span></span></button>'+player(i)+'</article>'
}
const vs=`<div class="versus" aria-hidden="true">
 <svg viewBox="0 0 116 82" focusable="false">
  <defs>
   <linearGradient id="vsIce" x1="0" y1="0" x2=".18" y2="1">
    <stop stop-color="#ffffff"/><stop offset=".5" stop-color="#e5f3ff"/><stop offset="1" stop-color="#8cb9de"/>
   </linearGradient>
   <linearGradient id="vsCut" x1="0" y1="1" x2="0" y2="0">
    <stop stop-color="#3597ff"/><stop offset=".56" stop-color="#a2ecff"/><stop offset="1" stop-color="#459aff"/>
   </linearGradient>
  </defs>
  <path class="vsV" fill="url(#vsIce)" d="M2 17H16.8L21 50.3 40.6 17H56L25.9 65H10.2Z"/>
  <path class="vsS" fill="url(#vsIce)" d="M114 22.2 106.8 31.5Q99.8 26 91 26C85.9 26 83 28.1 83 30.8C83 33.7 86.2 34.6 93.2 36.5C102.5 39 108.1 42.7 108.1 50.2C108.1 60.9 98.6 66.3 84.7 66.3C74.3 66.3 65.7 63.5 59 57.6L66.9 48.6Q75.4 55.7 85.4 55.7C90.6 55.7 93.9 54.3 93.9 51.3C93.9 48.9 91.1 47.9 83.4 45.7C74.8 43.3 69 39.9 69 32C69 21.4 78.3 15.7 92.3 15.7Q105.6 15.7 114 22.2Z"/>
  <path class="vsCut" fill="url(#vsCut)" d="M75 1 57.8 44 35 81 52.3 38Z"/>
 </svg>
</div>`
function fitTitles(){
 for(const el of $$('.titleline strong')){
   el.style.fontSize=''
   let sz=parseFloat(getComputedStyle(el).fontSize)
   const range=document.createRange?.()
   range?.selectNodeContents(el)
   while(sz>12&&(el.scrollWidth>el.clientWidth||range&&range.getBoundingClientRect().width>el.clientWidth-.8)){
     el.style.fontSize=(--sz)+'px'
   }
 }
}
window.addEventListener('resize',fitTitles)
const firstTitle=$('#headline').innerHTML

function nextView(){return state.results?{done:true,...AirMatch.standings(tracks.length,state.log,state.seed)}:AirMatch.round(drawPool(),state.seed,state.log,state.target,state.carry,state.guaranteedFrom,state.popularFrom)}
function render(autoplay=false,prepared=null){
 silence();token++;locked=false;showSound()
 current=prepared||nextView()
 const c=current
 if(!c.done&&c.rows.length<tracks.length)c.rows=AirMatch.standings(tracks.length,state.log,state.seed).rows
 if(!c.done&&state.target!==null){c.number=state.log.length-state.batchStart+1;c.total=state.batch.length;c.label='提名加赛'}
 else if(!c.done&&state.log.length>=MAIN){
   const prev=state.log.map(g=>!!g.checkpoint).lastIndexOf(true)
   c.number=state.log.length-prev;c.total=10
 }
 $('#arena').hidden=!!c.done;$('#result').hidden=!c.done
 if(c.done){endClock();trial=null;$('#board').innerHTML='';displayResult();clips.prioritize(c);return}
 $('#result').innerHTML='';$('#board').classList.remove('busy')
 $('#headline').textContent=state.target!==null?'谁是你的第一？':state.log.length===MAIN-1?'最后一首，你选谁？':firstTitle
 $('#n').textContent=pad(c.number);$('#total').textContent=pad(c.total)
 $('.tally').hidden=$('#progress').hidden=false;$('#progress').innerHTML=Array.from({length:c.total},(_,j)=>'<i class="'+(j===c.number-1?'now':j<c.number-1?'past':'')+'"></i>').join('')
 if(c.number===c.total&&state.fx&&!saveData)effect('win').preload='auto'
 $('#stage').textContent=c.label;$('#progress').classList.toggle('lots',c.total>20)
 $('#undoBtn').disabled=!state.log.length
 $('#wish').hidden=state.log.length>=MAIN
 wishCount()
 $('#seeRank').hidden=state.log.length<MAIN
 $('#undoBtn').hidden=false
 $('#undoBtn').disabled=!state.log.length||(state.target!==null&&state.log.length===state.batchStart)
 $('#seeRank').textContent=state.target!==null?'结束加赛':'看榜单'
 $('#actions').classList.toggle('extended',state.log.length>=MAIN)
 $('.hint').textContent=state.target!==null?'胜者登上榜首':state.log.length===MAIN-1?(state.pins.length?'选出榜首，接着加赛':'最后一选，揭晓 SONG CUP 冠军'):c.number===c.total?'再选一次，更新 SONG CUP 排名':'点封面选歌，点播放试听'
 $('#board').innerHTML=card(c.a,'left')+vs+card(c.b,'right')
 getColor(c.a,0);getColor(c.b,1);fitTitles()
 $('#announce').textContent='第'+(state.log.length+1)+'场，'+tracks[c.a].title+'，对阵，'+tracks[c.b].title
 startTrial();clips.prioritize(c);if(autoplay)autoStart()
}
let particles=[],pf;
function burst(x,y,count,win=false){
 if(reduced.matches)return
 const cv=$('#bursts'),d=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight
 cv.width=w*d;cv.height=h*d
 const ctx=cv.getContext('2d');ctx.scale(d,d)
 let colors=['#58b7ff','#d4f1f7','#427cfa','#8eb9d4','#bff0ff']
 for(let i=0;i<count;i++){
   let a=Math.random()*Math.PI*2,k=3+Math.random()*9
   particles.push({x:win?Math.random()*w:x,y:win?-Math.random()*h*.25:y,vx:win?Math.random()*5-2.5:Math.cos(a)*k,vy:win?Math.random()*4:Math.sin(a)*k-3,life:1,color:colors[i%5],s:Math.random()*6+2,r:a})
 }
 cancelAnimationFrame(pf);let start=performance.now()
 function frame(now){
  const dt=Math.min(2,(now-start)/16.667);start=now;ctx.clearRect(0,0,w,h)
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(win?.085:.27)*dt;p.r+=.11*dt;p.life-=(win?.0075:.03)*dt
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.color;ctx.globalAlpha=Math.max(0,p.life);ctx.fillRect(0,0,p.s,win?4:2.4);ctx.restore()}
  particles=particles.filter(p=>p.life>0&&p.y<h+60);if(particles.length)pf=requestAnimationFrame(frame)
 }pf=requestAnimationFrame(frame)
}
function choose(i,method='tap'){
 if(locked||current.done||![current.a,current.b].includes(i)||$('#sheet').open)return
 unlock();silence();locked=true
 let win=$('[data-pick="'+i+'"]').closest('.deck'),rect=win.querySelector('.jacket').getBoundingClientRect()
 $('#board').classList.add('busy');win.classList.add('won');$('.deck:not(.won)').classList.add('lost')

 const bonus=state.target!==null
 const checkpoint=current.number===current.total
 state.log.push({a:current.a,b:current.b,w:i,label:current.label,why:current.why,target:state.target,event:recordPick(i,method),checkpoint,
   ...(bonus?{batch:state.batch.slice(),batchStart:state.batchStart}:{}),...(state.log.length===MAIN-1?{pins:state.pins.slice()}: {})})
 state.target=bonus&&!checkpoint?state.batch[current.number]:null
 state.results=checkpoint
 if(checkpoint){
   state.date=today()
   record('result',{k:state.log.length,king:AirMatch.standings(tracks.length,state.log,state.seed).rank[0]})
   if(state.log.length===MAIN&&state.pins.length){
     beginBatch(state.pins)
     state.pins=[]
   }
 }
 save()
 sound('pick',i===current.a?.96:1.08,.58);burst(rect.x+rect.width/2,rect.y+rect.height/2,30)
 if(state.fx&&navigator.vibrate){try{navigator.vibrate(14)}catch{}}
 // Fetch only the confirmed next pair during the pick animation.
 const upcoming=nextView()
 const ids=upcoming.done?[upcoming.rank[0]]:[upcoming.a,upcoming.b]
 for(const id of ids)imageFor(cardCover(id),'high')
 clips.prioritize(upcoming)
 setTimeout(()=>{
   render(true,upcoming)
   if(state.results){window.scrollTo(0,0);sound('win',1,.8);burst(innerWidth/2,50,134,true)}
 },reduced.matches?105:370)
}
function today(){let d=new Date();return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
function undo(){
 if(locked||!state.log.length)return
 if(state.target!==null&&state.log.length===state.batchStart)return
 silence();const g=state.log.pop();record('undo',{ref:g.event,k:state.log.length+1,a:g.a,b:g.b,w:g.w,label:g.label});state.target=g.target??null;state.results=false;state.date=''
 state.batch=g.batch?.slice()||[];state.batchStart=g.batchStart||0
 if(g.pins)state.pins=g.pins.slice()
 save();render();sound('tap',.86,.52);window.scrollTo(0,0)
}
function beginBatch(picks,method='search'){
 state.batch=picks.slice();state.batchStart=state.log.length
 state.results=false;state.target=picks[0]
 picks.forEach((i,j)=>record('nominate',{i,k:state.batchStart+j+1,method}))
}
function resume(picks=null,method){
 if(locked||!state.results)return
 if($('#sheet').open)closeSheet()
 if(picks)beginBatch(picks,method)
 else{record('continue',{k:state.log.length});state.results=false;state.target=null;state.batch=[]}
 save();sound('tap',1.07);render(true);window.scrollTo(0,0)
}
$('#seeRank').onclick=()=>{
 if(locked||state.log.length<MAIN)return
 const already=state.log.at(-1).checkpoint
 state.results=true;state.date=today();state.target=null;state.log.at(-1).checkpoint=true;if(!already)record('result',{k:state.log.length,king:current.rank[0]});save();render();window.scrollTo(0,0)
}
$('#board').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)choose(+b.dataset.pick)})
document.addEventListener('click',e=>{let b=e.target.closest('[data-play]');if(b)play(+b.dataset.play)})
$('#undoBtn').onclick=undo;
function wishCount(){
 $('#wish').textContent=state.pins.length?'已提名 '+state.pins.length+'/3':'提名加赛'
}
$('#wish').onclick=()=>{if(!locked&&state.log.length<MAIN)nominate(true)}
$('#sound').onclick=()=>{state.fx=!state.fx;if(!state.fx)Object.values(fx).forEach(a=>a.pause());else sound('tap');save();showSound()}
$('#auto').onclick=()=>{if(locked)return;state.auto=!state.auto;save();showSound();if(state.auto){autoStart()}else silence()}
document.addEventListener('keydown',e=>{
 if(e.target?.matches?.('input,textarea,[contenteditable]')||locked||$('#sheet').open||e.repeat||e.metaKey||e.altKey||e.ctrlKey)return
 if(!current.done&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();choose(e.key==='ArrowLeft'?current.a:current.b,'keyboard')}
 if((e.key==='Backspace'||e.key==='z')&&state.log.length){e.preventDefault();undo()}
})
function openSheet(html,type='help'){
 endClock();silence();$('#sheet').className=type;$('#content').innerHTML=html;$('#sheet').showModal();document.body.classList.add('open');$('#sheet').scrollTop=0
}
function closeSheet(){$('#sheet').close()}
$('#closeBtn').onclick=closeSheet;$('#sheet').onclose=()=>{document.body.classList.remove('open');$('#content').replaceChildren();runClock()}
$('#sheet').onclick=e=>{if(e.target===$('#sheet'))closeSheet()}
function again(){
 openSheet('<h2 id="sheetTitle">重新开始？</h2><p>开始新一局会清空本局进度，已保存的海报不受影响。</p><div class="ctaRow"><button id="stay" class="smallBtn">取消</button><button id="fresh" class="bigBtn">重新开始</button></div>')
 $('#stay').onclick=closeSheet
 $('#fresh').onclick=()=>{
   closeSheet()
   const used=new Set(state.log.flatMap(g=>[g.a,g.b]))
   const carry=tracks.map((_,i)=>i).filter(i=>!used.has(i))
   record('restart');state={...fresh(),carry,fx:state.fx,auto:state.auto,name:state.name}
   save();render();window.scrollTo(0,0);sound('tap')
 }
}
$('#helpBtn').setAttribute('aria-label','玩法说明')
$('#helpBtn').onclick=()=>{
 if(locked)return
 openSheet('<div class="eyebrow">SONG CUP / 1 ON 1</div><h2 id="sheetTitle">选你更喜欢的那首</h2><p>点播放键听片段，点封面选歌。打开「自动试听」后，两首歌会依次播放，随时可以切歌或投票。</p><div class="phases"><div><b>01–12</b>每场遇见两首歌</div><div><b>13–24</b>换个对手，输过的也返场</div><div><b>25–32</b>选出你的第一名</div></div><h3>没遇到心选歌曲？</h3><p>点「提名加赛」，一次最多选 3 首。主赛结束后，按提名顺序挑战榜首。出榜后也能继续提名。</p><h3>选错了？</h3><p>点「撤回上一场」就能重选。电脑上可用左右键选歌，按 Z 撤回。音效开关只控制操作提示音。</p><p>'+(persist?'进度和对战记录保存在本机。':'当前浏览器无法保存进度，请在本页完成。')+'</p><div class="feedbackSetting"><h3>匿名反馈</h3><button id="feedbackToggle" type="button" role="switch" aria-label="匿名回传选歌与试听" aria-describedby="feedbackDetails" hidden></button></div><p id="feedbackDetails">匿名上传选歌、试听等记录，帮助改进推荐，可随时关闭。</p><div class="ctaRow">'+(state.log.length&&!current.done?'<button id="restart" class="smallBtn">重新开始</button>':'')+'<button id="back" class="bigBtn">知道了</button></div>')
 window.syncFeedbackSetting?.()
 $('#back').onclick=closeSheet;if($('#restart'))$('#restart').onclick=()=>{$('#sheet').addEventListener('close',again,{once:true});closeSheet()}
}
let posterModule
function loadPoster(){
 if(typeof window.showPoster==='function')return Promise.resolve()
 if(!posterModule)posterModule=new Promise((ok,fail)=>{
   const script=document.createElement('script')
   script.src='poster.js?v=p77-4'
   script.onload=ok
   script.onerror=()=>{posterModule=null;script.remove();fail(Error('poster unavailable'))}
   document.head.appendChild(script)
 })
 return posterModule
}
async function openPoster(){
 const button=$('#posterBtn'),stamp=token
 if(button.disabled)return
 button.disabled=true
 try{
   await loadPoster()
   if(stamp===token&&current.done&&!$('#sheet').open)await window.showPoster()
 }catch{message('海报加载失败，请再试一次')}
 finally{button.disabled=false}
}
function displayResult(){
 const {rank,rows}=current,top=rank[0],s=tracks[top],stats=rows[top],count=state.log.length
 const last=state.log.at(-1),previous=state.log.slice(0,-1).map(g=>g.checkpoint).lastIndexOf(true)+1;const before=count<=MAIN?null:AirMatch.standings(tracks.length,state.log.slice(0,previous),state.seed)
 const toGo=10
 getColor(top,0);getColor(top,1)
 const mini=(i,k)=>{
    const isNew=before&&!before.rows[i].games,change=before?before.rows[i].pos-k:0
    const tag=isNew?'<span class="move rise">新</span>':change?'<span class="move '+(change>0?'rise':'')+'">'+(change>0?'↑':'↓')+Math.abs(change)+'</span>':''
    return '<div class="listItem"><b>'+pad(k+1)+'</b><img alt="" src="'+src(smallCover(i))+'"><div><strong>'+tracks[i].title+tag+'</strong><small>'+tracks[i].album+'</small></div><div class="listTools">'+(k===0?'':player(i,true))+'<a target="_blank" rel="noopener noreferrer" href="'+tracks[i].link+'">'+(!tracks[i].link.includes('aircans.top')?'听全曲':'去曲库')+'</a></div></div>'
 }
 const note=last.target!=null&&count-previous>1?'加赛 '+(count-previous)+' 首，榜首已定。':last.target!=null?'《'+tracks[last.target].title+'》'+(!before.rows[last.target].games?'首次上榜，第 '+(rows[last.target].pos+1)+' 名。':before.rows[last.target].pos===rows[last.target].pos?'仍在第 '+(rows[last.target].pos+1)+' 名。':'从第 '+(before.rows[last.target].pos+1)+' 名到第 '+(rows[last.target].pos+1)+' 名。'):before?(before.rank[0]!==top?'《'+s.title+'》新登榜首。':'《'+s.title+'》守住了第一。'):('《'+s.title+'》是你的第一。')
 $('#result').innerHTML='<section class="resultMain"><div class="champion"><div class="eyebrow">MY NO. 1</div><h2>我的本命曲</h2>'+art(top)+'<h3>'+s.title+'</h3><p>'+s.artist+'</p>'+player(top)+'</div><div class="recap"><h2 class="cupTitle"><img src="assets/cup-rec.svg" width="452" height="146" alt="SONG CUP · RUMBLE IN THE AIR"><img src="assets/cup-tag.svg" width="272" height="97" alt="TOP 5"></h2><p>'+count+' 次选择 · '+note+'</p><div class="toplist">'+rank.slice(0,5).map(mini).join('')+'</div><div class="resultButtons"><button id="posterBtn" class="bigBtn">'+icon('camera')+'生成海报</button><button id="extend" class="smallBtn">再选 '+toGo+' 场</button></div><button id="nominate"><span>没遇到自己的心选歌曲？</span><b>提名加赛 ›</b></button><div class="lower"><button id="history">完整排名</button><button id="lastVote">撤回上一场</button><button id="again">重新开始</button></div></div></section>'
 if(!saveData)loadPoster().catch(()=>{})
 $('#posterBtn').onclick=openPoster;$('#lastVote').onclick=undo;$('#again').onclick=again;$('#extend').onclick=()=>resume()
 $('#nominate').onclick=()=>nominate(false);$('#history').onclick=review
 $('#announce').textContent='艾热AIR SONG CUP 第一名，'+s.title
}
// Compare normalised titles. A partial match is offered, never selected silently.
function keyFor(s){
 return String(s).normalize('NFKC').toLowerCase().replace(/\s*[(（](live|现场版|现场)[)）]\s*$/gi,'').replace(/[《》〈〉「」『』【】()，,·.\-_!！'’"“”\s]/g,'').replace(/live$|现场版$/,'')
}
function songMatches(input){
 const value=keyFor(input)
 const aliases=[['超级电脑','cjdn'],['时空对讲机','skdjj'],['真空地带','zkdd'],['月亮','yl'],['水泥墙','snq'],['天破了个窟窿','tplgkl','天破了个窟隆'],['城市的嘴脸','csdzl'],['耶','ye'],['天际线','tjx'],['因为你','ywn','becauseofyou'],['走喂','zw'],['齐天','qt','qitian'],['坐标','zb','zuobiao'],['哀人i','哀人','aireni','airen']]
 const source=tracks.map((s,i)=>({i,names:[keyFor(s.title),...(aliases[i]||[]),...(s.aliases||[]).map(keyFor)]}))
 const exact=source.filter(x=>x.names.includes(value)).map(x=>x.i)
 const matches=source.filter(x=>!value||x.names.some(q=>q.includes(value))).map(x=>x.i)
 return {value,exact,matches:[...exact,...matches.filter(i=>!exact.includes(i))]}
}
function nominate(inPlay=false){
 const chosen=inPlay?state.pins.slice():[]
 openSheet('<div class="eyebrow">ENCORE / <span id="nomCount"></span></div><h2 id="sheetTitle">提名心选歌曲</h2><p>'+(inPlay?'先选好，32 场结束后自动加赛。':'按选歌顺序，依次挑战当前榜首。')+'最多 3 首。</p><form id="findSong"><label class="searchbar">'+icon('search')+'<input id="query" type="search" enterkeyhint="search" placeholder="搜歌名或拼音首字母" autocomplete="off" aria-label="搜索歌曲" maxlength="60"></label></form><div id="selections"></div><div id="matchesHint" role="status"></div><div id="pool"></div><button type="button" class="bigBtn" id="matchBtn" disabled></button>','nominate')
 const input=$('#query'),out=$('#pool'),hint=$('#matchesHint'),button=$('#matchBtn'),tray=$('#selections')
 let composing=false,started=false
 function find(reset=true){
   const {value,exact,matches}=songMatches(input.value),full=chosen.length>=MAX_PICKS
   if(!value)matches.sort((a,b)=>Number(!!current.rows[a].games)-Number(!!current.rows[b].games))
   const pos=out.scrollTop
   $('#nomCount').textContent=chosen.length+' / '+MAX_PICKS
   tray.innerHTML=chosen.map(i=>'<button type="button" data-drop="'+i+'" aria-label="移除《'+esc(tracks[i].title)+'》"><span>'+esc(tracks[i].title)+'</span>'+icon('close')+'</button>').join('')
   button.disabled=!chosen.length&&!(inPlay&&state.pins.length)
   button.textContent=chosen.length?(inPlay?'保存提名':'开始加赛')+' · '+chosen.length+' 首':inPlay&&state.pins.length?'清空提名':'请选择歌曲'
   hint.textContent=full?'已选满 3 首，点上方歌名可移除':!value?'全部 '+tracks.length+' 首 · 未出场的歌优先':!matches.length?'暂时没有这首歌，试试其他关键词':exact.length?'找到了，点歌曲加入提名':'找到 '+matches.length+' 首'
   out.innerHTML=matches.length?matches.map(i=>{
     const selected=chosen.includes(i),played=current.rows[i].games
     return '<button class="candidate" type="button" data-ask="'+i+'" aria-pressed="'+selected+'" '+(full&&!selected?'disabled':'')+'><img loading="lazy" decoding="async" width="44" height="44" src="'+src(smallCover(i))+'" alt=""><span><b>'+esc(tracks[i].title)+'</b><small>'+(!played?'未出场 · ':!inPlay&&current.rank[0]===i?'当前榜首 · ':'')+esc(tracks[i].artist)+'</small></span><em>'+(selected?icon('tick'):'＋')+'</em></button>'
   }).join(''):'<button id="allSongs" type="button" class="smallBtn">查看全部歌曲</button>'
   out.scrollTop=reset?0:pos
   if(!matches.length)$('#allSongs').onclick=()=>{input.value='';find();input.focus()}
 }
 function toggle(i){
   if(started||locked||!tracks[i])return
   const at=chosen.indexOf(i)
   if(at>=0)chosen.splice(at,1)
   else if(chosen.length<MAX_PICKS)chosen.push(i)
   else return
   const reset=at<0&&!!input.value
   if(reset)input.value=''
   input.blur?.();find(reset);sound('tap',at<0?1.1:.92)
 }
 input.addEventListener('compositionstart',()=>{composing=true})
 input.addEventListener('compositionend',()=>{composing=false;find()})
 input.oninput=()=>{if(!composing)find()}
 $('#findSong').onsubmit=e=>{
   e.preventDefault();if(composing)return
   const {value,exact,matches}=songMatches(input.value)
   const i=exact.length===1?exact[0]:value&&matches.length===1?matches[0]:null
   if(i!==null&&!chosen.includes(i))toggle(i)
   else if(!matches.length)record('nominate_miss')
 }
 out.onclick=e=>{const b=e.target.closest('[data-ask]');if(b)toggle(+b.dataset.ask)}
 tray.onclick=e=>{const b=e.target.closest('[data-drop]');if(b)toggle(+b.dataset.drop)}
 button.onclick=()=>{
   if(started||locked||button.disabled)return
   started=true
   if(inPlay){
     state.pins=chosen.slice();save();wishCount();closeSheet()
     message(chosen.length?'已提名 '+chosen.length+' 首，主赛后加赛':'已清空提名')
   }else resume(chosen)
 }
 input.value='';find()
}
function review(){
 openSheet('<div class="eyebrow">SONG CUP / FULL RANKING</div><h2 id="sheetTitle">我的完整排名</h2><p>已出场 '+current.rank.length+' 首。想再比一次，点歌名旁的「加赛」。</p><div id="whole">'+current.rank.map((i,j)=>'<div class="listItem"><b>'+pad(j+1)+'</b><img loading="lazy" decoding="async" src="'+src(smallCover(i))+'" alt=""><div><strong>'+tracks[i].title+'</strong><small>'+tracks[i].artist+'</small></div><button data-retry="'+i+'">加赛</button></div>').join('')+'</div>','records')
 $('#whole').onclick=e=>{const b=e.target.closest('[data-retry]');if(b){const i=+b.dataset.retry;resume([i],'rank')}}
}
state.auto=false;save();showSound();render();document.fonts.ready.then(fitTitles)
