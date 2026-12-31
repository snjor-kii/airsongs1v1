/* Stable, replayable two-loss draw. A loss in the upper pool never ejects a title. */
(function(root){
 function mix(n){n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0}
 function round(tracks,seed,history){
   const rows=tracks.map((song,id)=>({id,album:song.album,loss:0,wins:0,last:-1,side:0,seen:new Map()}))
   const eliminated=[]
   for(const [m,g] of history.entries()){
     const a=rows[g.a],b=rows[g.b],w=rows[g.w],l=w===a?b:a
     a.last=b.last=m; a.side++;b.side--;w.wins++;l.loss++
     a.seen.set(b.id,(a.seen.get(b.id)||0)+1);b.seen.set(a.id,(b.seen.get(a.id)||0)+1)
     if(l.loss===2) eliminated.push(l.id)
   }
   const live=rows.filter(x=>x.loss<2), N=tracks.length,m=history.length
   const upper=live.filter(x=>!x.loss), lower=live.filter(x=>x.loss)
   const total=2*N-2+(upper.length===0?1:0)
   if(live.length===1)return {done:true,rank:[live[0].id,...eliminated.reverse()],rows,total}
   const final=live.length===2,reset=final&&!upper.length
   let pool=live
   if(!final){
      // Clear first appearances, then interleave split pools to avoid fatigued rematches.
      if(upper.length<2)pool=lower
      else if(lower.length<2 || upper.some(x=>x.last<0))pool=upper
      else if(upper.length===2 && lower.length===2)pool=lower
      else pool=lower.length>upper.length || (lower.length===upper.length && lower.length>2 && m%2) ?lower:upper
   }
   const albums=new Map()
   for (const v of pool) if (v.last<0) albums.set(v.album,1+(albums.get(v.album)||0))
   let best=Infinity, left,right
   const rnd=(i,j)=>mix(seed ^ (i+19)*132689 ^ (j+1)*2677 ^ (m+1)*1030531)/4294967296
   for(const x of pool)for(const y of pool)if(x.id<y.id){
      const penalty=(x.seen.get(y.id)||0)*1500 + (x.last>=0&&x.last===m-1?55:0)+(y.last>=0&&y.last===m-1?55:0)
       +((x.last<0?0:1)+(y.last<0?0:1))*10000
       + (x.wins+y.wins)*42 + Math.abs(x.wins-y.wins)*10 + (x.album===y.album?24:0)
       - (x.last<0 && y.last<0 ? ((albums.get(x.album)||0)+(albums.get(y.album)||0))*.86:0)
       + (x.last+y.last+2)*.32 + rnd(x.id,y.id)*5
      if(penalty<best){best=penalty;left=x;right=y}
   }
   const last=history[m-1]
   const swap=(reset||last&&left.last===m-1&&right.last===m-1)?last.a===left.id:
     (left.side===right.side?rnd(right.id,left.id)<.5:left.side>right.side)
   if(swap)[left,right]=[right,left]
   return {a:left.id,b:right.id,total,final,reset,remaining:live.length,rows,
      label:reset?'决胜加赛':final?'冠军争夺战':live.length===3?'三强对决':pool===lower?'突围赛':m<Math.floor(N/2)?'初遇赛':'晋级赛'}
 }
 root.AirMatch={round}
})(typeof module==='object'?module.exports:window)
