function periodKey(period:string){
 const plain=period.trim().replace(/E$/i,'').trim();
 const monthly=plain.match(/^(\d{4}|\d{2})[.\-/](0?[1-9]|1[0-2])$/);
 if(monthly){
  const y=Number(monthly[1])+(monthly[1].length===2?2000:0);
  return {kind:'month',ordinal:y*12+Number(monthly[2])-1};
 }
 if(/^\d{4}$/.test(plain))return {kind:'year',ordinal:Number(plain)};
 return null;
}

export function supplyPointChange(period:string,value:number|undefined,previousPeriod:string,previous:number|undefined,comparable=true){
 if(!comparable||value===undefined||previous===undefined||!Number.isFinite(value)||!Number.isFinite(previous)||value<0||previous<=0)return null;
 const currentKey=periodKey(period),priorKey=periodKey(previousPeriod);
 const gap=currentKey&&priorKey&&currentKey.kind===priorKey.kind?currentKey.ordinal-priorKey.ordinal:null;
 if(gap!==null&&gap<=0)return null;
 const basis=gap===1&&currentKey?(currentKey.kind==='year'?'전년 대비':'전월 대비'):'직전 표시 시점 대비';
 const pct=(value-previous)/previous*100;
 if(!Number.isFinite(pct))return null;
 const rounded=Math.round(pct*10)/10;
 const rate=(rounded>0?'+':'')+rounded.toLocaleString('ko-KR',{maximumFractionDigits:1})+'%';
 return {basis,rate};
}
