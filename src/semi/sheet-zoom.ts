export const semiZoomMin=100;
export const semiZoomMax=200;
export type SemiZoomAction='increase'|'decrease'|'reset';
export function nextSemiZoom(current:number,action:SemiZoomAction){
 if(action==='reset')return semiZoomMin;
 return Math.min(semiZoomMax,Math.max(semiZoomMin,current+(action==='increase'?25:-25)));
}
