const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function chartMonth(period:string){
 const match=period.match(/^([A-Za-z]{3})\s+(20)?(\d{2})$/);
 if(!match)return null;
 const month=months.findIndex(m=>m.toLowerCase()===match[1].toLowerCase())+1;
 return month?{year:2000+Number(match[3]),month}:null;
}
export function orderPriceMonths(periods:string[]){
 const keys=periods.map(label=>({label,month:chartMonth(label)}));
 if(keys.some(x=>!x.month))return periods;
 return keys.sort((a,b)=>a.month!.year-b.month!.year||a.month!.month-b.month!.month).map(x=>x.label);
}
export function isUsdPriceSeries(unit:string){return /^USD\/(?:chip|wafer)$/i.test(unit);}

export function compactChartPeriod(period:string,periodLabel?:string){
 const date=chartMonth(period);
 if(date)return String(date.year).slice(-2)+'.'+String(date.month).padStart(2,'0');
 const quarter=period.match(/^([1-4])Q(?:20)?(\d{2})$/i);
 if(quarter)return quarter[2]+'.'+quarter[1]+'Q';
 const ytd=period.match(/^20(\d{2})\s+YTD$/i);
 if(ytd){
  const range=periodLabel?.match(/([1-4])Q\s*[~–-]\s*([1-4])Q/);
  return range?ytd[1]+'.'+range[1]+'–'+range[2]+'Q 누계':ytd[1]+'년 누계';
 }
 const fiscal=period.match(/^FY20(\d{2})([EF]?)$/i);
 if(fiscal)return 'FY'+fiscal[1]+fiscal[2];
 return period;
}

export function compactTrillions(value:number){
 return value.toLocaleString('ko-KR',{maximumFractionDigits:2})+'조';
}


type PriorPrice={year:string;value:number|undefined};
export function formatPriceChange(period:string,amount:number,previous?:PriorPrice|null){
 if(!previous||previous.value===undefined||previous.value<=0||!Number.isFinite(previous.value)||!Number.isFinite(amount))return '이전 가격 없음';
 const currentMonth=chartMonth(period),earlierMonth=chartMonth(previous.year);
 const adjacent=currentMonth&&earlierMonth&&(currentMonth.year-earlierMonth.year)*12+currentMonth.month-earlierMonth.month===1;
 const prefix=adjacent?'전월 대비 ':'직전 공개월 대비 ';
 const rate=Number(((amount-previous.value)/previous.value*100).toFixed(2));
 if(rate===0)return prefix+'0% (변동 없음)';
 return prefix+Math.abs(rate).toLocaleString('ko-KR',{maximumFractionDigits:2})+'% '+(rate>0?'증가':'감소');
}

export function formatPricePoint(period:string,name:string,amount:number,previous?:PriorPrice|null){
 const product=name.replace(/(?:\s*\([^)]*\)\s*)+$/u,'').trim();
 return {
  heading:compactChartPeriod(period)+' '+product,
  detail:'('+formatPriceChange(period,amount,previous).replace(' (변동 없음)','')+')',
 };
}

export function formatSeriesPoint(period:string,name:string,amount:number,unit:string,previous?:PriorPrice|null){
 const stamp=compactChartPeriod(period);
 if(!isUsdPriceSeries(unit)){
  const value=unit==='조 원'?compactTrillions(amount):amount.toLocaleString('ko-KR',{maximumFractionDigits:2})+' '+unit;
  return stamp+' '+name+'('+value+')';
 }
 const product=name.replace(/(?:\s*\([^)]*\)\s*)+$/u,'').trim();
 return stamp+' '+product+' · '+formatPriceChange(period,amount,previous);
}

/** Rates compare each product against its own preceding observed quote, not an index or another product. */
export function previousPriceRates(periods:string[],quotes:ReadonlyMap<string,number>){
 const rates=new Map<string,number>();
 let previous:number|undefined;
 for(const period of orderPriceMonths(periods)){
  const value=quotes.get(period);
  if(value===undefined||!Number.isFinite(value)||value<0)continue;
  if(previous!==undefined&&previous>0){
   const rate=(value-previous)/previous*100;
   if(Number.isFinite(rate))rates.set(period,rate);
  }
  previous=value;
 }
 return rates;
}

export function formatRateAxis(value:number){
 const clean=Number(value.toFixed(2));
 return (clean>0?'+':'')+clean.toLocaleString('ko-KR',{maximumFractionDigits:2})+'%';
}
