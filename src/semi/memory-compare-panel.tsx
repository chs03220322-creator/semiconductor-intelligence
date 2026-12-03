'use client';
import {ChartPointLabel} from './chart-point-label';
import {compactChartPeriod,compactTrillions} from './chart-point-format';
import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {clampFinancialStart,financialAxis,financialDragStart,financialTimeline,financialYear,windowFinancialSeries,type Axis,type MemoryFinancialPoint,type MemoryFinancialSeries,type Metric} from './financial-axis';

export function MemoryComparePanel({title,subtitle,series,forecast=false,fx,findPreviousPeriodPoint,yoyChange}:{
 title:string;subtitle:string;series:MemoryFinancialSeries[];forecast?:boolean;fx:number;
 findPreviousPeriodPoint:(data:MemoryFinancialPoint[],point:MemoryFinancialPoint)=>MemoryFinancialPoint|null;
 yoyChange:(current:number|undefined,previous:number|undefined)=>number|null;
}){
 const [metric,setMetric]=useState<Metric>('revenue');
 const [selected,setSelected]=useState<{company:string;index:number}|null>(null);
 const [focusedCompany,setFocusedCompany]=useState<string|null>(null);
 const years=financialTimeline(series);
 const maxZoom=years.length;
 const [zoom,setZoom]=useState(Math.min(maxZoom,forecast?4:5));
 const [start,setStart]=useState(forecast?0:maxZoom-zoom);
 const first=clampFinancialStart(start,maxZoom,zoom);
 const visibleYears=years.slice(first,first+zoom);
 const shown=windowFinancialSeries(series,visibleYears);
 const axis=financialAxis(shown,metric,fx);
 const chart=useRef<HTMLDivElement>(null);
 const [chartWidth,setChartWidth]=useState(730);
 useEffect(()=>{
  const node=chart.current;
  if(!node)return;
  const resize=()=>setChartWidth(Math.max(160,Math.round(node.clientWidth)));
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(node);
  return ()=>observer.disconnect();
 },[]);
 const gutter=44,plotRight=chartWidth-11,top=16,bottom=200;
 const spacing=(plotRight-gutter-24)/Math.max(1,visibleYears.length-1);
 const x=(i:number)=>gutter+12+i*spacing;
 const axisY=(axis:Axis,v:number)=>bottom-(v-axis.min)/(axis.max-axis.min)*(bottom-top);
 const move=(next:number)=>{setSelected(null);setStart(clampFinancialStart(next,maxZoom,zoom))};
 const drag=useRef<{id:number;x:number;y:number;start:number;active:boolean}|null>(null);
 const resizedZoom=(count:number)=>{
  setStart(clampFinancialStart(first+zoom-count,maxZoom,count));
  setSelected(null);setZoom(count);
 };
 const begin=(e:PointerEvent<HTMLDivElement>)=>{
  if(e.button!==0||!e.isPrimary||zoom===maxZoom)return;
  drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:first,active:false};
 };
 const pan=(e:PointerEvent<HTMLDivElement>)=>{
  const d=drag.current;
  if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.active){
   if(Math.abs(dx)<8||Math.abs(dx)<=Math.abs(dy))return;
   d.active=true;e.currentTarget.setPointerCapture(e.pointerId);
  }
  e.preventDefault();
  const next=financialDragStart(d.start,dx,Math.min(76,spacing),maxZoom,zoom);
  if(next!==first)move(next);
 };
 const end=(e:PointerEvent<HTMLDivElement>)=>{
  if(drag.current?.id!==e.pointerId)return;
  drag.current=null;
 };
 const selectedSeries=selected?shown.find(s=>s.name===selected.company):null;
 const selectedPoint=selectedSeries&&selected?selectedSeries.data[selected.index]:null;
 const selectedYear=selectedPoint&&financialYear(selectedPoint);  const selectedFullSeries=selected?series.find(s=>s.name===selected.company):null;
  const selectedPrevious=selectedPoint&&selectedFullSeries?findPreviousPeriodPoint(selectedFullSeries.data,selectedPoint):null;
  const selectedValue=selectedPoint?(metric==='revenue'?selectedPoint.revenue:selectedPoint.op):undefined;
  const selectedPreviousValue=selectedPrevious?(metric==='revenue'?selectedPrevious.revenue:selectedPrevious.op):undefined;
  const selectedYoy=yoyChange(selectedValue,selectedPreviousValue);
 const selectedRows=selectedYear?series.map(s=>({series:s,point:s.data.find(p=>financialYear(p)===selectedYear)})):[];
 const format=(v:number,currency:string)=>currency==='USD'?'₩'+(v*fx/1000).toFixed(2)+'조':'₩'+v.toFixed(2)+'조';
 const label=(p:MemoryFinancialPoint)=>p.periodLabel||p.year;
 const pointAxis=selected?axis:null;
 const pointTrillions=selectedFullSeries&&typeof selectedValue==='number'&&Number.isFinite(selectedValue)
   ?selectedValue*(selectedFullSeries.currency==='USD'?fx/1000:1):null;
 return <div className="panel">
  <div className="panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div><div className="segmented"><button className={metric==='revenue'?'active':''} onClick={()=>{setMetric('revenue');setSelected(null)}}>매출</button><button className={metric==='op'?'active':''} onClick={()=>{setMetric('op');setSelected(null)}}>영업이익</button></div></div>
  <div className="legend-row semi-company-controls" role="group" aria-label="기업 선택">
   <button type="button" onClick={()=>setFocusedCompany(null)} aria-pressed={focusedCompany===null} style={{padding:'6px 9px',borderRadius:7,border:'1px solid var(--line)',background:focusedCompany===null?'rgba(104,197,212,.17)':'transparent',color:'inherit',fontSize:12}}>전체 선택</button>
   {series.map(s=><button type="button" key={s.name} aria-pressed={focusedCompany===s.name} onClick={()=>{setFocusedCompany(s.name);setSelected(null)}} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'6px 9px',borderRadius:7,border:'1px solid '+(focusedCompany===s.name?s.color:'var(--line)'),background:focusedCompany===s.name?s.color+'22':'transparent',color:'inherit',fontSize:12,fontWeight:focusedCompany===s.name?700:400}}><i style={{background:s.color,width:9,height:9,borderRadius:'50%',display:'inline-block'}}/>{s.name}</button>)}
  </div>
  <div style={{display:'flex',alignItems:'center',gap:10,margin:'8px 0 4px',flexWrap:'wrap'}}>
   <label htmlFor={forecast?'forecast-zoom':'history-zoom'} style={{fontSize:12,color:'var(--muted,#9aa9b7)',whiteSpace:'nowrap'}}>X축 표시 기간</label>
   <input id={forecast?'forecast-zoom':'history-zoom'} type="range" min="3" max={maxZoom} step="1" value={zoom} onChange={e=>{resizedZoom(Number(e.target.value))}} style={{flex:'1 1 180px',accentColor:'#68c5d4'}}/>
   <b style={{fontSize:12,minWidth:66,textAlign:'right'}}>{zoom}개 시점</b>
  </div>
  <div aria-live="polite" style={{minHeight:42,display:'flex',alignItems:'center',padding:'6px 10px',margin:'6px 0 0',borderRadius:7,background:'rgba(104,197,212,.06)',border:'1px solid rgba(104,197,212,.18)',fontSize:12,flexWrap:'wrap',gap:6}}>
   {selectedPoint&&selectedFullSeries&&typeof selectedValue==='number'?<><b style={{color:selectedFullSeries.color}}>{selectedFullSeries.name} · {label(selectedPoint)}</b><span>{metric==='revenue'?'매출':'영업이익'} {format(selectedValue,selectedFullSeries.currency)}</span><strong className={'tone-'+(selectedYoy===null?'flat':selectedYoy>0?'up':selectedYoy<0?'down':'flat')}>{selectedYoy===null?'이전 비교 데이터 없음':`이전 시점 대비 ${selectedYoy>=0?'+':''}${selectedYoy.toFixed(1)}% · ${selectedPreviousValue===undefined?'':(selectedValue-selectedPreviousValue>=0?'+':'')+format(selectedValue-selectedPreviousValue,selectedFullSeries.currency)}`}</strong></>:<span style={{color:'var(--muted,#9aa9b7)'}}>하이닉스·마이크론 타점이 겹치면 위에서 회사를 선택한 뒤 타점을 누르세요.</span>}
  </div>
  <div className="semi-financial-period" aria-label="표시 구간 이동">
   <button type="button" disabled={first===0} onClick={()=>move(first-1)}>이전</button>
   <span aria-live="polite">{visibleYears[0]}–{visibleYears.at(-1)}</span>
   <button type="button" disabled={first+zoom>=maxZoom} onClick={()=>move(first+1)}>이후</button>
  </div>
  <div className="semi-financial-axes"><span>단위: 조 원</span></div>
  <div ref={chart} className="semi-financial-plot" onPointerDown={begin} onPointerMove={pan} onPointerUp={end} onPointerCancel={end}>
   <svg viewBox={`0 0 ${chartWidth} 232`} role="img" aria-label={title} style={{width:'100%',height:'232px',display:'block'}}>
    {axis&&<g data-axis="shared" data-min={axis.min} data-max={axis.max}>
      <line x1={gutter} x2={gutter} y1={top} y2={bottom} stroke="#91b9ff" opacity=".55"/>
      {axis.ticks.map(v=>{
        const y=axisY(axis,v);
        return <g key={v}><line x1={gutter-3} x2={plotRight} y1={y} y2={y} stroke="currentColor" opacity=".16" strokeDasharray="3 4"/>
         <text x={gutter-5} y={y+3.5} textAnchor="end" fontSize="10.5" fill="#c2d8eb">{v.toLocaleString('ko-KR',{maximumFractionDigits:2})}</text>
        </g>;
      })}
    </g>}
    {shown.map(s=>{if(!axis)return null;const y=(v:number)=>axisY(axis,v);const vals=s.data.map(d=>{const v=metric==='revenue'?d?.revenue:d?.op;return typeof v==='number'&&Number.isFinite(v)?v*(s.currency==='USD'?fx/1000:1):undefined});const lows=s.data.map(d=>(metric==='revenue'?d?.revenueLow:d?.opLow));const highs=s.data.map(d=>(metric==='revenue'?d?.revenueHigh:d?.opHigh));const bandIdx=s.data.map((_,i)=>({i,lo:lows[i],hi:highs[i]})).filter(v=>typeof v.lo==='number'&&Number.isFinite(v.lo)&&typeof v.hi==='number'&&Number.isFinite(v.hi));const scale=s.currency==='USD'?fx/1000:1;const bandPath=bandIdx.length>1&&bandIdx.every((v,i)=>i===0||v.i===bandIdx[i-1].i+1)?[...bandIdx.map(v=>x(v.i)+','+y((v.hi as number)*scale)),...bandIdx.slice().reverse().map(v=>x(v.i)+','+y((v.lo as number)*scale))].join(' '):'';const path=vals.map((v,i)=>v===undefined?'':(i&&vals[i-1]!==undefined?'L':'M')+x(i)+','+y(v)).filter(Boolean).join(' ');return <g key={s.name} opacity={focusedCompany&&focusedCompany!==s.name?.4:1}>{bandPath&&<polygon points={bandPath} fill={s.color} fillOpacity=".28" stroke={s.color} strokeOpacity=".75" strokeWidth="1.2" strokeLinejoin="round"><title>{s.name+" 증권사 추정 최소~최대 범위"}</title></polygon>}{bandIdx.map(v=>{const yHigh=y((v.hi as number)*scale),yLow=y((v.lo as number)*scale),cx=x(v.i);return <g key={'band-'+v.i}><rect x={cx-17} y={Math.min(yHigh,yLow)} width="34" height={Math.max(3,Math.abs(yLow-yHigh))} rx="4" fill={s.color} fillOpacity=".32" stroke={s.color} strokeOpacity=".9" strokeWidth="1"/><line x1={cx-8} x2={cx+8} y1={yHigh} y2={yHigh} stroke={s.color} strokeWidth="2.2"/><line x1={cx-8} x2={cx+8} y1={yLow} y2={yLow} stroke={s.color} strokeWidth="2.2"/><title>{[s.name,label(s.data[v.i]!),"최소",format(v.lo as number,s.currency),"· 최대",format(v.hi as number,s.currency)].join(" ")}</title></g>})}<path d={path} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round"/>{vals.map((v,i)=>v===undefined?null:<g key={i} onClick={()=>setSelected({company:s.name,index:i})} style={{cursor:focusedCompany&&focusedCompany!==s.name?'default':'pointer',pointerEvents:focusedCompany&&focusedCompany!==s.name?'none':'auto'}}><circle cx={x(i)} cy={y(v)} r={selected?.company===s.name&&selected.index===i?7:4.5} fill={s.color} stroke="white" strokeWidth="1.5"/><circle cx={x(i)} cy={y(v)} r="11" fill="transparent"/><title>{s.name+" "+label(s.data[i]!)+": "+(format((metric==='revenue'?s.data[i]!.revenue:s.data[i]!.op) as number,s.currency))+(lows[i]!==undefined&&highs[i]!==undefined?' · 범위 '+format(lows[i] as number,s.currency)+'~'+format(highs[i] as number,s.currency):'')}</title></g>)}</g>})}
    {visibleYears.map((year,i)=>{
     const step=Math.max(1,Math.ceil(34/Math.max(1,spacing)));
     if(i!==0&&i!==zoom-1&&(i%step!==0||i+step>zoom-1))return null;
     const tag=forecast?(year==='2026'?'':'E'):year==='2026'?'*':'';
     return <text key={year} x={x(i)} y="219" textAnchor="middle" fontSize="10.5" fill="currentColor">{year+tag}</text>;
    })}
   </svg>
   {selected&&selectedPoint&&selectedFullSeries&&pointAxis&&pointTrillions!==null&&
     <ChartPointLabel x={100*x(selected.index)/chartWidth} y={100*axisY(pointAxis,pointTrillions)/232} color={selectedFullSeries.color}
       text={compactChartPeriod(selectedPoint.year,selectedPoint.periodLabel)+' '+selected.company+'('+compactTrillions(pointTrillions)+')'}/>}
  </div>

  <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8,margin:'8px 0 4px'}}>
   {series.map(s=>{const p=selected?selectedRows.find(r=>r.series.name===s.name)?.point:shown.find(item=>item.name===s.name)?.data.at(-1);const value=p?(metric==='revenue'?p.revenue:p.op):undefined;const previous=p?findPreviousPeriodPoint(s.data,p):null;const previousValue=previous?(metric==='revenue'?previous.revenue:previous.op):undefined;const yoy=yoyChange(value,previousValue);return <div key={s.name} onClick={()=>{const index=p?shown.find(z=>z.name===s.name)?.data.findIndex(d=>d?.year===p.year)??-1:-1;if(index>=0)setSelected({company:s.name,index})}} style={{background:'#14212c',border:'1px solid '+s.color,borderRadius:7,padding:'9px 10px',minWidth:0,cursor:p?'pointer':'default'}}><div style={{fontSize:10,color:s.color,fontWeight:700}}>{s.name} · {p?label(p):((selected?selectedPoint?.year:visibleYears.at(-1))+' 자료 없음')}</div><div style={{fontSize:'clamp(11px,3vw,17px)',fontWeight:750,color:'#eef4f8',marginTop:3,overflowWrap:'anywhere'}}>{typeof value==='number'&&Number.isFinite(value)?format(value,s.currency):'자료 미확보'}</div><div className={'tone-'+(yoy===null?'flat':yoy>0?'up':yoy<0?'down':'flat')} style={{fontSize:10,fontWeight:700,marginTop:3}}>{yoy===null?'전년 동기 대비 자료 없음':`YoY ${yoy>0?'+':''}${yoy.toFixed(1)}% · 전년 ${format(previousValue as number,s.currency)}`}</div><div style={{fontSize:10,color:'#91a2b1',marginTop:2}}>{selected?'선택한 연도':'표시 구간 마지막 시점'} · {metric==='revenue'?'매출':'영업이익'}</div></div>})}
  </div>
  <div className="chart-unit">좌우로 밀면 표시 기간의 세 회사 값에 맞춰 Y축이 바뀝니다. Micron은 USD 공시/모델 수치를 USD/KRW {fx.toLocaleString()}원으로 환산했습니다.</div>
  {!selectedPoint&&<div className="chart-hint">그래프의 원형 타점을 누르면 해당 연도/전망 연도의 매출·영업이익을 확인할 수 있습니다.</div>}
 </div>;
}
