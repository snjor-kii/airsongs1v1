'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const icon=(id)=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const pad=x=>String(x).padStart(2,'0'), clock=t=>'0:'+pad(Math.max(0,Math.ceil(t-.045)));
const cut=(x,n=12)=>Array.from(x).slice(0,n).join(''), esc=x=>x.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const KEY='aircans:duel:v5:'+tracks.map(t=>t.src).join('|');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const src=file=>(window.LOCAL_FILES||{})[file]||file;
let persist=true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{persist=false}}
function getGame(){
 try{
   const s=JSON.parse(localStorage.getItem(KEY))
   if(s && Number.isInteger(s.seed) && Array.isArray(s.log)&&s.log.length<2*tracks.length){
     const prev=[]
     for(const item of s.log){const m=AirMatch.round(tracks,s.seed,prev);if(m.a!==item.a||m.b!==item.b||![item.a,item.b].includes(item.w))throw Error();prev.push(item)}
     return s
   }
 }catch{}
 return {seed:216,log:[],fx:true,auto:false,name:'',date:''}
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
   if(t>=length){next();return}
   if(sync)sync(t)
   level(song.gain*Math.max(.001,Math.min(t/.06,1,(length-t)/(song.discOnly ? .56 : .30))))
   if(sub)sub.textContent=clock(length-t)
   const p=t/length;bars.forEach((b,k)=>b.classList.toggle('lit',k/bars.length<=p))
   raf=requestAnimationFrame(draw)
 }
 function fail(){if(my!==playSeq)return;silence();message('这次没能播放，点播放键重试')}
 audio.onerror=fail;audio.onended=next
 audio.play().then(draw).catch(fail)
}
function autoStart(){
 if(current.done||!state.auto||document.hidden||$('#sheet').open)return
 const [a,b]=state.log.length%2?[current.b,current.a]:[current.a,current.b]
 queue=[b];play(a,true)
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
 for(const el of $$('.titleline strong')){el.style.fontSize='';let sz=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&sz>15){el.style.fontSize=(--sz)+'px'}}
}
window.addEventListener('resize',fitTitles)
const firstTitle=$('#headline').innerHTML
function render(autoplay=false){
 silence();token++;locked=false;showSound();current=AirMatch.round(tracks,state.seed,state.log)
 const c=current;$('#arena').hidden=!!c.done;$('#result').hidden=!c.done
 if(c.done){$('#board').innerHTML='';displayResult();return}
 $('#result').innerHTML='';$('#board').classList.remove('busy')
 $('#headline').innerHTML=c.reset?'最后一票，谁夺冠？':c.final?'你的本命曲是？':firstTitle
 $('#n').textContent=pad(state.log.length+1);$('#total').textContent=pad(c.total)
 $('#progress').innerHTML=Array.from({length:c.total},(_,j)=>'<i class="'+(j===state.log.length?'now':j<state.log.length?'past':'')+'"></i>').join('')
 $('#stage').textContent=c.label;$('#progress').classList.toggle('lots',c.total>24)
 $('#undoBtn').disabled=!state.log.length
 $('.hint').textContent=c.reset?'双方各负一次，交换位置再选一次':'点击封面选歌'
 $('#board').innerHTML=card(c.a,'left')+vs+card(c.b,'right')
 getColor(c.a,0);getColor(c.b,1);fitTitles()
 $('#announce').textContent='第'+(state.log.length+1)+'场，'+tracks[c.a].title+'，对阵，'+tracks[c.b].title
 if(autoplay)autoStart()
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
function choose(i){
 if(locked||current.done||![current.a,current.b].includes(i)||$('#sheet').open)return
 unlock();silence();locked=true
 let win=$('[data-pick="'+i+'"]').closest('.deck'),rect=win.querySelector('.jacket').getBoundingClientRect()
 $('#board').classList.add('busy');win.classList.add('won');$('.deck:not(.won)').classList.add('lost')
 state.log.push({a:current.a,b:current.b,w:i,label:current.label});save()
 const next=AirMatch.round(tracks,state.seed,state.log)
 sound('pick',i===current.a?.96:1.08,.58);burst(rect.x+rect.width/2,rect.y+rect.height/2,30)
 if(state.fx&&navigator.vibrate){try{navigator.vibrate(14)}catch{}}
 if(next.done){state.date=new Date().toLocaleDateString('sv-SE');save()}
 setTimeout(()=>{
   render(true)
   if(next.done){window.scrollTo(0,0);sound('win',1,.8);burst(innerWidth/2,50,134,true)}
   else if(next.reset)message('双方各输一场，加赛定冠军')
 },reduced.matches?110:420)
}
function undo(){
 if(locked||!state.log.length)return
 silence();state.log.pop();state.date='';save();render();sound('tap',.86,.52);window.scrollTo(0,0)
}
$('#board').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)choose(+b.dataset.pick)})
document.addEventListener('click',e=>{let b=e.target.closest('[data-play]');if(b)play(+b.dataset.play)})
$('#undoBtn').onclick=undo;
$('#sound').onclick=()=>{state.fx=!state.fx;if(!state.fx)Object.values(fx).forEach(a=>a.pause());else sound('tap');save();showSound()}
$('#auto').onclick=()=>{if(locked)return;state.auto=!state.auto;save();showSound();if(state.auto){autoStart()}else silence()}
document.addEventListener('keydown',e=>{
 if(locked||$('#sheet').open||e.repeat||e.metaKey||e.altKey||e.ctrlKey)return
 if(!current.done&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();choose(e.key==='ArrowLeft'?current.a:current.b)}
 if((e.key==='Backspace'||e.key==='z')&&state.log.length){e.preventDefault();undo()}
})
function openSheet(html,type='help'){
 silence();$('#sheet').className=type;$('#content').innerHTML=html;$('#sheet').showModal();document.body.classList.add('open');$('#sheet').scrollTop=0
}
function closeSheet(){$('#sheet').close()}
$('#closeBtn').onclick=closeSheet;$('#sheet').onclose=()=>{document.body.classList.remove('open');$('#content').replaceChildren()}
$('#sheet').onclick=e=>{if(e.target===$('#sheet'))closeSheet()}
function again(){
 openSheet('<h2 id="sheetTitle">重新抽签？</h2><p>本轮记录会被清空，已保存到设备的海报不受影响。</p><div class="ctaRow"><button id="stay" class="smallBtn">取消</button><button id="fresh" class="bigBtn">重新开始</button></div>')
 $('#stay').onclick=closeSheet;$('#fresh').onclick=()=>{closeSheet();state.log=[];state.date='';state.seed=Math.floor(Math.random()*2147483647);save();render();window.scrollTo(0,0);sound('tap')}
}
$('#helpBtn').setAttribute('aria-label','玩法说明')
$('#helpBtn').onclick=()=>{
 if(locked)return
 openSheet('<div class="eyebrow">AIRCANS / 1 ON 1</div><h2 id="sheetTitle">只管选你更爱的歌</h2><p>本场共 '+tracks.length+' 首，每首都有两次机会。通常选 '+(tracks.length*2-2)+' 次，决赛双方各输一次时再加赛一场。</p><h3>先听，再选</h3><p>点播放键试听，歌词会随人声逐句上移。点另一首就能切换。打开自动试听，每场两首轮流播完各自的片段，随时能切歌或直接选。音效开关只控制操作提示音。</p><h3>输一次还能回来</h3><p>先让每首歌都亮相，再让战绩相近的歌交手。输一次就进突围赛，连胜后仍可争冠。两首最爱首轮相遇，也能在决赛再见。</p><h3>点错了也没关系</h3><p>可以连续撤回。键盘左右键选歌，Z 撤回。'+(persist?'进度自动保存在当前浏览器。':'浏览器无法保存进度，请在本页完成。')+'</p><div class="ctaRow">'+(state.log.length&&!current.done?'<button id="restart" class="smallBtn">重新开始</button>':'')+'<button id="back" class="bigBtn">知道了</button></div>')
 $('#back').onclick=closeSheet;if($('#restart'))$('#restart').onclick=()=>{closeSheet();$('#sheet').addEventListener('close',again,{once:true})}
}
function displayResult(){
 const {rank,rows}=current;const top=rank[0],s=tracks[top],stats=rows[top]
 getColor(top,0);getColor(top,1)
 $('#result').innerHTML='<section class="resultMain"><div class="champion"><div class="eyebrow">MY NO. 1</div><h2>我的本命曲</h2>'+art(top)+'<h3>'+s.title+'</h3><p>'+s.artist+'</p>'+player(top)+'</div><div class="recap"><h2>我的前三名</h2><p>'+tracks.length+' 首歌，'+state.log.length+' 次选择。冠军拿下 '+stats.wins+' 场胜利'+(stats.loss?'，从突围赛杀回榜首。':'，一路全胜。')+'</p><div class="toplist">'+rank.slice(0,3).map((i,k)=>'<div class="listItem"><b>'+pad(k+1)+'</b><img alt="" src="'+src(tracks[i].cover)+'"><div><strong>'+tracks[i].title+'</strong><small>'+tracks[i].album+'</small></div><div class="listTools">'+(k===0?'':player(i,true))+'<a target="_blank" rel="noopener noreferrer" href="'+tracks[i].link+'">'+(tracks[i].link.includes('163cn')?'听全曲':'去曲库')+'</a></div></div>').join('')+'</div><button id="posterBtn" class="bigBtn">'+icon('camera')+'生成分享海报</button><div class="lower"><button id="lastVote">撤回上一场</button><button id="history">完整战绩</button><button id="again">再来一局</button></div></div></section>'
 $('#posterBtn').onclick=showPoster;$('#lastVote').onclick=undo;$('#again').onclick=again
 $('#history').onclick=()=>{openSheet('<h2 id="sheetTitle">完整战绩</h2><p>点歌名旁的播放键，可以再听一遍。</p>'+state.log.map((g,j)=>'<div class="history"><small>'+pad(j+1)+'</small><b>'+tracks[g.w].title+'</b><span>胜</span>'+tracks[g.w===g.a?g.b:g.a].title+'</div>').join('')+'<h3>本局曲目</h3>'+tracks.map((s,i)=>'<div class="listItem"><img alt="" src="'+src(s.cover)+'"><strong>'+s.title+'</strong><div class="listTools">'+player(i,true)+'<a target="_blank" rel="noopener noreferrer" href="'+s.link+'">'+(s.link.includes('163cn')?'听全曲':'去曲库')+'</a></div></div>').join(''),'records')}
}
state.auto=false;showSound();render();document.fonts.ready.then(fitTitles)

