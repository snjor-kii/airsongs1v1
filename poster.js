'use strict';
// Use the same artwork and rank as the listening screen. No network resources.
function printSheet(type){
 const count=[10,5,current.rank.length][type],ids=current.rank.slice(0,count),king=ids[0],star=tracks[king]
 const W=1080,x=68,w=W-2*x,y=164,bottom=y+w,step=94,end=bottom+(count-1)*step,H=end+144
 const cv=document.createElement('canvas');cv.width=W;cv.height=H
 const c=cv.getContext('2d'),white='#fcfdff',accent='#90dafd',muted='#c0daeb',ink='#061221'
 const sans='"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 function txt(v,x,y,size,col=white,weight=600,align='left',width=960,f=sans){
   c.save();c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+size+'px '+f
   while(size>18&&c.measureText(v).width>width)c.font=weight+' '+(--size)+'px '+f
   c.fillText(v,x,y,width);c.restore()
 }
 const num=(v,x,y,size,col=white,align='left',width=960)=>txt(v,x,y,size,col,400,align,width,'Deck, sans-serif')
 function gradient(X,Y,xx,yy,colors){
    let g=c.createLinearGradient(X,Y,xx,yy)
    colors.forEach((z,j)=>g.addColorStop(j/(colors.length-1),z));return g
 }
 function fill(X,Y,ww,hh,color){c.fillStyle=color;c.fillRect(X,Y,ww,hh)}
 function img(id,X,Y,d){c.drawImage(cover(id,id===king),X,Y,d,d)}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 fill(0,0,W,H,gradient(0,0,W,H,['#174467','#0b2036','#050f1c','#0b2441']))
 const gloss=c.createRadialGradient(W,0,1,W,0,1150)
 gloss.addColorStop(0,'#589fd553');gloss.addColorStop(1,'#28497000');fill(0,0,W,H,gloss)
 let r=3468
 for(let j=0;j<27000;j++){r=(Math.imul(1664525,r)+1013904223)>>>0;let xx=r%W;r=(Math.imul(1664525,r)+1013904223)>>>0;fill(xx,r%H,1.8,1.8,j%2?'#ffffff0e':'#00000016')}
 const nick=state.name.trim()
 txt('我最爱的艾热AIR歌曲',x-2,93,70,white,900,'left',696)
 num('TOP '+count,W-x,97,74,accent,'right',206)
 // The leading jacket and the first title share a single square.
 c.save();c.shadowColor='#00000046';c.shadowBlur=50;c.shadowOffsetY=23
 fill(x,y,w,end-y,ink);c.restore()
 c.save();c.beginPath();c.rect(x,y,w,w);c.clip()
 const face=cover(king,true),size=face.naturalWidth||face.width
 if(size>=500)img(king,x,y,w)
 else{
   // Keep the small original sleeve legible without stretching it to a full page.
   const haze=document.createElement('canvas');haze.width=haze.height=8
   haze.getContext('2d').drawImage(face,0,0,8,8);c.drawImage(haze,x-40,y-40,w+80,w+80)
   fill(x,y,w,w,gradient(x,y,x+w,y+w,['#06213e4d','#081630a1','#050f22ae']))
   const dx=x+w*.5,dy=y+w*.46,rad=367
   c.save();c.translate(dx,dy)
   const lacquer=gradient(-rad,-rad,rad,rad,['#0a0b0e','#343642','#070911','#292d34','#080b0f','#131721','#424650','#070912'])
   c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.shadowBlur=35;c.shadowColor='#0009';c.fillStyle=lacquer;c.fill();c.shadowBlur=0
   for(let j=0;j<81;j++){c.beginPath();c.arc(0,0,rad-j*2.66,0,Math.PI*2);c.lineWidth=j%20===0?2:1.15;c.strokeStyle=j===0?'#abb2c3':j%20===0?'#06070a':'#ffffff32';c.stroke()}
   c.restore()
   const d=size>100?500:382
   c.save();c.shadowBlur=26;c.shadowColor='#0008';img(king,dx-d/2,dy-d/2,d);c.restore()
 }
 fill(x,bottom-302,w,302,gradient(0,bottom-302,0,bottom,['#03132500','#0313251d','#06182b99','#06182bf5']))
 c.restore()
 num('01',x+27,bottom-73,116,white)
 txt(star.title,x+147,bottom-100,55,white,800,'left',w-177)
 txt(star.artist,x+149,bottom-43,30,'#e4f2ffdc',500,'left',w-180)
 const colors=['#167b9a','#1b62a0','#415990','#45588d','#17687c','#2e6686','#214f80','#2a5379','#233c66','#194769','#253b60','#21436b','#213851']
 const palette={'assets/covers/airplan.webp':'#436884','assets/covers/debut.webp':'#754730','assets/covers/hotlove.webp':'#28587f','assets/covers/qcbk.webp':'#904d32','assets/covers/guilt.webp':'#464365','assets/covers/b01.webp':'#0b8193','assets/covers/c01.webp':'#1d70aa','assets/covers/c02.webp':'#965640','assets/covers/athree-123.webp':'#525c75','assets/covers/c04.webp':'#465c8b'}
 ids.slice(1).forEach((id,j)=>{
   const s=tracks[id],row=bottom+j*step,base=palette[s.cover]||colors[j%colors.length]
   fill(x,row,w,step,gradient(x,row,x+w,row,[base,base+'dc',base+'98']))
   fill(x,row,w,1,'#ffffff2b')
   img(id,x+11,row+10,74)
   num(pad(j+2),x+116,row+51,45,'#e0f2ff')
   txt(s.title,x+184,row+32,36,white,700,'left',w-211)
   txt(s.artist,x+185,row+70,25,'#e6f3ffe0',500,'left',w-211)
 })
 const mark=document.getElementById('aircansMark'),stamp=document.createElement('canvas')
 // Preserve the original alpha mask and match the header's ice-blue ink.
 stamp.width=480;stamp.height=165
 const m=stamp.getContext('2d');m.drawImage(mark,0,0,stamp.width,stamp.height)
 const ice=m.createLinearGradient(0,0,0,stamp.height)
 ice.addColorStop(.13,'#edf7ff');ice.addColorStop(.49,'#cde7fa');ice.addColorStop(.89,'#96c4ec')
 m.globalCompositeOperation='source-in';m.fillStyle=ice;m.fillRect(0,0,stamp.width,stamp.height)
 c.drawImage(stamp,x-1,end+35,224,77)
 const date=state.date.replaceAll('-','.')
 if(nick)txt(nick+'   /   '+date,W-x,end+74,29,'#c9e3f8',500,'right',570)
 else num('AIRCANS.TOP     /     '+date,W-x,end+75,34,muted,'right')
 return cv
}
let sheetCount=0,posterUrl=''
async function showPoster(){
 record('poster',{king:current.rank[0]});const stamp=++sheetCount
 let kind=0,file=null,rev=0,typing
 openSheet('<div class="posterBox"><div class="paperView"><img id="sheetImg" alt="我的艾热AIR歌曲排行榜"></div><div class="posterForm"><div class="eyebrow">AIRCANS / PLAYLIST</div><h2 id="sheetTitle">我的偏爱歌单</h2><p>选一个榜单长度，签上你的名字。</p><div class="tabs"><button aria-pressed="true">Top 10</button><button aria-pressed="false">Top 5</button><button aria-pressed="false">全部 '+current.rank.length+' 首</button></div><label class="labelRow">署名<input id="nickname" autocomplete="off" placeholder="选填 · 最多 12 字" value="'+esc(state.name)+'" maxlength="24"></label><div class="saveRow"><button id="shareBtn" class="smallBtn" disabled>'+icon('share')+'分享图片</button><button id="download" class="bigBtn" disabled>保存图片</button></div><p class="status" role="status">正在生成海报…</p></div></div>','poster')
 const img=$('#sheetImg'),box=$('.paperView'),out=$('#download'),share=$('#shareBtn'),status=$('.status')
 const good=()=>stamp===sheetCount&&img.isConnected
 const saveImage=()=>{if(!file)return;record('save_image',{method:String([10,5,current.rank.length][kind])});const a=document.createElement('a');a.href=posterUrl;a.download=file.name;document.body.appendChild(a);a.click();a.remove();status.textContent='若没有自动下载，可长按或右键保存上方图片'}
 const saveText=out.textContent
 async function ready(image){
   if(image.complete&&image.naturalWidth)return
   if(image.decode)await image.decode()
   else await new Promise((ok,fail)=>{image.addEventListener('load',ok,{once:true});image.addEventListener('error',fail,{once:true})})
 }
 async function refresh(){
    clearTimeout(typing);const job=++rev;status.textContent='正在生成海报…';out.disabled=share.disabled=true
    try{
      const count=[10,5,current.rank.length][kind]
      const images=current.rank.slice(0,count).map((id,n)=>cover(id,n===0))
      images.push(document.getElementById('aircansMark'))
      await Promise.all([...new Set(images)].map(ready))
      await document.fonts?.load('36px Deck').catch(()=>{})
      if(!good()||job!==rev)return
      out.textContent=saveText;out.onclick=saveImage
      let cv=printSheet(kind)
      cv.toBlob(b=>{
       if(!good()||job!==rev)return
       if(!b){status.textContent='图片生成失败，请切换海报重试';return}
       file=new File([b],'空气罐头_艾热AIR_'+tracks[current.rank[0]].title+(['_Top10','_Top5','_Top'+current.rank.length][kind])+'.png',{type:'image/png'})
       if(posterUrl)URL.revokeObjectURL(posterUrl);posterUrl=URL.createObjectURL(b);img.src=posterUrl
       share.hidden=true;try{if(navigator.share&&navigator.canShare?.({files:[file]}))share.hidden=false}catch{}out.disabled=share.disabled=false
       status.textContent='点图放大，可长按保存或转发给朋友'
      },'image/png')
    }catch(e){
      if(!good()||job!==rev)return
      for(const [k,image] of Object.entries(coverImgs))if(!image.naturalWidth)delete coverImgs[k]
      status.textContent='有封面还没加载好，请重试'
      share.hidden=true;out.textContent='重新生成';out.disabled=false;out.onclick=refresh
    }
 }
 box.onclick=()=>{box.classList.toggle('zoom');box.scrollTo(0,0)}
 share.onclick=async()=>{if(!file)return;try{await navigator.share({files:[file],title:'空气罐头 · 我最爱的艾热AIR歌曲'});record('share_image',{method:String([10,5,current.rank.length][kind])})}catch(e){if(e.name!=='AbortError')status.textContent='当前浏览器不支持分享，请先保存图片'}}
  const tabs=$$('.tabs button')
  tabs.forEach((b,j)=>b.onclick=()=>{kind=j;tabs.forEach((el,k)=>el.setAttribute('aria-pressed',String(k===j)));box.classList.remove('zoom');box.scrollTo(0,0);refresh()})
  $('#nickname').oninput=e=>{++rev;out.disabled=share.disabled=true;state.name=cut(e.target.value);if(!e.isComposing&&e.target.value!==state.name)e.target.value=state.name;save();clearTimeout(typing);typing=setTimeout(()=>{if(good())refresh()},140)}
  $('#nickname').onblur=e=>{e.target.value=state.name}
  refresh()
}
