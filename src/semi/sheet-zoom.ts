export const semiZoomMin=100;
export const semiZoomMax=200;
export type SemiZoomAction='increase'|'decrease'|'reset';
export function nextSemiZoom(current:number,action:SemiZoomAction){
 if(action==='reset')return semiZoomMin;
 return Math.min(semiZoomMax,Math.max(semiZoomMin,current+(action==='increase'?25:-25)));
}

export function semiPinchZoom(startZoom:number,startDistance:number,distance:number){
  if(startDistance<1||!Number.isFinite(distance))return startZoom;
  return Math.min(semiZoomMax,Math.max(semiZoomMin,Math.round(startZoom*distance/startDistance)));
}

type Finger={identifier:number;clientX:number;clientY:number};
const distance=(a:Finger,b:Finger)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
const center=(a:Finger,b:Finger)=> (a.clientX+b.clientX)/2;

/** Use stable touch IDs and keep the content under the two fingers anchored. */
export function bindSemiPinch(
  node:HTMLElement,getZoom:()=>number,apply:(zoom:number,left:number)=>void,
){
  let active:{a:number;b:number;distance:number;zoom:number;anchor:number}|null=null;
  let blockClickUntil=0;
  const onStart=(e:TouchEvent)=>{
    if(active||e.touches.length!==2)return;
    const a=e.touches[0],b=e.touches[1],span=distance(a,b),zoom=getZoom();
    if(span<1)return;
    const midpoint=center(a,b)-node.getBoundingClientRect().left;
    active={a:a.identifier,b:b.identifier,distance:span,zoom,anchor:(node.scrollLeft+midpoint)*100/zoom};
    if(e.cancelable)e.preventDefault();
  };
  const onMove=(e:TouchEvent)=>{
    if(!active)return;
    const fingers=Array.from(e.touches);
    const a=fingers.find(t=>t.identifier===active?.a);
    const b=fingers.find(t=>t.identifier===active?.b);
    if(!a||!b)return;
    if(e.cancelable)e.preventDefault();
    const zoom=semiPinchZoom(active.zoom,active.distance,distance(a,b));
    const midpoint=center(a,b)-node.getBoundingClientRect().left;
    apply(zoom,Math.max(0,active.anchor*zoom/100-midpoint));
  };
  const onFinish=(e:TouchEvent)=>{
    if(active&&(e.type==='touchcancel'||Array.from(e.changedTouches).some(t=>t.identifier===active?.a||t.identifier===active?.b))){
      active=null;
      blockClickUntil=performance.now()+320;
    }
  };
  const stopDrag=(e:PointerEvent)=>{if(active&&e.pointerType==='touch')e.stopPropagation();};
  const stopGhostClick=(e:MouseEvent)=>{if(e.detail>0&&(active||performance.now()<blockClickUntil)){e.preventDefault();e.stopPropagation();}};
  node.addEventListener('touchstart',onStart,{passive:false,capture:true});
  node.addEventListener('touchmove',onMove,{passive:false,capture:true});
  node.addEventListener('touchend',onFinish,true);
  node.addEventListener('touchcancel',onFinish,true);
  node.addEventListener('pointermove',stopDrag,true);
  node.addEventListener('click',stopGhostClick,true);
  return ()=>{
    node.removeEventListener('touchstart',onStart,true);
    node.removeEventListener('touchmove',onMove,true);
    node.removeEventListener('touchend',onFinish,true);
    node.removeEventListener('touchcancel',onFinish,true);
    node.removeEventListener('pointermove',stopDrag,true);
    node.removeEventListener('click',stopGhostClick,true);
  };
}
