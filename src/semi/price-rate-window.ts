export function priceRateWindow(total:number,size:number,start:number|null){
 const count=Math.min(total,Math.max(1,size));
 const maxStart=Math.max(0,total-count);
 const from=Math.min(maxStart,Math.max(0,start??maxStart));
 return {from,to:from+count,maxStart};
}

export function priceRateDomain(values:number[],full:boolean){
 const valid=values.filter(Number.isFinite);
 if(!valid.length)return {min:0,max:1};
 const lo=Math.min(...valid),hi=Math.max(...valid);
 if(full&&lo!==hi)return {min:Math.min(0,lo),max:Math.max(0,hi)};
 const pad=Math.max((hi-lo)*.12,.35);
 return {min:lo-pad,max:hi+pad};
}
