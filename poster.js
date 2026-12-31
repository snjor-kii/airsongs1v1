'use strict';
// Use the same artwork and rank as the listening screen. No network resources.
function printSheet(type,game=current,person=state,getImage=cover){
 const count=[10,5,game.rank.length][type],ids=game.rank.slice(0,count),king=ids[0],star=tracks[king]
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
 function img(id,X,Y,d){c.drawImage(getImage(id,id===king),X,Y,d,d)}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 fill(0,0,W,H,gradient(0,0,W,H,['#174467','#0b2036','#050f1c','#0b2441']))
 const gloss=c.createRadialGradient(W,0,1,W,0,1150)
 gloss.addColorStop(0,'#589fd553');gloss.addColorStop(1,'#28497000');fill(0,0,W,H,gloss)
 let r=3468
 for(let j=0;j<27000;j++){r=(Math.imul(1664525,r)+1013904223)>>>0;let xx=r%W;r=(Math.imul(1664525,r)+1013904223)>>>0;fill(xx,r%H,1.8,1.8,j%2?'#ffffff0e':'#00000016')}
 const nick=person.name.trim()
 const lockup=document.getElementById('cupMark')
 if(lockup?.naturalWidth)c.drawImage(lockup,x,26,546,118)
 else{
   txt('艾热AIR SONG CUP',x,68,62,white,900,'left',646)
   txt('R U M B L E   I N   T H E   A I R',x,123,25,accent,800,'left',575)
 }
 c.save();c.translate(W-x-4,86);c.transform(1,0,-.14,1,0,0)
 const numWidth=count>9?89:48
 ;['#428ec9','#65b6ee',accent].forEach((color,j)=>fill(-numWidth-158+j*15,-18,9,40,color))
 txt('TOP',-numWidth-8,3,44,white,900,'right',103)
 num(String(count),0,7,98,accent,'right',numWidth)
 c.restore()
 // The leading jacket and the first title share a single square.
 c.save();c.shadowColor='#00000046';c.shadowBlur=50;c.shadowOffsetY=23
 fill(x,y,w,end-y,ink);c.restore()
 c.save();c.beginPath();c.rect(x,y,w,w);c.clip()
 const face=getImage(king,true),size=face.naturalWidth||face.width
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
   num(String(j+2).padStart(2,'0'),x+116,row+51,45,'#e0f2ff')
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
 const date=person.date.replaceAll('-','.')
 if(nick)txt(nick+'   /   '+date,W-x,end+74,29,'#c9e3f8',500,'right',570)
 else num('AIRCANS.TOP     /     '+date,W-x,end+75,34,muted,'right')
 return cv
}
// A fragment carries just what is printed. Neither the poster image nor the
// original game state needs to be stored on a server to open it elsewhere.
function posterLink(ids,nick,date){
 const page=new URL('poster.html',location.href)
 const data=JSON.stringify([1,ids,nick,date])
 const bytes=new TextEncoder().encode(data)
 page.hash=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 return page.href
}
function posterData(hash){
 const value=hash.slice(1)
 if(!/^[A-Za-z0-9_-]{1,1500}$/.test(value))throw Error('invalid poster')
 const data=atob(value.replaceAll('-','+').replaceAll('_','/'))
 const [version,ids,nick,date]=JSON.parse(new TextDecoder().decode(Uint8Array.from(data,ch=>ch.charCodeAt(0))))
 if(version!==1||!Array.isArray(ids)||ids.length<1||ids.length>tracks.length||
   ids.some(i=>!Number.isInteger(i)||i<0||i>=tracks.length)||new Set(ids).size!==ids.length||
   typeof nick!=='string'||Array.from(nick).length>12||
   typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('invalid poster')
 return {rank:ids,name:nick,date}
}
const posterInWeChat=/MicroMessenger/i.test(navigator.userAgent)
async function posterReady(image){
 if(image.complete&&image.naturalWidth)return
 if(image.decode){await image.decode();return}
 if(image.complete&&!image.naturalWidth)throw Error('missing image')
 await new Promise((ok,fail)=>{
   image.addEventListener('load',ok,{once:true})
   image.addEventListener('error',fail,{once:true})
 })
}
async function posterAssets(ids,getImage){
 const images=ids.map((id,n)=>getImage(id,n===0))
 images.push(document.getElementById('aircansMark'))
 const mark=document.getElementById('cupMark')
 if(mark?.tagName==='IMG')await posterReady(mark).catch(()=>{})
 await Promise.all([...new Set(images)].map(posterReady))
 await document.fonts?.load('36px Deck').catch(()=>{})
}
function posterFileName(ids){
 const title=tracks[ids[0]].title.replace(/[\\/:*?"<>|]/g,'-')
 return '艾热AIR_SONG_CUP_'+title+'_Top'+ids.length+'.png'
}
function downloadPoster(url,name){
 const a=document.createElement('a')
 a.href=url;a.download=name
 document.body.appendChild(a);a.click();a.remove()
}
function posterJPEG(canvas){
 // A standard image element with a self-contained source permits the native
 // long-press menu. Do not ask the WeChat downloader to retrieve a blob URL.
 const data=canvas.toDataURL('image/jpeg',.95)
 if(!data.startsWith('data:image/'))throw Error('empty image')
 return data
}
function posterPNG(canvas){
 return new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('empty poster')),'image/png'))
}
async function copyPosterLink(field,note){
 const link=field.value
 try{
   await navigator.clipboard.writeText(link)
   note.textContent='已复制，请粘贴到手机浏览器打开'
   return
 }catch{}
 field.hidden=false
 field.focus();field.select();field.setSelectionRange(0,link.length)
 let copied=false
 try{copied=document.execCommand('copy')}catch{}
 if(copied){field.blur();field.hidden=true}
 note.textContent=copied?'已复制，请粘贴到手机浏览器打开':'请长按下方链接复制，再粘贴到浏览器打开'
}
let sheetCount=0
async function showPoster(){
 record('poster',{king:current.rank[0]})
 const stamp=++sheetCount
 let kind=0,file=null,rev=0,typing,posterUrl='',visibleIds=[]
 const wx=posterInWeChat
 const saveText=wx?'查看大图':'保存图片'
 const tip=wx?'长按海报，选择「保存图片」':'点图放大，可长按保存或转发给朋友'
 openSheet('<div class="posterBox"><div class="paperView"><img id="sheetImg" alt="我的艾热AIR SONG CUP 排名"></div><div class="posterForm"><div class="eyebrow">AIRCANS / RESULTS</div><h2 id="sheetTitle">艾热AIR SONG CUP</h2><p>选一个榜单长度，签上你的名字。</p><div class="tabs"><button aria-pressed="true">Top 10</button><button aria-pressed="false">Top 5</button><button aria-pressed="false">全部 '+current.rank.length+' 首</button></div><label class="labelRow">署名<input id="nickname" autocomplete="off" placeholder="选填 · 最多 12 字" value="'+esc(state.name)+'" maxlength="24"></label><div class="saveRow"><button id="shareBtn" class="smallBtn" hidden disabled>'+icon('share')+'分享图片</button><button id="download" class="bigBtn" disabled>'+saveText+'</button></div><div class="saveHint"><span class="status" role="status">正在生成海报…</span><button id="saveHelp" type="button" aria-expanded="false" aria-controls="saveOptions" hidden>保存失败？</button></div><div id="saveOptions" hidden><div id="saveNote" role="status">打开海报页，点右上角「···」用浏览器下载。链接包含这张海报的排名、署名和日期。</div><input id="saveLink" aria-label="海报链接" readonly hidden><div class="saveOptionsRow"><a id="posterPageLink" class="bigBtn">打开海报页</a><button id="copyPoster" class="smallBtn">复制链接</button></div></div></div></div>','poster')
 const sheet=$('#sheet'),img=$('#sheetImg'),box=$('.paperView'),out=$('#download'),share=$('#shareBtn'),status=$('.status')
 const help=$('#saveHelp'),options=$('#saveOptions'),field=$('#saveLink'),note=$('#saveNote'),defaultNote=note.textContent
 const good=()=>stamp===sheetCount&&img.isConnected&&sheet.open
 if(wx)sheet.classList.add('wechat')
 const dispose=()=>{if(posterUrl)URL.revokeObjectURL(posterUrl);posterUrl='';file=null}
 sheet.addEventListener('close',()=>{++rev;clearTimeout(typing);dispose()},{once:true})
 function showHelp(open){
   help.setAttribute('aria-expanded',String(open));options.hidden=!open
   if(open)options.scrollIntoView({block:'nearest'})
 }
 help.onclick=()=>showHelp(options.hidden)
 $('#copyPoster').onclick=()=>copyPosterLink(field,note)
 function zoom(){
   if(out.disabled||!visibleIds.length)return
   const on=box.classList.toggle('zoom')
   box.scrollTo(0,0)
   if(wx){
     sheet.classList.toggle('posterFocus',on)
     out.textContent=on?'返回编辑':saveText
     sheet.scrollTop=0;showHelp(false)
   }
 }
 box.onclick=zoom
 const saveImage=()=>{
   if(!visibleIds.length)return
   if(wx){zoom();return}
   if(!posterUrl)return
   record('save_image',{method:String(visibleIds.length)})
   downloadPoster(posterUrl,posterFileName(visibleIds))
   status.textContent='若没有自动下载，可长按或右键保存上方图片'
 }
 function pending(){
   visibleIds=[];out.disabled=share.disabled=true
   share.hidden=help.hidden=true;showHelp(false)
   field.value='';$('#posterPageLink').removeAttribute('href');field.hidden=true;note.textContent=defaultNote
   status.textContent='正在生成海报…'
   img.style.visibility='hidden'
 }
 async function refresh(){
   clearTimeout(typing);const job=++rev
   pending()
   const ids=current.rank.slice(0,[10,5,current.rank.length][kind])
   const name=state.name.trim(),date=state.date
   // Keep the alternate route even if this WebView fails to decode the image.
   try{
     if(/^https?:$/.test(location.protocol)&&(wx||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))){
       field.value=posterLink(ids,name,date)
       $('#posterPageLink').href=field.value
       help.hidden=false
     }
   }catch{}
   let newURL=''
   try{
     await posterAssets(ids,cover)
     if(!good()||job!==rev)return
     const cv=printSheet(kind)
     let data,blob
     try{
       if(wx)data=posterJPEG(cv)
       else blob=await posterPNG(cv)
     }finally{cv.width=cv.height=1}
     if(!good()||job!==rev)return
     if(blob)newURL=URL.createObjectURL(blob)
     img.src=data||newURL
     await posterReady(img)
     if(!good()||job!==rev)return
     dispose()
     posterUrl=newURL;newURL=''
     visibleIds=ids;img.style.visibility=''
     if(!wx&&navigator.share&&navigator.canShare){
       try{
         file=new File([blob],posterFileName(ids),{type:'image/png'})
         share.hidden=!navigator.canShare({files:[file]})
       }catch{file=null}
     }
     out.textContent=saveText;out.onclick=saveImage
     out.disabled=share.disabled=false;status.textContent=tip
   }catch(e){
     if(!good()||job!==rev)return
     for(const [k,image] of Object.entries(coverImgs))if(!image.naturalWidth)delete coverImgs[k]
     status.textContent='海报生成失败，请重试'
     share.hidden=true;out.textContent='重新生成';out.disabled=false;out.onclick=refresh
   }finally{if(newURL)URL.revokeObjectURL(newURL)}
 }
 share.onclick=async()=>{
   if(!file)return
   try{await navigator.share({files:[file],title:'艾热AIR SONG CUP · 我的排名'});record('share_image',{method:String(visibleIds.length)})}
   catch(e){if(e.name!=='AbortError')status.textContent='当前浏览器不支持分享，请先保存图片'}
 }
 const tabs=$$('.tabs button')
 tabs.forEach((b,j)=>b.onclick=()=>{
   if(kind===j)return
   kind=j;tabs.forEach((el,k)=>el.setAttribute('aria-pressed',String(k===j)))
   box.classList.remove('zoom');box.scrollTo(0,0);refresh()
 })
 $('#nickname').oninput=e=>{
   ++rev;pending();state.name=cut(e.target.value)
   if(!e.isComposing&&e.target.value!==state.name)e.target.value=state.name
   save();clearTimeout(typing);typing=setTimeout(()=>{if(good())refresh()},140)
 }
 $('#nickname').onblur=e=>{e.target.value=state.name}
 return refresh()
}

