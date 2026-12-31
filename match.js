'use strict';
window.AirMatch=(()=>{
 const BASE=1500,UNIT=170,FIRST=32,STEP=10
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
   // The explicit final and subsequent direct challenges have the last word.
   if(log.length>=FIRST){
     let king=log[FIRST-1].w
     for(const g of log.slice(FIRST))if(g.a===king||g.b===king)king=g.w
     rank.splice(rank.indexOf(king),1);rank.unshift(king)
   }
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
 // Keep the five guaranteed entries in different opening matches.
 // Use a separate seeded random stream so a vote can influence the opponent,
 // but never a guaranteed song's slot. Old sessions retain their existing pairs.
 const mustPlay=['千里万里','第一回合 (Live)','千疮百孔','因为你','超级电脑']
 function openingPlan(tracks,seed,log,from=0){
   const slots=new Map()
   if(from>=12)return slots
   const already=new Set(log.slice(0,from).flatMap(g=>[g.a,g.b]))
   const pool=mustPlay.map(title=>tracks.findIndex(t=>t.title===title)).filter(i=>i>=0&&!already.has(i))
   const rand=random(seed^0x6a245db3)
   const count=Math.min(pool.length,12-from)
   shuffle(pool,rand)
   // Pick one slot in each of five disjoint windows, in shuffled order.
   for(let j=0;j<count;j++){
     const start=from+Math.floor(j*(12-from)/count)
     const end=from+Math.floor((j+1)*(12-from)/count)
     slots.set(start+Math.floor(rand()*(end-start)),pool[j])
   }
   return slots
 }
 // A log(2) bonus doubles relative weight in the Gumbel draw only.
 // Never feed popularity into the profile, standings, or knockout bracket.
 const popular=new Set(['星球坠落','乌云中'])
 function drawBonus(title){return popular.has(title)?Math.log(2):0}
 function next(tracks,seed,log,target=null,carry=[],guaranteedFrom=0,popularFrom=0){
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
     // Sample both places without replacement. A seeded lottery keeps a
     // taste match likely but gives every unplayed title a chance.
     const explore=k<2||k===5||k===9
     const pending=new Set(carry)
     const draw=(pool,second=null)=>{
       const diff=pool.some(i=>second===null||album(i)!==album(second))
       const score=i=>{
         if(second!==null&&diff&&album(i)===album(second))return -Infinity
         const weight=(pending.has(i)?2.55:0)+.52*fresh(i)
           +(k>=popularFrom?drawBonus(tracks[i].title):0)
           +(explore?0:(second===null?3.6:1.05)*pref[i])
           -(second===null?0:(explore?1.65:.48)*sim[second][i])
         return weight-Math.log(-Math.log(Math.max(1e-9,rand())))
       }
       return pool.map(i=>[i,score(i)]).sort((a,b)=>b[1]-a[1])[0][0]
     }
     const plan=k<guaranteedFrom?new Map():openingPlan(tracks,seed,log,guaranteedFrom)
     const reserve=new Set(plan.values()),free=unseen.filter(i=>!reserve.has(i))
     const fixed=plan.get(k)
     const first=fixed??draw(free)
     const pair=[first,draw(free.filter(i=>i!==first),first)]
     const card=build(...pair,k<2?'初见':'发现',explore?'试试不同的声音':'从没出场的歌里挑两首')
     card.route=fixed!=null?'点名':explore?'探索':'偏好'
     card.suggest=fixed!=null||explore||Math.abs(pref[card.a]-pref[card.b])<.0001?null:pref[card.a]>pref[card.b]?card.a:card.b
     return card
   }
   const met=(a,b)=>rows[a].op.includes(b)
   const age=i=>k-rows[i].last
   const contrast=(a,b)=>(album(a)===album(b)?-1.8:0)+.35*(1-sim[a][b])
   if(k<24){
     // All 24 entries get an independent comparison against the same record.
     // Alternate the two cohorts. Leave a different sleeve for the last pair.
     const loss=k%2===0?1:0
     const pool=rank.filter(i=>rows[i].games===1&&rows[i].loss===loss)
     const pick=pairs(pool,(a,b)=>{
       const rest=pool.filter(i=>i!==a&&i!==b)
       const sameEnd=rest.length===2&&album(rest[0])===album(rest[1])
       return .18*(age(a)+age(b))-.45*Math.abs(pref[a]-pref[b])
         +contrast(a,b)+rand()*.65-(sameEnd?4:0)-15*Math.max(0,4-Math.min(age(a),age(b)))
     })
     return build(...pick,loss?'返场':'再遇','换个对手，再听一轮')
   }
   if(k<FIRST){
     // Freeze qualification at 24. One place by strength of schedule, one
     // by a play-in. Both first-round cohorts are represented in qualifying.
     const qualifiers=standings(n,log.slice(0,24),seed)
     const undefeated=qualifiers.rank.filter(i=>!qualifiers.rows[i].loss)
     const split=qualifiers.rank.filter(i=>qualifiers.rows[i].wins===1)
     const returning=new Set(log.slice(0,12).map(other))
     const bye=split[0]
     if(k===24){
       const one=split[1],two=split.slice(2).find(i=>returning.has(i)!==returning.has(bye)&&!met(i,one))
        ??split.slice(2).find(i=>!met(i,one))??split[2]
       return build(one,two,'挑战','争夺最后一个八强席位')
     }
     const start=k<29?25:k<31?29:31
     const seeds=start===25?[...undefeated,bye,log[24].w]:log.slice(start===29?25:29,start).map(g=>g.w)
     const pool=seeds.filter(i=>rows[i].last<start)
     // Look ahead one bracket level so that a rematch is avoided whenever possible.
     const cost=(a,b)=>(met(a,b)?200:0)+(album(a)===album(b)?7:0)
     function future(p){
       if(!p.length)return 0
       const [a,...rest]=p
       return Math.min(...rest.map(b=>cost(a,b)+future(rest.filter(i=>i!==b))))
     }
     const pick=pairs(pool,(a,b)=>-cost(a,b)-future(pool.filter(i=>i!==a&&i!==b))-
       .55*Math.abs(seeds.indexOf(a)+seeds.indexOf(b)-seeds.length+1)
       -Math.max(0,2-Math.min(age(a),age(b)))*12+rand()*.2)
     const m=build(...pick,k===31?'巅峰':k<29?'八强':'四强',k===31?'最后一选，定下榜首':'胜者进入下一轮')
     m.route=k===31?'巅峰':'交锋'
     return m
   }
   const extra=(k-1-Math.max(FIRST-1,log.map(g=>!!g.checkpoint).lastIndexOf(true)))%STEP
   if(target!==null){
     return build(target,rank.find(i=>i!==target),'提名加赛','挑战当前榜首')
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
 return {round:next,standings,other,FIRST,STEP,profile,openingPlan}
})()
