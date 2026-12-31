'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const icon=(id)=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const pad=x=>String(x).padStart(2,'0'), clock=t=>'0:'+pad(Math.max(0,Math.ceil(t-.045)));
const cut=(x,n=12)=>Array.from(x).slice(0,n).join(''), esc=x=>x.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const KEY='aircans:personal:play1:'+tracks.map(t=>t.title).join('|');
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

function fresh(seed=Math.floor(Math.random()*2147483647)){return {seed,carry:[],game:uid(),log:[],fx:true,auto:false,name:'',date:'',results:false,heard:[],target:null}}
const catalogCache=new Map()
function roundPool(s,k){
 if(![32,33].includes(s.priorSize)||!Number.isInteger(s.priorRounds)||k>=s.priorRounds||k>=24)return tracks
 if(!catalogCache.has(s.priorSize))catalogCache.set(s.priorSize,tracks.slice(0,s.priorSize))
 return catalogCache.get(s.priorSize)
}
function getGame(){
 try{
   let s=JSON.parse(localStorage.getItem(KEY))
   // Preserve earlier draws as well as each completed pick across an append-only catalog update.
   if(!s)for(const size of [33,32]){
     const old=JSON.parse(localStorage.getItem('aircans:personal:play1:'+tracks.slice(0,size).map(t=>t.title).join('|')))
     if(!old?.log?.length)continue
     s={...old,priorSize:size,priorRounds:Math.min(24,old.log.length+1)}
     break
   }
   const valid=i=>Number.isInteger(i)&&i>=0&&i<tracks.length
   if(s&&Number.isInteger(s.seed)&&Array.isArray(s.log)&&s.log.every(g=>valid(g.a)&&valid(g.b)&&g.a!==g.b&&(g.a===g.w||g.b===g.w))&&
      Array.isArray(s.carry)&&s.carry.every(valid)&&Array.isArray(s.heard)&&s.heard.every(valid)&&typeof s.name==='string'&&typeof s.date==='string'&&(!s.results||s.log.length>=24)&&(s.target===null||valid(s.target))){
      if(s.log.length<24){
        const past=[]
        for(const g of s.log){
          const m=AirMatch.round(roundPool(s,past.length),s.seed,past,null,s.carry)
          if(g.a!==m.a||g.b!==m.b)throw Error('inconsistent history')
          past.push(g)
        }
      }
      return s
   }
 }catch{}
 return fresh()
}
let state=getGame(),current,locked=false,toastTimer=0,coverImgs={},token=0;
function message(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2100)}
function cover(i,label=false){let key=label&&tracks[i].labelArt||tracks[i].cover;if(!coverImgs[key]){const pic=new Image();pic.src=src(key);coverImgs[key]=pic}return coverImgs[key]}
function getColor(id,side){
 // Keep the covers true to their source. Vary the blue light with each draw.
 const light=$$('.aura')[side],blues=['#14345b','#0a4169','#113763','#123756','#142f5d','#0c3957']
 light.style.setProperty('--color',blues[(id+side*2)%blues.length])
}
const fx={};for(const key of ['tap','pick','win']){fx[key]=new Audio(src('media/'+key+'.wav'));fx[key].preload='auto'}
function sound(type,rate=1,vol=.42){
 if(!state.fx)return;
 const a=fx[type];a.currentTime=0;a.volume=vol;a.playbackRate=rate;a.preservesPitch=false;a.play().catch(()=>{})
}
let audio=new Audio(),active=null,raf=0,playSeq=0,queue=[],context,node,vol;
audio.preload='auto';
function unlock(){
 if(!window.AudioContext&&!window.webkitAudioContext)return;
 try{
   if(!context){
     context=new (window.AudioContext||window.webkitAudioContext)()
     vol=context.createGain();node=context.createMediaElementSource(audio);node.connect(vol);vol.connect(context.destination)
   }
   if(context.state==='suspended'||context.state==='interrupted')context.resume().catch(()=>{})
 }catch{vol=null}
}
function level(v){if(vol)vol.gain.setTargetAtTime(v,context.currentTime,.012);else audio.volume=Math.min(v,1)}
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
  const song=tracks[+btn.dataset.play];btn.querySelector('.listen').innerHTML=icon('play');btn.setAttribute('aria-label','试听《'+song.title+'》')
  const time=btn.querySelector('.time');if(time)time.textContent=clock(song.duration)
  for(const b of btn.querySelectorAll('.lit'))b.classList.remove('lit')
 }
}
function silence(wipe=true){
 playSeq++;cancelAnimationFrame(raf);audio.onended=audio.onerror=null;audio.pause();active=null;if(wipe)queue=[];idleUI()
}
function play(i,seq=false){
 if(locked)return;
 unlock();if(active===i&&!seq){silence();return}silence(!seq);
 const button=$('[data-play="'+i+'"]');if(!button)return
 const song=tracks[i],my=playSeq;active=i;button.closest('.deck,.listItem,.champion').classList.add('playing')
 const bars=Array.from(button.querySelectorAll('.wave i')),sub=button.querySelector('.time')
 button.querySelector('.listen').innerHTML=icon('pause');button.setAttribute('aria-label','暂停《'+song.title+'》')
 audio.src=src(song.src);level(.001);audio.currentTime=0
 const length=song.duration
 const sync=!current.done && !$("#sheet").open && song.lyrics?.length ? startLines(song) : null
 const next=()=>{if(my!==playSeq)return;silence(false);if(queue.length)play(queue.shift(),true)}
 function draw(){
   if(my!==playSeq)return
   const t=audio.currentTime
   if(t>=2&&!state.heard.includes(i)){state.heard.push(i);save()}
   if(t>=length){next();return}
   if(sync)sync(t)
   level(song.gain*Math.max(.001,Math.min(t/.06,1,(length-t)/(song.fade || (song.discOnly ? .56 : .30)))))
   if(sub)sub.textContent=clock(length-t)
   const p=t/length;bars.forEach((b,k)=>b.classList.toggle('lit',k/bars.length<=p))
   raf=requestAnimationFrame(draw)
 }
 function fail(){if(my!==playSeq)return;silence();message('这次没能播放，点播放键重试')}
 audio.onerror=fail;audio.onended=next
 audio.play().then(()=>{if(my===playSeq){heardPlay(i,seq);draw()}}).catch(fail)
}
function autoStart(){
 if(current.done||!state.auto||document.hidden||$('#sheet').open)return
 let [a,b]=state.log.length%2?[current.b,current.a]:[current.a,current.b]
 if(state.heard.includes(a)&&!state.heard.includes(b))[a,b]=[b,a];queue=[b];play(a,true)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
window.addEventListener('pagehide',()=>silence())
function player(i,small=false){
 const s=tracks[i]
 return '<button class="'+(small?'listPlay':'preview')+'" data-play="'+i+'" aria-label="试听《'+s.title+'》"><span class="listen">'+icon('play')+'</span>'+(small?'':'<span class="wave" aria-hidden="true">'+s.bars.map(h=>'<i style="height:'+h+'px"></i>').join('')+'</span><span class="time">'+clock(s.duration)+'</span>')+'</button>'
}
function art(i){
 const song=tracks[i]
 if(song.discOnly){
  const pic=src(song.labelArt||song.cover)
  return '<span class="jacket out"><span class="disc"><span class="vinyl"><i class="rims"></i><img class="labelArt" alt="'+song.album+'原封面" src="'+pic+'" draggable="false"></span></span><span class="sleeve"><span class="check">'+icon('tick')+'</span></span></span>'
 }
 return '<span class="jacket"><span class="disc"><span class="vinyl"><i class="rims"></i></span></span><span class="sleeve"><img alt="'+tracks[i].album+'原封面" src="'+src(tracks[i].cover)+'" draggable="false"><span class="check">'+icon('tick')+'</span></span></span>'
}
function card(i,side){
 const s=tracks[i]
 return '<article class="deck '+side+'"><button class="choice" data-pick="'+i+'" aria-label="选择《'+s.title+'》">'+art(i)+'<span class="titleline"><strong style="--len:'+Array.from(s.title).length+'">'+s.title+'</strong><span class="artist">'+s.artist+'</span></span></button>'+player(i)+'</article>'
}
const vs='<div class="versus" aria-hidden="true"><svg viewBox="0 0 128 104"><path d="M83 3 41 49l17-5-32 57 61-62-22 6z" fill="#2a8cff65"/><path d="m6 24 22 1-3 43 27-47 22-2-45 64-19 2zM119 35c-7-5-23-7-29-1-6 6 24 5 25 19 1 18-30 32-61 18l11-14c10 5 23 7 29 2 5-5-25-6-25-18 0-19 29-32 56-20z"/><path d="m33 91 30-12-7 7 50-9-60 18 7-7zM2 21 38 18 8 23z"/></svg></div>'
function fitTitles(){
 for(const el of $$('.titleline strong')){el.style.fontSize='';let sz=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&sz>12){el.style.fontSize=(--sz)+'px'}}
}
window.addEventListener('resize',fitTitles)
const firstTitle=$('#headline').innerHTML

