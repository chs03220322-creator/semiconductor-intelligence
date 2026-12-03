import {memoryActualSources,memoryCompanyName,memoryOutlookSources} from './memory-outlook-data';

const format=(n:number|undefined)=>n===undefined?'—':n.toLocaleString('ko-KR',{maximumFractionDigits:3});

export function MemoryOutlookSources(){
 return <div className="panel memory-outlook-sources">
   <h3>실적 전망 출처와 계산 기준</h3>
   <p>삼성전자·SK하이닉스의 2026년 수치는 4분기 전망을 포함한 연간 추정치입니다. 선은 확인한 리포트 값의 중앙값, 음영은 최저~최고이며 전체 시장 컨센서스가 아닙니다. 출처가 하나면 음영 없이 표시합니다.</p>
   <p>Micron FY2026은 GAAP 확정 실적입니다. FY2027~28 영업이익은 같은 Visible Alpha 집계의 매출 × 매출총이익률 − 영업비용으로 계산한 추정치입니다. 확인되지 않은 연도와 항목은 채우지 않았습니다.</p>
   <details>
    <summary>리포트별 수치와 원문 보기</summary>
    <div className="memory-outlook-table">
     <table>
      <thead><tr><th scope="col">기업</th><th scope="col">연도</th><th scope="col">매출</th><th scope="col">영업이익</th><th scope="col">출처·기준일</th></tr></thead>
      <tbody>{[...memoryOutlookSources].sort((a,b)=>a.company.localeCompare(b.company)||a.year-b.year||b.date.localeCompare(a.date)).map(row=>
        <tr key={row.company+row.year+row.source}>
         <td>{memoryCompanyName(row.company)}</td><td>{row.company==='micron'?'FY':''}{row.year}{row.basis==='result'?' 실적':'E'}</td>
         <td>{format(row.revenue)}</td><td>{format(row.op)}{row.basis==='derived'?' (산출)':''}</td>
         <td><a href={row.url} target="_blank" rel="noopener noreferrer">{row.source} · {row.date}</a></td>
        </tr>)}</tbody>
     </table>
    </div>
    <p>원문 단위: 삼성전자·SK하이닉스는 조 원, Micron은 십억 달러.</p>
   </details>
   <details>
    <summary>과거 실적 공시 보기</summary>
    <ul>{memoryActualSources.map(row=><li key={row.url}><a href={row.url} target="_blank" rel="noopener noreferrer">{row.name}</a></li>)}</ul>
   </details>
 </div>;
}
