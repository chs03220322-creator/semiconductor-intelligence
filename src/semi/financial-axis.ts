export type MemoryFinancialPoint={year:string;revenue?:number;op?:number;periodLabel?:string;revenueLow?:number;revenueHigh?:number;opLow?:number;opHigh?:number};
export type MemoryFinancialSeries={name:string;data:MemoryFinancialPoint[];color:string;currency:'KRW'|'USD'};
export type Metric='revenue'|'op';
export type Axis={min:number;max:number;ticks:number[]};

export const financialYear=(point:MemoryFinancialPoint)=>point.year.match(/\d{4}/)?.[0]??point.year;
export const clampFinancialStart=(start:number,total:number,count:number)=>Math.max(0,Math.min(start,total-count));
export const financialDragStart=(start:number,dx:number,pixelsPerPeriod:number,total:number,count:number)=>{
 const periods=Math.sign(dx)*Math.floor(Math.abs(dx)/Math.max(16,pixelsPerPeriod)+.5);
 return clampFinancialStart(start-periods,total,count);
};
export function financialTimeline(series:MemoryFinancialSeries[]){
 return [...new Set(series.flatMap(item=>item.data.map(financialYear)))].sort();
}
export function windowFinancialSeries(series:MemoryFinancialSeries[],years:string[]){
 return series.map(item=>{
  const byYear=new Map(item.data.map(point=>[financialYear(point),point]));
  return {...item,data:years.map(year=>byYear.get(year))};
 });
}
const isNumber=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
export function financialAxis(series:ReturnType<typeof windowFinancialSeries>,metric:Metric,fx:number){
 const values:number[]=[];
 for(const item of series){
  const scale=item.currency==='USD'?fx/1000:1;
  for(const point of item.data){
   if(!point)continue;
   const raw=metric==='revenue'?[point.revenue,point.revenueLow,point.revenueHigh]:[point.op,point.opLow,point.opHigh];
   values.push(...raw.filter(isNumber).map(n=>n*scale));
  }
 }
 return makeAxis(values);
}
function makeAxis(values:number[]):Axis|null{
 if(!values.length)return null;
 const min=Math.min(...values),max=Math.max(...values);
 const padding=Math.max((max-min)*.08, min===max?Math.max(Math.abs(min)*.04,.5):.005);
 const lower=min-padding,upper=max+padding;
 const approximate=(upper-lower)/4;
 const power=10**Math.floor(Math.log10(approximate));
 const step=([1,2,2.5,5,10].find(n=>n*power>=approximate)??10)*power;
 const first=Math.floor(lower/step), last=Math.ceil(upper/step);
 const ticks=Array.from({length:last-first+1},(_,i)=>Number(((first+i)*step).toPrecision(12)));
 return {min:ticks[0],max:ticks[ticks.length-1],ticks};
}