// Separate static export page. It does not run app.js, preload audio, modify
// saved sessions, or send feedback. Only the requested poster covers load.
async function restorePoster(){
 const image=document.getElementById('standalonePoster')
 const hint=document.getElementById('posterHint')
 const saveButton=document.getElementById('saveOriginal')
 const sizeText=document.getElementById('posterSize')
 let data
 try{data=posterData(location.hash)}
 catch{hint.textContent='链接不完整，请回到榜单重新复制海报链接。';return}
 const loaded=new Map()
 const getImage=(i,hero)=>{
   const t=tracks[i],key=hero?(t.hd||t.cover):(t.thumb||t.cover)
   if(!loaded.has(key)){
     const pic=new Image()
     pic.src=key;loaded.set(key,pic)
   }
   return loaded.get(key)
 }
 const ids=data.rank
 sizeText.textContent='TOP '+ids.length+'  /  '+data.date.replaceAll('-','.')
 try{
   await posterAssets(ids,getImage)
   const canvas=printSheet(2,data,data,getImage)
   if(posterInWeChat){
     image.src=posterJPEG(canvas)
     hint.textContent='长按海报保存，或点右上角「···」用浏览器打开。'
   }else{
     const png=await posterPNG(canvas)
     image.src=URL.createObjectURL(png)
     saveButton.onclick=()=>downloadPoster(image.src,posterFileName(ids))
     saveButton.hidden=false
     hint.textContent='可下载高清原图，也可以长按图片保存。'
   }
   canvas.width=canvas.height=1
   await posterReady(image)
   image.hidden=false
 }catch{
   hint.textContent='图片未能加载，请检查网络后再试。'
   saveButton.hidden=false;saveButton.textContent='重新加载'
   saveButton.onclick=()=>location.reload()
 }
}
if(document.getElementById('standalonePoster')){
 window.addEventListener('hashchange',()=>location.reload())
 restorePoster()
}