function render(autoplay=false){
 silence();token++;locked=false;showSound()
 current=state.results?{done:true,...AirMatch.standings(tracks.length,state.log,state.seed)}:AirMatch.round(roundPool(state,state.log.length),state.seed,state.log,state.target,state.carry)
 const c=current
 if(!c.done&&state.target!==null){c.number=1;c.total=1;c.label='提名加赛'}
 else if(!c.done&&state.log.length>=24){
   const prev=state.log.map(g=>!!g.checkpoint).lastIndexOf(true)
   c.number=state.log.length-prev;c.total=10
 }
 $('#arena').hidden=!!c.done;$('#result').hidden=!c.done
 if(c.done){endClock();trial=null;$('#board').innerHTML='';displayResult();return}
 $('#result').innerHTML='';$('#board').classList.remove('busy')
 $('#headline').innerHTML=state.log.length===23?firstTitle.replace('哪首更让你','哪首最让你'):firstTitle
 $('#n').textContent=pad(c.number);$('#total').textContent=pad(c.total)
 $('.tally').hidden=$('#progress').hidden=state.target!==null;$('#progress').innerHTML=Array.from({length:c.total},(_,j)=>'<i class="'+(j===c.number-1?'now':j<c.number-1?'past':'')+'"></i>').join('')
 $('#stage').textContent=c.label;$('#progress').classList.toggle('lots',c.total>20)
 $('#undoBtn').disabled=!state.log.length
 $('#seeRank').hidden=state.log.length<24;$('#undoBtn').hidden=state.target!==null;$('#seeRank').textContent=state.target!==null?'返回榜单':'看榜单'
 $('#actions').classList.toggle('extended',state.log.length>=24)
 $('.hint').textContent=state.target!==null?'再选一次，更新偏爱榜':state.log.length===0?'点封面选歌，点播放试听':state.log.length===23?'最后一选，揭晓你的偏爱榜':c.number===c.total?'再选一次，更新偏爱榜':'点封面选歌，点播放试听'
 $('#board').innerHTML=card(c.a,'left')+vs+card(c.b,'right')
 getColor(c.a,0);getColor(c.b,1);fitTitles()
 $('#announce').textContent='第'+(state.log.length+1)+'场，'+tracks[c.a].title+'，对阵，'+tracks[c.b].title
 startTrial();if(autoplay)autoStart()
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

 state.log.push({a:current.a,b:current.b,w:i,label:current.label,why:current.why,target:state.target,event:recordPick(i,method),checkpoint:current.number===current.total})
 state.target=null
 state.results=current.number===current.total
 if(state.results){state.date=today();record('result',{k:state.log.length,king:AirMatch.standings(tracks.length,state.log,state.seed).rank[0]})}
 save()
 sound('pick',i===current.a?.96:1.08,.58);burst(rect.x+rect.width/2,rect.y+rect.height/2,30)
 if(state.fx&&navigator.vibrate){try{navigator.vibrate(14)}catch{}}
 setTimeout(()=>{
   render(true)
   if(state.results){window.scrollTo(0,0);sound('win',1,.8);burst(innerWidth/2,50,134,true)}
 },reduced.matches?105:370)
}
function today(){let d=new Date();return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
function undo(){
 if(locked||!state.log.length)return
 if(state.target!==null){$('#seeRank').onclick();return}
 silence();const g=state.log.pop();record('undo',{ref:g.event,k:state.log.length+1,a:g.a,b:g.b,w:g.w,label:g.label});state.target=g.target??null;state.results=false;state.date=''
 save();render();sound('tap',.86,.52);window.scrollTo(0,0)
}
function resume(target=null){
 if(locked)return
 if($('#sheet').open)closeSheet()
 if(target===null)record('continue',{k:state.log.length});state.results=false;state.target=target;save()
 sound('tap',1.07);render(true);window.scrollTo(0,0)
}
$('#seeRank').onclick=()=>{
 if(locked||state.log.length<24)return
 const already=state.log.at(-1).checkpoint
 state.results=true;state.date=today();state.target=null;state.log.at(-1).checkpoint=true;if(!already)record('result',{k:state.log.length,king:current.rank[0]});save();render();window.scrollTo(0,0)
}
$('#board').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)choose(+b.dataset.pick)})
document.addEventListener('click',e=>{let b=e.target.closest('[data-play]');if(b)play(+b.dataset.play)})
$('#undoBtn').onclick=undo;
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
 openSheet('<h2 id="sheetTitle">重新抽签？</h2><p>新一局会优先安排这局没遇到的歌。当前排名会重置，已保存的海报不受影响。</p><div class="ctaRow"><button id="stay" class="smallBtn">取消</button><button id="fresh" class="bigBtn">重新开始</button></div>')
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
 openSheet('<div class="eyebrow">AIRCANS / 1 ON 1</div><h2 id="sheetTitle">选你更喜欢的那首</h2><p>点封面投票，点播放键听高潮片段。打开自动试听，两首歌会轮流播放，随时都能选。</p><div class="phases"><div><b>01–12</b>两首新歌，选你更喜欢的</div><div><b>13–22</b>选过的歌换个对手</div><div><b>23–24</b>返场争排名，最后一场定榜首</div></div><h3>下一首怎么选？</h3><p>先听两组不同的歌，再根据你选过的唱段推荐，穿插不同风格。相似度只影响配对，不会给歌加分。没出场的歌不排进榜单，可以提名或继续选。</p><h3>怎么排名？</h3><p>每首从 1500 分起步。赢过强手加分更多，输给强手扣分更少。每次选择都会重算之前的对局，试听时长、歌曲热度都不计分。交手结果优先，若出现循环胜负，再用分数帮忙排位。</p><h3>选完 24 场，生成偏爱榜</h3><p>想再选就继续，每多选 10 场更新一次榜单。加场时随时可以看榜，还可以输入歌名，提名一首再战。</p><h3>匿名反馈</h3><p>默认开启。通过 Supabase 东京区汇总每局随机编号、对阵与选择、试听、用时、撤回、提名、出榜和海报操作，帮助改进推荐。不上传署名、海报内容和输入的搜索词。可在页眉下方关闭，未发送记录会清除，已发送的记录会保留。关闭不影响游玩。</p><h3>点错了可以撤回</h3><p>键盘左右键选歌，Z 撤回。音效开关只控制操作提示音。'+(persist?'进度和对战记录保存在本机。':'当前浏览器无法保存进度，请在本页完成。')+'</p><div class="ctaRow">'+(state.log.length&&!current.done?'<button id="restart" class="smallBtn">重新开始</button>':'')+'<button id="back" class="bigBtn">知道了</button></div>')
 $('#back').onclick=closeSheet;if($('#restart'))$('#restart').onclick=()=>{$('#sheet').addEventListener('close',again,{once:true});closeSheet()}
}
function displayResult(){
 const {rank,rows}=current,top=rank[0],s=tracks[top],stats=rows[top],count=state.log.length
 const last=state.log.at(-1),previous=state.log.slice(0,-1).map(g=>g.checkpoint).lastIndexOf(true)+1;const before=count<=24?null:AirMatch.standings(tracks.length,state.log.slice(0,previous),state.seed)
 const toGo=10
 getColor(top,0);getColor(top,1)
 const mini=(i,k)=>{
    const isNew=before&&!before.rows[i].games,change=before?before.rows[i].pos-k:0
    const tag=isNew?'<span class="move rise">新</span>':change?'<span class="move '+(change>0?'rise':'')+'">'+(change>0?'↑':'↓')+Math.abs(change)+'</span>':''
    return '<div class="listItem"><b>'+pad(k+1)+'</b><img alt="" src="'+src(tracks[i].cover)+'"><div><strong>'+tracks[i].title+tag+'</strong><small>'+tracks[i].album+'</small></div><div class="listTools">'+(k===0?'':player(i,true))+'<a target="_blank" rel="noopener noreferrer" href="'+tracks[i].link+'">'+(!tracks[i].link.includes('aircans.top')?'听全曲':'去曲库')+'</a></div></div>'
 }
 const note=last.target!=null?'《'+tracks[last.target].title+'》'+(!before.rows[last.target].games?'首次上榜，第 '+(rows[last.target].pos+1)+' 名。':before.rows[last.target].pos===rows[last.target].pos?'仍在第 '+(rows[last.target].pos+1)+' 名。':'从第 '+(before.rows[last.target].pos+1)+' 名到第 '+(rows[last.target].pos+1)+' 名。'):before?(before.rank[0]!==top?'《'+s.title+'》新登榜首。':'《'+s.title+'》守住了第一。'):('《'+s.title+'》是你的第一。')
 $('#result').innerHTML='<section class="resultMain"><div class="champion"><div class="eyebrow">MY NO. 1</div><h2>我的本命曲</h2>'+art(top)+'<h3>'+s.title+'</h3><p>'+s.artist+'</p>'+player(top)+'</div><div class="recap"><h2>我的偏爱榜 <em>TOP 5</em></h2><p>'+count+' 次选择 · '+note+'</p><div class="toplist">'+rank.slice(0,5).map(mini).join('')+'</div><div class="resultButtons"><button id="posterBtn" class="bigBtn">'+icon('camera')+'生成海报</button><button id="extend" class="smallBtn">再选 '+toGo+' 场</button></div><button id="nominate"><span>没遇到自己的心选歌曲？</span><b>提名加赛 ›</b></button><div class="lower"><button id="history">完整排名</button><button id="lastVote">撤回上一场</button><button id="again">重新开始</button></div></div></section>'
 $('#posterBtn').onclick=showPoster;$('#lastVote').onclick=undo;$('#again').onclick=again;$('#extend').onclick=()=>resume()
 $('#nominate').onclick=nominate;$('#history').onclick=review
 $('#announce').textContent='我的偏爱榜第一名，'+s.title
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
function nominate(){
 openSheet('<div class="eyebrow">ONE MORE SONG</div><h2 id="sheetTitle">提名心选歌曲</h2><p>'+(current.rank.length<tracks.length?'还有 '+(tracks.length-current.rank.length)+' 首没遇到，提名就能挑战第一名。':'选一首挑战榜单前列。')+'选完立即回榜。</p><form id="findSong"><label class="searchbar">'+icon('search')+'<input id="query" type="search" enterkeyhint="search" placeholder="输入歌名或拼音首字母" autocomplete="off" aria-label="搜索歌曲" maxlength="60"></label><button type="submit" class="bigBtn" id="matchBtn" disabled>加赛</button></form><div id="matchesHint" role="status"></div><div id="pool"></div>','nominate')
 const input=$('#query'),out=$('#pool'),hint=$('#matchesHint'),button=$('#matchBtn')
 let composing=false,started=false
 function find(){
   const {value,exact,matches}=songMatches(input.value)
   if(!value)matches.sort((a,b)=>Number(!!current.rows[a].games)-Number(!!current.rows[b].games))
   button.disabled=!(exact.length===1||value&&matches.length===1)
   hint.textContent=!value?'试玩曲库 · '+tracks.length+' 首':!matches.length?'这首暂时没加入试玩曲库。换个关键词，或看看这 '+tracks.length+' 首。':exact.length?'已找到，点加赛即可':'找到 '+matches.length+' 首，选择想提名的歌'
   out.innerHTML=matches.length?matches.map(i=>'<button class="candidate" type="button" data-ask="'+i+'"><img src="'+src(tracks[i].cover)+'" alt=""><span><b>'+tracks[i].title+'</b><small>'+(current.rows[i].games?'':'未出场 · ')+tracks[i].artist+'</small></span><em>加赛 ›</em></button>').join(''):'<button id="allSongs" type="button" class="smallBtn">查看全部歌曲</button>'
   out.scrollTop=0
   if(!matches.length)$('#allSongs').onclick=()=>{input.value='';find();input.focus()}
 }
 function accept(i){
   if(started||locked||!tracks[i])return
   started=true;record('nominate',{i,k:state.log.length+1,method:'search'});resume(i)
 }
 input.addEventListener('compositionstart',()=>{composing=true})
 input.addEventListener('compositionend',()=>{composing=false;find()})
 input.oninput=()=>{if(!composing)find()}
 $('#findSong').onsubmit=e=>{
   e.preventDefault();if(composing)return
   const {value,exact,matches}=songMatches(input.value)
   if(exact.length===1)accept(exact[0])
   else if(value&&matches.length===1)accept(matches[0])
   else if(!matches.length)record('nominate_miss')
 }
 out.onclick=e=>{const b=e.target.closest('[data-ask]');if(b)accept(+b.dataset.ask)}
 find();input.focus({preventScroll:true})
}

function review(){
 openSheet('<div class="eyebrow">AIRCANS / MY PLAYLIST</div><h2 id="sheetTitle">我的完整排名</h2><p>已出场 '+current.rank.length+' 首。想再比一次，点歌名旁的「加赛」。</p><div id="whole">'+current.rank.map((i,j)=>'<div class="listItem"><b>'+pad(j+1)+'</b><img src="'+src(tracks[i].cover)+'" alt=""><div><strong>'+tracks[i].title+'</strong><small>'+tracks[i].artist+'</small></div><button data-retry="'+i+'">加赛</button></div>').join('')+'</div>','records')
 $('#whole').onclick=e=>{const b=e.target.closest('[data-retry]');if(b){const i=+b.dataset.retry;record('nominate',{i,k:state.log.length+1,method:'rank'});resume(i)}}
}
state.auto=false;save();showSound();render();document.fonts.ready.then(fitTitles)
