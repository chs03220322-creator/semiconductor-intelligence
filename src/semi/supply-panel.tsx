'use client';

import {useState} from 'react';
import {ChartPointLabel} from './chart-point-label';
import {supplyPointChange} from './supply-point';

const colors=['#68c5d4','#e6a85c','#9b8bea','#62bd8b','#e183a2'];
type SupplySeries={name:string;values:readonly (number|undefined|null)[]};
const valid=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0;

export function SupplyPanel({title,unit,years,series,description,comparable=true}:{
 title:string;unit:string;years:string[];series:SupplySeries[];description:string;comparable?:boolean;
}){
 const [selected,setSelected]=useState<{period:number;company:number|null}>(()=>({period:years.length-1,company:null}));
 const [companyFocus,setCompanyFocus]=useState<number|null>(null);
 const index=Math.max(0,Math.min(selected.period,years.length-1));
 const w=700,h=220,l=62,r=24,t=16,b=35;
 const max=Math.max(1,...series.flatMap(item=>item.values.filter(valid)));
 const x=(i:number)=>l+i*(w-l-r)/Math.max(1,years.length-1);
 const y=(v:number)=>h-b-v/max*(h-b-t);
 const getChange=(company:number,i:number)=>{
  const item=series[company],v=item?.values[i],p=item?.values[i-1];
  return supplyPointChange(years[i]??'',valid(v)?v:undefined,years[i-1]??'',valid(p)?p:undefined,comparable);
 };
 const setPeriod=(i:number)=>setSelected(current=>({period:i,company:current.company!==null&&valid(series[current.company]?.values[i])?current.company:null}));
 const active=selected.company===null?null:series[selected.company];
 const activeValue=active?.values[index];
 const change=selected.company===null?null:getChange(selected.company,index);
 const togglePoint=(point:{period:number;company:number})=>setSelected(current=>
  current.period===point.period&&current.company===point.company?{period:point.period,company:null}:point);
 const selectNearest=(px:number,py:number,sx:number,sy:number)=>{
  const column=Math.max(0,Math.min(years.length-1,Math.round((px-l)*(years.length-1)/(w-l-r))));
  if(py>h-b+8){setPeriod(column);return}
  let best:{period:number;company:number}|null=null,gap=Infinity;
  series.forEach((item,j)=>item.values.slice(0,years.length).forEach((v,i)=>{
   if(!valid(v))return;
   const d=Math.hypot((x(i)-px)*sx,(y(v)-py)*sy);
   if(d<gap){gap=d;best={period:i,company:j}}
  }));
  if(best&&gap<=24)togglePoint(best);else setPeriod(column);
 };
 return <section className="panel semi-supply-chart" aria-label={title}>
  <h3>{title}</h3>
  <p className="muted">{description} · {unit}</p>
  <div aria-live="polite" className="semi-supply-values">
   {series.map((item,j)=>{
    const v=item.values[index],delta=getChange(j,index);
    return <span key={item.name} style={{color:colors[j%colors.length]}}>{item.name} {valid(v)?v.toLocaleString('ko-KR'):'미확보'} · {delta?delta.basis+' '+delta.rate:'비교값 없음'}</span>;
   })}
  </div>
  <div className="semi-supply-plot">
   <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title+' 그래프'}
    onClick={event=>{
     const point=(event.target as Element).closest('circle[data-supply-company]');
     if(point){
      togglePoint({period:Number(point.getAttribute('data-supply-index')),company:Number(point.getAttribute('data-supply-company'))});
      return;
     }
     const box=event.currentTarget.getBoundingClientRect();
     if(!box.width||!box.height)return;
     selectNearest((event.clientX-box.left)*w/box.width,(event.clientY-box.top)*h/box.height,box.width/w,box.height/h);
    }}>
    {Array.from({length:5},(_,i)=>{
     const v=max*i/4;
     return <g key={i}><line x1={l} x2={w-r} y1={y(v)} y2={y(v)} stroke="currentColor" opacity=".13"/><text x={l-8} y={y(v)+4} textAnchor="end" fontSize="12" fill="currentColor">{Number(v.toFixed(1))}</text></g>;
    })}
    {years.length>0&&<line x1={x(index)} x2={x(index)} y1={t} y2={h-b} stroke="currentColor" strokeDasharray="3 4" opacity=".5"/>}
    {series.map((item,j)=><g key={item.name} data-company-series={item.name} data-emphasized={companyFocus===j} opacity={companyFocus!==null&&companyFocus!==j ? 0.24 : 1}>
     {item.values.slice(1,years.length).map((v,i)=>{
      const prev=item.values[i];
      return valid(v)&&valid(prev)?<line key={i} x1={x(i)} y1={y(prev)} x2={x(i+1)} y2={y(v)} stroke={colors[j%colors.length]} strokeWidth={companyFocus===j?5:3} strokeDasharray={years[i+1]?.includes('E')?'6 4':undefined}/>:null;
     })}
     {item.values.slice(0,years.length).map((v,i)=>valid(v)?<circle key={i} data-supply-point={item.name} data-supply-company={j} data-supply-index={i} data-period={years[i]} cx={x(i)} cy={y(v)} r={index===i?(selected.company===j?7:5):3} fill={colors[j%colors.length]}/>:null)}
    </g>)}
    {years.map((year,i)=><text key={year} x={x(i)} y={h-8} textAnchor="middle" fill="currentColor" fontSize="13">{year}</text>)}
   </svg>
   {active&&selected.company!==null&&valid(activeValue)&&<ChartPointLabel x={100*x(index)/w} y={100*y(activeValue)/h} flipAt={26}
    color={colors[selected.company%colors.length]} text={active.name+'('+(change?.rate??'비교값 없음')+')'}/>}
  </div>
  {active&&<p role="status" className="semi-supply-basis">{years[index]} · {active.name} · {change?change.basis+' '+change.rate:'비교값 없음'}</p>}
  <div className="line-labels" aria-label="기업 선택">{series.map((item,j)=><button type="button" key={item.name} aria-pressed={companyFocus===j}
   className={companyFocus===j?'chosen':''} onClick={()=>{setCompanyFocus(companyFocus===j?null:j);togglePoint({period:index,company:j});}}><span style={{color:colors[j%colors.length]}} aria-hidden="true">● </span>{item.name}</button>)}</div>
  <div className="line-labels" aria-label="기간 선택">{years.map((year,i)=><button type="button" key={year} className={i===index?'chosen':''} aria-pressed={i===index} onClick={()=>setPeriod(i)}>{year}</button>)}</div>
 </section>;
}
