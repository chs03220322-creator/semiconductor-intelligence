import {useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {Minus,Plus} from 'lucide-react';
import {bindSemiPinch,nextSemiZoom,semiZoomMin,semiZoomMax,type SemiZoomAction} from './sheet-zoom';
import './sheet.css';

const newsDeskOrigin='https://hoon-daily-desk.moltenkingfisher5.chatgpt.site';
type SharedSheet='pricing'|'companies'|'supply';

export function SheetView({sheet,children,embedded=false}:{sheet:SharedSheet;children:ReactNode;embedded?:boolean}){
 const host=useRef<HTMLDivElement>(null), viewport=useRef<HTMLDivElement>(null);
 const [baseWidth,setBaseWidth]=useState(0), [zoom,setZoom]=useState(semiZoomMin);
 const nextScroll=useRef<number|null>(null);
 const zoomRef=useRef(semiZoomMin);
 useLayoutEffect(()=>{
  const frame=viewport.current;if(!frame)return;
  const measure=()=>setBaseWidth(frame.clientWidth);
  measure();const ro=new ResizeObserver(measure);ro.observe(frame);return()=>ro.disconnect();
 },[]);
 useLayoutEffect(()=>{
  if(viewport.current&&nextScroll.current!==null){viewport.current.scrollLeft=nextScroll.current;nextScroll.current=null;}
 },[zoom]);
 useLayoutEffect(()=>{
  const el=host.current;
  if(!embedded||!el||window.parent===window)return;
  let lastHeight=0;
  const send=()=>{
   const height=Math.ceil(el.getBoundingClientRect().height);
   if(height>0&&height!==lastHeight){
    lastHeight=height;
    window.parent.postMessage({type:'semi-cycle:resize:v1',sheet,height},newsDeskOrigin);
   }
  };
  const ro=new ResizeObserver(send);ro.observe(el);
  const ping=(event:MessageEvent)=>{
   if(event.origin===newsDeskOrigin&&event.source===window.parent&&event.data?.type==='semi-cycle:measure:v1'){
    lastHeight=0;send();
   }
  };
  window.addEventListener('message',ping);
  send();
  return()=>{ro.disconnect();window.removeEventListener('message',ping);};
 },[embedded,sheet]);
 useLayoutEffect(()=>{
  const node=viewport.current;if(!node)return;
  return bindSemiPinch(node,()=>zoomRef.current,(next,left)=>{
   if(next===zoomRef.current&&nextScroll.current===null){node.scrollLeft=left;return;}
   zoomRef.current=next;
   nextScroll.current=left;
   setZoom(next);
  });
 },[]);
 function changeZoom(action:SemiZoomAction){
  const next=nextSemiZoom(zoom,action);
  if(next===zoom)return;
  if(viewport.current){
   const {clientWidth,scrollLeft}=viewport.current;
   const middle=clientWidth/2;
   nextScroll.current=action==='reset'?0:Math.max(0,(scrollLeft+middle)*next/zoom-middle);
  }
  zoomRef.current=next;
  setZoom(next);
 }
 return <div ref={host} className={'semi-zoom-workspace'+(embedded?' semi-embed':'')} data-semi-sheet={sheet}>
  <div className="semi-zoom-toolbar">
   {zoom>semiZoomMin&&<small>좌우로 밀어 보기</small>}
   <div className="semi-zoom-controls" role="group" aria-label="시트 확대·축소">
    <button type="button" aria-label="시트 축소" disabled={zoom<=semiZoomMin} onClick={()=>changeZoom('decrease')}><Minus size={15} aria-hidden="true"/></button>
    <button type="button" className="semi-zoom-level" aria-label={zoom+'%, 원래 크기로'} onClick={()=>changeZoom('reset')}>{zoom}%</button>
    <button type="button" aria-label="시트 확대" disabled={zoom>=semiZoomMax} onClick={()=>changeZoom('increase')}><Plus size={15} aria-hidden="true"/></button>
    <span className="semi-zoom-status" role="status">시트 배율 {zoom}%</span>
   </div>
  </div>
  <div ref={viewport} className="semi-zoom-viewport" tabIndex={zoom>semiZoomMin?0:undefined} role="region" aria-label="세미사이클 시트 내용">
   <div className="semi-zoom-canvas" style={{width:baseWidth||'100%',zoom:zoom/100}}>{children}</div>
  </div>
 </div>;
}
