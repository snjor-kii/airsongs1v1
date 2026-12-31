'use strict';
// Render from the recorded draw. Only the player's on-device text and choices are used.
// The two pools are drawn from each actual win, so byes never require dummy opponents.
function makeBrackets(log,N){
 const zero=Array.from({length:N},(_,id)=>({id,level:0})),one=[],finals=[]
 for(const [idx,g] of log.entries()){
   if(g.label==='冠军争夺战'||g.label==='决胜加赛'){finals.push(g);continue}
   const pool=zero[g.a]?zero:one, a=pool[g.a],b=pool[g.b],lost=g.w===g.a?g.b:g.a
   if(!a||!b)throw Error('missing branch')
   pool[g.w]={id:g.w,level:Math.max(a.level,b.level)+1,children:[a,b],num:idx+1}
   delete pool[lost]
   if(pool===zero)one[lost]={id:lost,level:0}
 }
 return [zero.find(Boolean),one.find(Boolean),finals]
}

function printSheet(type){
 const log=state.log,[king,second,third]=current.rank,star=tracks[king],route=log.map((g,i)=>({...g,i})).filter(g=>g.a===king||g.b===king)
 const tree=type===1,long=type===2, cols=long?2:3, rows=Math.ceil((long?log:route).length/cols), start=long?1145:1250
 const W=1080,H=tree?1270+(tracks.length*2-2)*53+273:start+(long?rows*82:rows*96)+235,cv=document.createElement('canvas');cv.width=W;cv.height=H
 const c=cv.getContext('2d'),white='#f3faff',accent='#78cfff',muted='#a4bed1',ink='#050a12'
 const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 function txt(v,x,y,size,col=white,weight=600,align='left',width=960,f=sans){
    c.save();c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+size+'px '+f
    while(size>16&&c.measureText(v).width>width)c.font=weight+' '+(--size)+'px '+f
    c.fillText(v,x,y,width);c.restore()
 }
 const num=(v,x,y,size,col=white,alignment='left')=>txt(v,x,y,size,col,400,alignment,960,'Deck, sans-serif')
 function line(x,y,xx,yy,clr='#ffffff38',width=1){c.strokeStyle=clr;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()}
 function rect(x,y,w,h,r,color){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);if(color){c.fillStyle=color;c.fill()}}
 function img(k,x,y,w,r=9){c.save();rect(x,y,w,w,r);c.clip();c.drawImage(cover(k),x,y,w,w);c.restore()}
 function disc(x,y,r){c.save();c.translate(x,y);let g=c.createLinearGradient(-r,-r,r,r)
 ;['#101010','#53545a','#0b0b0d','#36373c','#090a0c','#121315','#54565d','#0f0f0f'].forEach((z,j)=>g.addColorStop(j/7,z))
 c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=g;c.fill()
 for(let i=0;i<80;i++){c.beginPath();c.arc(0,0,r-i*2.55,0,Math.PI*2);c.lineWidth=i%20===0?3:1.25;c.strokeStyle=i===0?'#8a8a8c':i%20===0?'#080808':'#ffffff30';c.stroke()}
 c.restore()}
 c.fillStyle=ink;c.fillRect(0,0,W,H)
 const glow=c.createRadialGradient(410,412,45,460,465,730)
 glow.addColorStop(0,'#235985');glow.addColorStop(.55,'#123458');glow.addColorStop(1,ink)
 c.fillStyle=glow;c.fillRect(0,0,W,1150)
 let g=c.createLinearGradient(0,0,0,1070);g.addColorStop(0,'#020912de');g.addColorStop(.42,'#04142852');g.addColorStop(.92,ink);g.addColorStop(1,ink);c.fillStyle=g;c.fillRect(0,0,W,H)
 let r=331;for(let j=0;j<48000;j++){r=(1664525*r+1013904223)>>>0;let x=r%W;r=(1664525*r+1013904223)>>>0;c.fillStyle=j%2?'#ffffff0a':'#00000015';c.fillRect(x,r%H,1.6,1.6)}
 const wordmark=document.getElementById('aircansMark')
 const stamp=document.createElement('canvas')
 stamp.width=440;stamp.height=Math.round(440*532/1543)
 const mark=stamp.getContext('2d')
 mark.imageSmoothingQuality='high'
 mark.drawImage(wordmark,0,0,stamp.width,stamp.height)
 mark.globalCompositeOperation='source-in';mark.fillStyle=accent;mark.fillRect(0,0,stamp.width,stamp.height)
 c.save();c.imageSmoothingQuality='high';c.drawImage(stamp,60,37,220,stamp.height/2);c.restore()
 txt('空气罐头',303,78,32,white,700);txt('艾热 AIR   /   歌曲对决',1018,78,28,white,500,'right')
 line(62,139,1018,139);let nick=state.name.trim()
 txt((nick?nick+'的':'我的')+'本命曲',540,202,48,white,800,'center',792)
 if(star.discOnly){
   c.save();c.translate(540,490);disc(0,0,233)
   c.beginPath();c.arc(0,0,116,0,Math.PI*2);c.clip();c.drawImage(cover(king,true),-116,-116,232,232);c.restore()
 }else{
 c.save();c.translate(540,490);c.rotate(-.07);disc(95,0,213);c.shadowColor='#000a';c.shadowBlur=38;c.shadowOffsetY=18;rect(-310,-223,446,446,10,'#111');c.shadowColor='transparent';img(king,-310,-223,446);c.restore()}
 c.save();c.translate(star.discOnly?339:211,star.discOnly?354:305);if(!star.discOnly)c.scale(.84,.84);c.rotate(-.31);c.fillStyle=accent;c.beginPath();[[0,0],[-13,-66],[27,-37],[46,-83],[65,-37],[105,-66],[92,0]].forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill();c.fillRect(0,6,92,9);c.restore()
 c.save();c.translate(754,651);c.rotate(-.15);rect(-119,-41,238,82,41,accent);num('CHAMPION',0,5,54,ink,'center');c.restore()
 txt(star.title,540,822,92,white,900,'center',958);txt(star.artist+'   /   '+star.album,540,911,32,muted,500,'center',940)
 if(tree){
   const [upper,lower,finals]=makeBrackets(log,tracks.length)
   line(62,976,1018,976)
   txt(finals.length>1?'加赛':'决赛',62,1046,31,muted)
   txt(tracks[king].title,405,1046,36,accent,700,'right',270)
   num('VS',540,1049,41,muted,'center')
   txt(tracks[second].title,675,1046,36,white,700,'left',242)
   txt('亚军',1018,1046,28,muted,500,'right')
   line(62,1110,1018,1110)
   txt('全胜晋级',55,1177,31,white,700);txt('突围晋级',1025,1177,31,white,700,'right')
   txt('亮线为进入决赛的路径',540,1178,24,muted,400,'center')
   const drawPool=(root,side)=>{
     let nodes=[],dy=53,dir=side?-1:1,dx=290/root.level,edge=side?945:135
     function lay(v,lit=true){
       v.lit=lit
       if(v.children)lay(v.children[0],lit&&v.children[0].id===v.id)
       v.x=edge+dir*v.level*dx;v.y=1270+nodes.length*dy+side*dy;nodes.push(v)
       if(v.children)lay(v.children[1],lit&&v.children[1].id===v.id)
     }
     lay(root)
     const hue=root.id===king?accent:'#c3d2fa'
     for(const v of nodes)if(v.children){
       for(const child of v.children){
         const color=child.lit?hue:'#527492',w=child.lit?3.7:1.9,mid=v.x+dir*(89-dx*.5)
         line(child.x+dir*88,child.y,mid,child.y,color,w)
         line(mid,child.y,mid,v.y,color,w)
         const ay=v.y+Math.sign(child.y-v.y)*26;c.fillStyle=color;c.beginPath();c.arc(mid,ay,child.lit?4:2.4,0,2*Math.PI);c.fill()
       }
     }
     for(const v of nodes){
       let x=v.x-89,y=v.y-19
       rect(x,y,178,38,8,v.lit?(v===root?hue:'#0e253a'):'#0c1521')
       c.strokeStyle=v.lit?hue:'#26394c';c.lineWidth=v.lit?2:1;c.stroke()
       img(v.id,x+5,y+4,30,5)
       txt(tracks[v.id].title,x+43,v.y+1,22,v===root?ink:v.lit?hue:(v.children?white:'#b8cbdc'),v.lit?700:500,'left',129)
     }
   }
   drawPool(upper,0);drawPool(lower,1)
 }else{

 if(!long){
   line(62,982,1018,982);line(540,1015,540,1104)
   ;[second,third].forEach((v,j)=>{let x=62+j*506;img(v,x,1009,103);num('0'+(j+2),x+129,1036,38,accent);txt(tracks[v].title,x+129,1085,36,white,700,'left',314)})
   line(62,1139,1018,1139)
 }else line(62,978,1018,978)
 let y0=start-(long?92:54)
 txt(long?'我的对战记录':'冠军之路',62,y0,38,white,800)
 txt(long?'左侧胜出  ·  亮色为冠军场次':(current.rows[king].wins+' 胜   '+current.rows[king].loss+' 负'),1018,y0,27,long?muted:accent,500,'right')
 ;(long?log:route).forEach((g,k)=>{
   const col=k%cols,row=Math.floor(k/cols),op=g.w===g.a?g.b:g.a
   const x=62+col*(long?490:327),y=start+row*(long?82:96),wide=long?466:302
   let lit=g.a===king||g.b===king
   rect(x,y,wide,long?70:81,12,lit?'#43acff24':'#ffffff08')
   if(long){
     num(pad(k+1),x+13,y+37,25,lit?accent:muted)
     img(g.w,x+50,y+15,40,4)
     txt(tracks[g.w].title,x+103,y+36,24,lit?accent:white,700,'left',142)
     num('VS',x+261,y+38,22,'#8d9096','center')
     txt(tracks[op].title,x+288,y+36,24,muted,400,'left',166)
   }else{
     let rival=g.a===king?g.b:g.a
     num(pad(g.i+1),x+15,y+43,26,muted)
     img(rival,x+51,y+15,51,5)
     txt(tracks[rival].title,x+114,y+41,26,white,600,'left',143)
     txt(g.w===king?'胜':'负',x+276,y+42,23,g.w===king?accent:'#c1d2ed',600,'center')
   }
 })
 }
 const foot=H-192;line(62,foot,1018,foot)
 num('AIRCANS.TOP',62,foot+69,50,accent);txt(state.date.replaceAll('-','.')+'     /     '+tracks.length+' 首歌     '+state.log.length+' 场对决',62,foot+126,25,muted,400)
 txt('扫码逛曲库',839,foot+97,26,white,600,'right')
 const unit=4,side=unit*(QR.length+8),xx=1018-side,yy=foot+Math.round((193-side)/2)
 rect(xx,yy,side,side,5,'#fff');c.fillStyle='#000'
 QR.forEach((row,j)=>Array.from(row).forEach((b,i)=>{if(b==='1')c.fillRect(xx+unit*(i+4),yy+unit*(j+4),unit,unit)}))
 return cv
}
let sheetCount=0,posterUrl=''
async function showPoster(){
 const stamp=++sheetCount
 let kind=0,file=null,rev=0,typing
 openSheet('<div class="posterBox"><div class="paperView"><img id="sheetImg" alt="我的艾热歌曲对决海报"></div><div class="posterForm"><div class="eyebrow">AIRCANS / REPLAY</div><h2 id="sheetTitle">我的分享海报</h2><p>看冠军一路赢过谁，也可以展开两条晋级路线。</p><div class="tabs"><button aria-pressed="true">冠军海报</button><button aria-pressed="false">晋级图</button><button aria-pressed="false">完整战报</button></div><label class="labelRow">署名<input id="nickname" autocomplete="off" placeholder="选填 · 最多 12 字" value="'+esc(state.name)+'" maxlength="24"></label><div class="saveRow"><button id="shareBtn" class="smallBtn" disabled>'+icon('share')+'分享图片</button><button id="download" class="bigBtn" disabled>保存图片</button></div><p class="status" role="status">正在生成海报…</p></div></div>','poster')
 const img=$('#sheetImg'),box=$('.paperView'),out=$('#download'),share=$('#shareBtn'),status=$('.status')
 const good=()=>stamp===sheetCount&&img.isConnected
 function refresh(){
    const job=++rev;out.disabled=share.disabled=true
    try{
      let cv=printSheet(kind)
      cv.toBlob(b=>{
       if(!good()||job!==rev)return
       if(!b){status.textContent='图片生成失败，请切换海报重试';return}
       file=new File([b],'空气罐头_'+tracks[current.rank[0]].title+(['_冠军海报','_晋级图','_完整战报'][kind])+'.png',{type:'image/png'})
       if(posterUrl)URL.revokeObjectURL(posterUrl);posterUrl=URL.createObjectURL(b);img.src=posterUrl
       share.hidden=!(navigator.canShare&&navigator.canShare({files:[file]}));out.disabled=share.disabled=false
       status.textContent='点图放大，可长按保存或转发给朋友'
      },'image/png')
    }catch(e){status.textContent='无法生成海报，请关闭后重试';console.error(e)}
 }
 box.onclick=()=>{box.classList.toggle('zoom');box.scrollTo(0,0)}
 out.onclick=()=>{if(!file)return;const a=document.createElement('a');a.href=posterUrl;a.download=file.name;document.body.appendChild(a);a.click();a.remove();status.textContent='若没有自动下载，可长按或右键保存上方图片'}
 share.onclick=async()=>{if(!file)return;try{await navigator.share({files:[file],title:'空气罐头 · 我的本命曲'})}catch(e){if(e.name!=='AbortError')status.textContent='当前浏览器不支持分享，请先保存图片'}}
 try{
  await Promise.all([...new Set(state.log.flatMap(g=>[g.a,g.b]))].map(i=>cover(i).decode()))
  if(tracks[current.rank[0]].labelArt)await cover(current.rank[0],true).decode();await document.getElementById('aircansMark').decode();await document.fonts.load('36px Deck');if(!good())return
  const tabs=$$('.tabs button')
  tabs.forEach((b,j)=>b.onclick=()=>{kind=j;tabs.forEach((el,k)=>el.setAttribute('aria-pressed',String(k===j)));box.classList.remove('zoom');box.scrollTo(0,0);refresh()})
  $('#nickname').oninput=e=>{out.disabled=share.disabled=true;state.name=cut(e.target.value);save();clearTimeout(typing);typing=setTimeout(()=>{if(good())refresh()},140)}
  $('#nickname').onblur=e=>{e.target.value=state.name}
  refresh()
 }catch(e){status.textContent='封面尚未加载，请关闭海报后重试'}
}
