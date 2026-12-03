import type {CSSProperties} from 'react';

export function ChartPointLabel({x,y,text,detail,color,flipAt=20}:{x:number;y:number;text:string;detail?:string;color:string;flipAt?:number}){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 return <span aria-hidden="true" className="semi-point-label" data-below={y<flipAt?'true':undefined}
    style={{'--point-x':x+'%','--point-y':y+'%','--point-color':color} as CSSProperties}>
     {detail?<><span className="semi-point-heading">{text}</span><span className="semi-point-detail">{detail}</span></>:text}
    </span>;
}
