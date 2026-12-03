import type {MemoryFinancialPoint,MemoryFinancialSeries} from './financial-axis';

const publishers={
 samsung:{name:'삼성전자',color:'#2563eb',currency:'KRW'},
 sk:{name:'SK하이닉스',color:'#0f9f6e',currency:'KRW'},
 micron:{name:'Micron',color:'#d97706',currency:'USD'},
} as const;
type Company=keyof typeof publishers;
type Observation={
 company:Company; year:number; source:string; date:string; url:string;
 revenue?:number; op?:number; basis?:'result'|'derived';
};
type Pair=readonly [number,number];

function report(company:'samsung'|'sk',source:string,date:string,url:string,points:Partial<Record<number,Pair>>):Observation[]{
 return Object.entries(points).flatMap(([year,pair])=>pair?[{company,year:Number(year),source,date,url,revenue:pair[0],op:pair[1]}]:[]);
}
const hana='https://file.hanaw.com/download/research/FileServer/WEB/industry/industry/2026/11/22/Weekly_Roko_261123_1.pdf';
const va='https://www.spglobal.com/market-intelligence/en/news-insights/research/2026/10/behind-the-earnings-call-micron-technology-inc-q4-2026';
const micronActual='https://investors.micron.com/news/press-release/2026/Micron-Technology-Inc--Reports-Record-Fiscal-Fourth-Quarter-and-Full-Year-2026-Results/';
const micronEstimate=(year:number,revenue:number,grossMargin:number,opex:number):Observation=>({
 company:'micron',year,source:'S&P Global · Visible Alpha',date:'2026-10-08',url:va,
 revenue,op:Number((revenue*grossMargin-opex).toFixed(3)),basis:'derived',
});
export const memoryOutlookSources:Observation[]=[
 ...report('samsung','삼성증권','2026-10-30','https://www.openreport.kr/openReportDisk/research/2026/10/30/2d27c88f545465e637799ba1480cf914cb689e95.pdf#page=7',{
  2026:[713.475,375.377],2027:[950.261,543.669],2028:[1036.406,608.711],
 }),
 ...report('samsung','KB증권','2026-10-30','https://rdata.kbsec.com/pdf_data/20261029140002757K.pdf#page=2',{
  2026:[715.268,382.445],2027:[931.6,555.407],
 }),
 ...report('samsung','미래에셋증권','2026-11-17','https://img.securities.miraeasset.com/ezrlink/report/154/20261117085018920_ko.pdf#page=9',{
  2026:[737.7,393.0],2027:[1068.0,621.5],
 }),
 ...report('samsung','미래에셋증권','2026-10-30','https://img.securities.miraeasset.com/ezrlink/report/155/20261030093625247_ko.pdf#page=1',{
  2028:[1144.466,623.391],
 }),
 ...report('samsung','하나증권','2026-11-23',hana+'#page=22',{
  2026:[722.9,388.2],2027:[1012.4,624.4],
 }),
 {company:'samsung',year:2027,source:'유안타증권',date:'2026-10-29',url:'https://05.myasset.com/myasset/research/rs_list/rs_view.cmd?SEQ=208032&cd006=&cd007=RE01&cd008=',op:749.7},
 ...report('sk','LS증권','2026-11-16','https://msg.ls-sec.co.kr/eum/K_20261114_31922_71.pdf#page=1',{
  2026:[361.251,283.453],2027:[643.076,528.138],2028:[739.36,611.405],
 }),
 ...report('sk','하나증권','2026-11-23',hana+'#page=23',{
  2026:[364.059,283.555],2027:[569.898,465.036],
 }),
 {company:'micron',year:2026,source:'Micron FY2026 공시',date:'2026-09-30',url:micronActual,revenue:133.188,op:99.34,basis:'result'},
 micronEstimate(2027,277.375,.872,9.584),
 micronEstimate(2028,326.897,.86,11.261),
];
export const memoryActual2026={
 samsung:{revenue:500.626123,op:254.165691},
 sk:{revenue:236.5105,op:181.4867},
 micron:{revenue:133.188,op:99.34},
} as const;
export const memoryActualSources=[
 {name:'삼성전자 · 2026 3분기 보고서 (1~3분기 누계)',url:'https://images.samsung.com/is/content/samsung/assets/global/ir/docs/2026_3Q_Interim_Report.pdf#page=31'},
 {name:'SK하이닉스 · 2026 1분기 발표',url:'https://news.skhynix.com/en/q1-2026-business-results/'},
 {name:'SK하이닉스 · 2026 3분기 발표 (2·3분기 비교 포함)',url:'https://news.skhynix.com/en/q3-2026-business-results/'},
 {name:'Micron · FY2026 GAAP 실적',url:micronActual},
] as const;
export const memoryCompanyName=(company:Company)=>publishers[company].name;

function summarize(values:(number|undefined)[]){
 const s=values.filter((v):v is number=>typeof v==='number'&&Number.isFinite(v)).sort((a,b)=>a-b);
 if(!s.length)return {};
 const i=Math.floor(s.length/2), mid=s.length%2?s[i]:(s[i-1]+s[i])/2;
 return {mid,low:s.length>1?s[0]:undefined,high:s.length>1?s[s.length-1]:undefined};
}

export function makeMemoryOutlook(observations:readonly Observation[]=memoryOutlookSources):MemoryFinancialSeries[]{
 return (Object.keys(publishers) as Company[]).map(company=>{
  const series=observations.filter(row=>row.company===company);
  const years=[...new Set(series.map(row=>row.year))].sort((a,b)=>a-b);
  const data=years.flatMap((year):MemoryFinancialPoint[]=>{
   const unique=new Map<string,Observation>();
   for(const row of series.filter(row=>row.year===year).sort((a,b)=>b.date.localeCompare(a.date))){
    if(!unique.has(row.source))unique.set(row.source,row);
   }
   const rows=[...unique.values()];
   const revenue=summarize(rows.map(row=>row.revenue)),op=summarize(rows.map(row=>row.op));
   if(revenue.mid===undefined&&op.mid===undefined)return [];
   const actual=rows.some(row=>row.basis==='result');
   const fiscal=company==='micron'?'FY':'';
   const period=fiscal+year+(actual?'':'E');
   const note=actual?'GAAP 확정 실적':company==='micron'?'Visible Alpha 10/08 · 영업이익은 같은 자료로 계산한 추정':year===2026?'4분기 전망을 반영한 연간 추정':'확인된 증권사 추정';
   return [{year:period,revenue:revenue.mid,op:op.mid,revenueLow:revenue.low,revenueHigh:revenue.high,opLow:op.low,opHigh:op.high,periodLabel:period+' · '+note}];
  });
  return {...publishers[company],data};
 });
}
