'use strict';
window.AirMatch=(()=>{
 const BASE=1500,UNIT=170,FIRST=24,STEP=10
 const other=g=>g.a===g.w?g.b:g.a
 const idPair=(a,b)=>a<b?a+'-'+b:b+'-'+a
 function random(seed){
   let x=(seed+1269)>>>0
   return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
 }
 function shuffle(arr,rand){
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
  return arr
 }
 // Ridge-regularised Bradley–Terry. Solve the MAP equations from scratch to make
 // undo exact and identical sets of choices independent of presentation order.
 function standings(n,log,seed=0){
   const rand=random(seed),rows=Array.from({length:n},(_,i)=>({i,wins:0,loss:0,sides:0,last:-10,tie:rand(),games:0,op:[],beat:[],lostTo:[]}))
   const edges=log.map(({a,b,w},k)=>{
     const l=w===a?b:a
     rows[w].wins++;rows[l].loss++;rows[a].sides++;rows[b].sides--
     rows[w].beat.push(l);rows[l].lostTo.push(w)
     for(const x of [a,b]){rows[x].op.push(x===a?b:a);rows[x].last=k;rows[x].games++}
     return [w,l]
   })
   const x=new Float64Array(n),grad=new Float64Array(n),diag=new Float64Array(n)
   // The Hessian is a weighted Laplacian plus 2I. Damped diagonal
   // Newton updates converge even when particular pairs occur repeatedly.
   for(let k=0;k<120;k++){
     for(let i=0;i<n;i++){grad[i]=-2*x[i];diag[i]=2}
     for(const [w,l] of edges){
       const q=1/(1+Math.exp(x[w]-x[l])),h=q*(1-q)
       grad[w]+=q;grad[l]-=q;diag[w]+=h;diag[l]+=h
     }
     let d=0
     for(let i=0;i<n;i++){
       const delta=.84*grad[i]/diag[i];x[i]+=delta;d=Math.max(d,Math.abs(delta))
     }
     if(d<1e-10)break
   }
   for(const r of rows){
     r.raw=BASE+UNIT*x[r.i];r.score=Math.round(r.raw)
     r.uncertainty=1/Math.sqrt(diag[r.i])
   }
   const rank=rows.map(r=>r.i).sort((a,b)=>{
     const A=rows[a],B=rows[b],diff=Math.round(B.raw*1e6)-Math.round(A.raw*1e6)
     return diff || B.wins-A.wins || A.loss-B.loss || A.tie-B.tie
   })
   // Preserve unambiguous preferences. Within a cycle, or where no
   // head-to-head evidence exists, the fitted scores decide the order.
   const reach=rows.map(r=>new Set(r.beat))
   for(const set of reach)for(const id of set)for(const x of rows[id].beat)set.add(x)
   const clear=rows.map(r=>rank.filter(i=>reach[i].has(r.i)&&!reach[r.i].has(i)))
   const waiting=new Set(rank)
   const order=[]
   while(waiting.size){
     const id=rank.find(i=>waiting.has(i)&&clear[i].every(j=>!waiting.has(j)))
     rows[id].rescued=order.length<rank.indexOf(id)
     rows[id].above=clear[id]
     order.push(id);waiting.delete(id)
   }
   rank.splice(0,rank.length,...order.filter(i=>rows[i].games))
   for(const row of rows)if(!row.games)row.pos=-1
   rank.forEach((i,k)=>{rows[i].pos=k})
   return {rows,rank}
 }

 // The taste model can order invitations. It cannot change a rating or place.
 // Song tags are descriptive annotations of these clips. No album or popularity feature.
 const cache=new WeakMap()
 function similarity(t){
   if(cache.has(t))return cache.get(t)
   const wt=[1,.8,.55,.7,1,.8,.8],features=new Map()
   for(const s of t)for(const id of s.tags)if(!features.has(id))features.set(id,features.size)
   const v=t.map(s=>{
     const x=new Float64Array(features.size)
     s.tags.forEach((key,j)=>x[features.get(key)]=wt[j]??.8)
     const size=Math.hypot(...x)||1
     return x.map(z=>z/size)
   })
   const sim=v.map(a=>v.map(b=>a.reduce((acc,x,j)=>acc+x*b[j],0)))
   cache.set(t,{v,sim});return {v,sim}
 }
 function profile(t,log){
   const {v,sim}=similarity(t)
   const w=new Float64Array(v[0].length),delta=new Float64Array(w.length)
   const seen=new Map()
   // Diminish evidence from replays of the same pair in extension rounds.
   for(const {a,b} of log){const p=idPair(a,b);seen.set(p,(seen.get(p)||0)+1)}
   const data=log.map(g=>{
      const a=v[g.w],b=v[other(g)]
      return [a.map((z,i)=>z-b[i]),1/Math.sqrt(seen.get(idPair(g.a,g.b)))]
   })
   const step=1/(1.6+.5*log.length)
   for(let it=0;it<30&&log.length;it++){
      for(let j=0;j<w.length;j++)delta[j]=-1.6*w[j]
      for(const [x,weight] of data){
         let z=0
         for(let j=0;j<w.length;j++)z+=x[j]*w[j]
         const q=weight/(1+Math.exp(z))
         for(let j=0;j<w.length;j++)delta[j]+=q*x[j]
      }
      for(let j=0;j<w.length;j++)w[j]+=step*delta[j]
   }
   const norm=Math.hypot(...w)
   // Cosine, shrunk towards neutral while votes are few or contradictory.
   const pref=v.map(x=>x.reduce((acc,y,j)=>acc+y*w[j],0)/(norm+.37))
   return {pref,sim}
 }
 function next(tracks,seed,log,target=null,carry=[]){
   const n=tracks.length,k=log.length,{rank,rows}=standings(n,log,seed)
   const rand=random(seed+Math.imul(k+1,883))
   const build=(a,b,label,why)=>{
     const swap=rows[a].sides>rows[b].sides || (rows[a].sides===rows[b].sides&&rand()<.5)
     return {a:swap?b:a,b:swap?a:b,label,why,rows,rank,number:k<FIRST?k+1:(k-FIRST)%STEP+1,total:k<FIRST?FIRST:STEP}
   }
   const {pref,sim}=profile(tracks,log)
   const recent=log.slice(-2).flatMap(g=>[g.a,g.b])
   const fresh=i=>1-Math.max(0,...recent.map(j=>sim[i][j]))
   const unseen=rows.filter(r=>!r.games).map(r=>r.i)
   const album=i=>tracks[i].cover
   const pairs=(pool,criterion)=>{
     let best=-Infinity,pick
     for(let j=0;j<pool.length;j++)for(let m=0;m<j;m++){
       const a=pool[j],b=pool[m],z=criterion(a,b)
       if(z>best){pick=[a,b];best=z}
     }
     if(!pick)throw Error('无法生成对局')
     return pick
   }
   if(k<12){
     // Leave enough distinct sleeves for the remaining first appearances.
     const stock=new Map()
     for(const i of unseen)stock.set(album(i),(stock.get(album(i))||0)+1)
     const slots=11-k
     const explore=k<2||k===5||k===9
     const pending=new Set(carry.filter(i=>!rows[i].games))
     const pair=pairs(unseen,(a,b)=>{
       let remaining=0
       for(const [art,q] of stock)remaining+=Math.min(slots,q-(art===album(a))-(art===album(b)))
       const diversity=1-sim[a][b],spread=fresh(a)+fresh(b)
       const taste=explore?0:2.7*Math.max(pref[a],pref[b])+.68*Math.min(pref[a],pref[b])
       const rare=explore?spread*.49+diversity*.55:spread*.27+diversity*.27
       const bonus=(pending.has(a)+pending.has(b))*(pending.size>slots*2?7:pending.size>slots?5:.52)
       return bonus+taste+rare+rand()*(explore?1.35:.49)-(album(a)===album(b)?9:0)-12*Math.max(0,2*slots-remaining)
     })
     const card=build(...pair,k<2?'初见':'发现',explore?'试试不同的声音':'从没出场的歌里挑两首')
     card.route=explore?'探索':'偏好'
     card.suggest=explore||Math.abs(pref[card.a]-pref[card.b])<.0001?null:pref[card.a]>pref[card.b]?card.a:card.b
     return card
   }
   const met=(a,b)=>rows[a].op.includes(b)
   const age=i=>k-rows[i].last
   const contrast=(a,b)=>(album(a)===album(b)?-1.8:0)+.35*(1-sim[a][b])
   if(k<FIRST){
     if(k===22){
       // A second, independent comparison for the songs beaten by contenders.
       const losers=rank.filter(i=>rows[i].loss===1)
       const chance=i=>rows[i].lostTo.reduce((acc,j)=>Math.max(acc,6/(1+rows[j].pos)),0)
       const pick=pairs(losers,(a,b)=>{
         if(met(a,b))return -Infinity
         return [a,b].reduce((val,i)=>val+chance(i)+1.3*pref[i]+(rows[i].games===1?2.2:0)
           +.2*rows[i].wins-15*Math.max(0,4-age(i)),0)+contrast(a,b)+rand()*.32
       })
       return build(...pick,'返场','输给强手的歌再比一场')
     }
     const alive=rank.filter(i=>!rows[i].loss)
     const pick=pairs(alive,(a,b)=>{
       const gap=Math.min(age(a),age(b))
       // Complete each level before repeating a winner. Prefer longer breaks.
       return -100*(rows[a].games+rows[b].games)-20*Math.max(0,4-gap)
         +.27*(age(a)+age(b))+contrast(a,b)-.6*Math.min(pref[a],pref[b])+rand()*.42
     })
     return build(...pick,k===23?'巅峰':k<18?'再遇':'交锋',k===23?'最后两首全胜歌曲':'你选过的歌换个对手')
   }
   const extra=(k-1-Math.max(23,log.map(g=>!!g.checkpoint).lastIndexOf(true)))%STEP
   if(target!==null){
     const rivals=rank.filter(i=>i!==target)
     // A nomination can challenge the leader. When the leader is nominated,
     // let the highest placed available alternative challenge it instead.
     const opponent=!rows[target].games?rivals[0]:(rivals.find(i=>!met(target,i)&&age(i)>1&&rows[i].pos<5)??rivals[0])
     return build(target,opponent,'提名加赛','你提名的歌和榜单前列交手')
   }
   if(unseen.length && extra<9){
     const cmp=(a,b)=>pref[b]-pref[a]+.33*(fresh(b)-fresh(a))
     const a=unseen.sort(cmp)[0]
     if(unseen.length>1 && (unseen.length>4 || extra%3===0)){
       const b=unseen.slice(1).sort((i,j)=>cmp(i,j)+.53*(sim[a][i]-sim[a][j])+2*((album(a)===album(i))-(album(a)===album(j))))[0]
       return build(a,b,'发现','让还没登场的歌先来')
     }
     const b=rank.find(i=>age(i)>=4&&album(i)!==album(a)&&rows[i].pos>0)??rank[0]
     return build(a,b,'挑战','新歌挑战榜单')
   }
   const mode=['回听','挑战','排位','回听','挑战','排位','回听','挑战','排位','巅峰'][extra]
   const pick=pairs(rank,(a,b)=>{
     const A=rows[a],B=rows[b],hi=Math.min(A.pos,B.pos),lo=Math.max(A.pos,B.pos)
     const chance=r=>r.lostTo.reduce((acc,i)=>Math.max(acc,4/(1+rows[i].pos)),0)
     const gap=Math.min(age(a),age(b))
     let z=contrast(a,b)+rand()*.38-300*Math.max(0,4-gap)-(met(a,b)?180:0)
     z+=1.1*(pref[a]+pref[b])-Math.abs(A.raw-B.raw)/95
     if(A.above.includes(b)||B.above.includes(a))z-=3
     if(mode==='巅峰')z+=(hi===0?35:0)-lo*2-hi
     if(mode==='排位')z+=8-.9*(Math.abs(hi-3)+Math.abs(lo-5))
     if(mode==='回听')z+=chance(A)+chance(B)-2.1*(A.games+B.games)
     if(mode==='挑战')z+=(hi<5&&lo>=5?6:0)+chance(A)+chance(B)-.4*Math.abs(hi-2)-.13*lo
     if(extra>=6&&extra<=8&&hi===0)z-=25
     return z
   })
   return build(...pick,mode,'换个对手，看看排名会不会变')
 }
 return {round:next,standings,other,FIRST,STEP,profile}
})()
