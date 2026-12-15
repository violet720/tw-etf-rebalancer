"use strict";
const KEY="violet-etf-dividend-v1",CAPITAL_KEY="violet-etf-principal-v1",el=id=>document.getElementById(id),formatter=new Intl.NumberFormat("zh-TW",{style:"currency",currency:"TWD",maximumFractionDigits:0});
for(let n=1;n<=12;n++){let o=document.createElement("option");o.value=n;o.textContent=n+" 月";el("month").append(o)}
let records=[];
try {const storedPrincipal=Number(localStorage.getItem(CAPITAL_KEY));if(Number.isFinite(storedPrincipal)&&storedPrincipal>0)el("principal").value=String(storedPrincipal)}catch{}
el("principal").addEventListener("input",()=>{const value=Number(el("principal").value);if(Number.isFinite(value)&&value>0){try{localStorage.setItem(CAPITAL_KEY,String(value))}catch{}}render()});
try{const stored=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(stored)){records=stored.filter(x=>x&&typeof x.code==="string"&&Number.isInteger(x.month)&&x.month>=1&&x.month<=12&&Number.isFinite(x.shares)&&x.shares>0&&Number.isFinite(x.perShare)&&x.perShare>=0)}}catch{}
function money(v){return formatter.format(v)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(records))}catch{el("message").textContent="無法保存至瀏覽器，資料僅在目前頁面有效。"}}

function renderCashflowStats(totals, count){
 const ids=["cf-mean","cf-variance","cf-sd","cf-cv","cf-min","cf-max"];
 const chart=el("cf-chart");chart.replaceChildren();
 try{
  if(!count)throw Error("empty");
  const s=cashflowStatistics(totals);
  const display=[money(s.mean),s.variance.toLocaleString("zh-TW",{maximumFractionDigits:2}),money(s.sd),s.cv===null?"—":(s.cv*100).toFixed(2)+"%",money(s.min),money(s.max)];
  ids.forEach((id,i)=>el(id).textContent=display[i]);
  const peak=Math.max(1,s.max);
  totals.forEach((value,i)=>{
   const row=document.createElement("div");row.className="cf-row";
   const label=document.createElement("span");label.textContent=(i+1)+" 月";
   const track=document.createElement("div");track.className="cf-track";
   const bar=document.createElement("div");bar.className="cf-bar";bar.style.width=(value/peak*100)+"%";
   const marker=document.createElement("div");marker.className="cf-marker";marker.style.left=(s.mean/peak*100)+"%";
   const amount=document.createElement("span");amount.textContent=money(value);
   track.append(bar,marker);row.append(label,track,amount);chart.append(row);
  });
  el("cf-note").textContent=s.mean===0?"全年模擬股息為零，變異係數無定義。":"統計包含零收入月份；虛線為月平均值。數值僅衡量此試算的現金流分布，不代表價格風險或未來收入。";
 }catch{
  ids.forEach(id=>el(id).textContent="—");
  el("cf-note").textContent=count?"資料超出有效計算範圍。":"請先新增配息紀錄，或將本金試算結果加入月曆。";
 }
}

function render(){
 const totals=Array(12).fill(0),counts=Array(12).fill(0);
 for(const r of records){totals[r.month-1]+=r.shares*r.perShare;counts[r.month-1]++}
 renderCashflowStats(totals, records.length);
 const sum=totals.reduce((a,b)=>a+b,0);
 el("total").textContent=money(sum);el("average").textContent=money(sum/12);
 const principal=Number(el("principal").value);
 el("yield").textContent=Number.isFinite(principal)&&principal>0?(sum/principal*100).toFixed(2)+"%":"—";
 el("covered").textContent=totals.filter(v=>v>0).length+" / 12";
 const calendar=el("calendar");calendar.replaceChildren();
 for(let i=0;i<12;i++){const box=document.createElement("div");box.className="month"+(counts[i]?" filled":"");const label=document.createElement("span");label.textContent=(i+1)+" 月";const amount=document.createElement("b");amount.textContent=money(totals[i]);const count=document.createElement("small");count.textContent=counts[i]?counts[i]+" 筆規劃配息":"尚未規劃";box.append(label,amount,count);calendar.append(box)}
 const list=el("list");list.replaceChildren();
 if(!records.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="目前沒有資料，從右側新增第一筆配息規劃。";list.append(empty)}
 records.forEach((r,i)=>{const row=document.createElement("div");row.className="item";const info=document.createElement("div");const title=document.createElement("strong");title.textContent=r.code+" "+(r.name||"");const sub=document.createElement("small");sub.textContent=r.month+" 月發放 · "+r.shares.toLocaleString("zh-TW")+" 股 × "+r.perShare+" 元 = "+money(r.shares*r.perShare);info.append(title,sub);const btn=document.createElement("button");btn.className="delete";btn.type="button";btn.textContent="刪除";btn.addEventListener("click",()=>{records.splice(i,1);save();render()});row.append(info,btn);list.append(row)})
}
el("form").addEventListener("submit",e=>{e.preventDefault();const code=el("code").value.trim(),name=el("name").value.trim(),shares=Number(el("shares").value),perShare=Number(el("perShare").value),month=Number(el("month").value);if(!code||!Number.isSafeInteger(shares)||shares<=0||!Number.isFinite(perShare)||perShare<0||!Number.isInteger(month)||month<1||month>12){el("message").textContent="請檢查代號、持股數量、配息及月份。";return}records.push({code,name,shares,perShare,month});save();render();el("form").reset();el("message").textContent="已加入（這是試算資料，不代表官方配息承諾）。"});
el("example").addEventListener("click",()=>{if(records.length&&!confirm("載入示範資料會覆蓋目前的輸入，確定繼續？"))return;records=[{code:"DEMO-A",name:"虛構季配 A",shares:1000,perShare:0.5,month:2},{code:"DEMO-A",name:"虛構季配 A",shares:1000,perShare:0.5,month:5},{code:"DEMO-A",name:"虛構季配 A",shares:1000,perShare:0.5,month:8},{code:"DEMO-A",name:"虛構季配 A",shares:1000,perShare:0.5,month:11},{code:"DEMO-B",name:"虛構季配 B",shares:2000,perShare:0.3,month:3},{code:"DEMO-B",name:"虛構季配 B",shares:2000,perShare:0.3,month:6},{code:"DEMO-B",name:"虛構季配 B",shares:2000,perShare:0.3,month:9},{code:"DEMO-B",name:"虛構季配 B",shares:2000,perShare:0.3,month:12}];save();render();el("message").textContent="已載入虛構示範資料，非實際 ETF 配息。"});
el("reset").addEventListener("click",()=>{if(records.length&&!confirm("確定清除全部規劃？"))return;records=[];save();render();el("message").textContent="已清除。"});
render();

/* Portfolio simulator: manual reference prices; never claims live market quotes. */
const SIM_KEY="violet-etf-budget-simulator-v1";
const SIM_DEFAULTS=[
 {code:"0050",name:"元大台灣50",ratio:40},
 {code:"00878",name:"國泰永續高股息",ratio:20},
 {code:"00919",name:"群益台灣精選高息",ratio:20},
 {code:"00937B",name:"群益ESG投等債20+",ratio:20}
];
let simRows=SIM_DEFAULTS.map(x=>({...x,price:"",dividend:"",months:""}));
try{
 const saved=JSON.parse(localStorage.getItem(SIM_KEY)||"null");
 if(Array.isArray(saved)&&saved.length===SIM_DEFAULTS.length){
   for(let i=0;i<saved.length;i++){
    if(saved[i]?.code!==SIM_DEFAULTS[i].code)throw new Error("bad simulator data");
    for(const field of ["ratio","price","dividend","months"]){
      if(typeof saved[i][field]==="string"||typeof saved[i][field]==="number")simRows[i][field]=saved[i][field];
    }
   }
 }
}catch{}
function renderSimRows(){
 const tbody=el("sim-body");tbody.replaceChildren();
 simRows.forEach((row,i)=>{
  const tr=document.createElement("tr");
  const labelCell=document.createElement("td");
  const name=document.createElement("div");name.className="sim-title";name.textContent=row.code+" "+row.name;
  const ratioWrap=document.createElement("div");
  const ratio=document.createElement("input");ratio.type="number";ratio.min="0";ratio.max="100";ratio.step="1";ratio.value=row.ratio;ratio.dataset.field="ratio";ratio.setAttribute("aria-label",row.code+" 配置比例百分比");
  const percent=document.createTextNode(" %");ratioWrap.append(ratio,percent);labelCell.append(name,ratioWrap);tr.append(labelCell);
  for(const [field,placeholder] of [["price","每股元"],["dividend","每次／股"],["months","2,5,8,11"]]){
   const td=document.createElement("td");const input=document.createElement("input");input.dataset.field=field;input.value=row[field];input.placeholder=placeholder;input.setAttribute("aria-label",row.code+" "+({price:"參考市價",dividend:"每股配息",months:"發放月份"}[field]));
   if(field!=="months"){input.type="number";input.min="0";input.step=field==="price"?"0.01":"0.0001";}
   td.append(input);tr.append(td);
  }
  const sharesCell=document.createElement("td");sharesCell.className="sim-shares";sharesCell.id="sim-shares-"+i;sharesCell.textContent="—";tr.append(sharesCell);
  tr.querySelectorAll("input").forEach(input=>input.addEventListener("input",()=>{
    simRows[i][input.dataset.field]=input.value;
    try{localStorage.setItem(SIM_KEY,JSON.stringify(simRows))}catch{}
    calculateSim();
  }));
  tbody.append(tr);
 });
}
function parseMonths(v){
 const text=String(v).trim();
 if(!text)return [];
 const parts=text.split(/[，,、\s]+/).filter(Boolean).map(Number);
 if(!parts.length||parts.some(m=>!Number.isInteger(m)||m<1||m>12)||new Set(parts).size!==parts.length)throw new Error("月份請輸入 1～12，不能重複");
 return parts;
}
function calculateSim(){
 const principal=Number(el("principal").value);
 if(!Number.isFinite(principal)||principal<=0){el("sim-status").textContent="請先輸入大於 0 的投入本金。";return null}
 let spent=0,yearDividend=0,sumRatio=0;
 const calculated=[];
 for(let i=0;i<simRows.length;i++){
  const row=simRows[i],ratio=Number(row.ratio),price=Number(row.price),dividend=Number(row.dividend);
  const sharesEl=el("sim-shares-"+i);
  if(!Number.isFinite(ratio)||ratio<0||ratio>100){el("sim-status").textContent=row.code+" 配置比例必須介於 0～100%。";return null}
  sumRatio+=ratio;
  if(ratio===0){sharesEl.textContent="0 股";calculated.push({...row,shares:0,months:[]});continue}
  if(String(row.price).trim()===""||!Number.isFinite(price)||price<=0){sharesEl.textContent="—";calculated.push({...row,shares:0});continue}
  const shares=Math.floor((principal*ratio/100)/price);
  if(!Number.isSafeInteger(shares)){el("sim-status").textContent="本金或市價過大，無法安全計算股數。";return null}
  sharesEl.textContent=shares.toLocaleString("zh-TW")+" 股";
  spent+=shares*price;
  calculated.push({...row,shares});
  if(String(row.dividend).trim()!==""&&Number.isFinite(dividend)&&dividend>=0){
    try{const months=parseMonths(row.months);yearDividend+=shares*dividend*months.length;}catch{}
  }
 }
 el("sim-spent").textContent=money(spent);el("sim-left").textContent=money(Math.max(0,principal-spent));el("sim-dividend").textContent=money(yearDividend);
 if(sumRatio>100.00001){el("sim-status").textContent="配置比例合計超過 100%，請調整。";return null}
 if(Math.abs(sumRatio-100)>0.00001){el("sim-status").textContent="配置比例目前合計 "+sumRatio.toFixed(1)+"%，未分配部分保留現金。";}
 else{el("sim-status").textContent="價格為參考值；配息與發放月份仍須手動設定。";}
 return calculated;
}
el("principal").addEventListener("input",calculateSim);
el("sim-apply").addEventListener("click",()=>{
 const result=calculateSim();if(!result)return;
 const additions=[];
 try{
  for(const row of result){
    if(Number(row.ratio)===0)continue;
    if(String(row.price).trim()===""||!Number.isFinite(Number(row.price))||Number(row.price)<=0)throw new Error(row.code+" 尚未填入有效參考市價");
    if(String(row.dividend).trim()===""||!Number.isFinite(Number(row.dividend))||Number(row.dividend)<0)throw new Error(row.code+" 尚未填入有效每股配息");
    const months=parseMonths(row.months);
    if(months.length===0)throw new Error(row.code+" 尚未填入預計發放月份");
    if(row.shares===0)continue;
    for(const month of months)additions.push({code:row.code,name:row.name,shares:row.shares,perShare:Number(row.dividend),month});
  }
 }catch(error){el("sim-status").textContent=error.message;return}
 if(!additions.length){el("sim-status").textContent="目前預算不足以買進這些標的，無法加入月曆。";return}
 const codes=new Set(SIM_DEFAULTS.map(r=>r.code));
 const affected=records.some(r=>codes.has(r.code));
 if(affected&&!confirm("將以新的本金試算結果取代這四檔 ETF 在月曆中的舊紀錄，確定嗎？"))return;
 records=records.filter(r=>!codes.has(r.code)).concat(additions);
 save();render();el("sim-status").textContent="已新增 "+additions.length+" 筆預估配息到月曆（非實際投資）。";
 el("calendar").scrollIntoView({behavior:"smooth",block:"start"});
});
renderSimRows();calculateSim();

/* Published quote snapshot; never overwrite existing user inputs automatically. */
let marketSnapshot = null;
async function loadQuoteSnapshot(){
 const status=el("quote-status"),button=el("quote-fill");
 button.disabled=true;
 try{
  const response=await fetch("./quotes.json",{cache:"no-cache"});
  if(!response.ok)throw Error("unavailable");
  const data=await response.json();
  const quotes=Object.entries(data.quotes||{}).filter(([code,q])=>SIM_DEFAULTS.some(r=>r.code===code)&&Number.isFinite(q.price)&&q.price>0&&Number.isFinite(Date.parse(q.source_time))&&Date.parse(q.source_time)<=Date.now()+60000&&Date.now()-Date.parse(q.source_time)<=7*86400000);
  marketSnapshot=Object.fromEntries(quotes);
  if(!quotes.length)throw Error("no valid quotes");
  status.textContent="TWSE MIS 參考行情（非即時）："+quotes.map(([code,q])=>code+" "+q.price+" 元｜"+q.source_time.replace("T"," ").slice(0,16)).join("；");
  button.disabled=false;
 }catch{
  status.textContent="目前沒有可用的行情快照，請手動輸入價格。";
 }
}
el("quote-fill").addEventListener("click",()=>{
 if(!marketSnapshot)return;
 if(!confirm("使用已發布的參考行情取代有資料的標的價格？配息及配置比例不變。"))return;
 for(const row of simRows){const q=marketSnapshot[row.code];if(q)row.price=String(q.price)}
 try{localStorage.setItem(SIM_KEY,JSON.stringify(simRows))}catch{}
 renderSimRows();calculateSim();
});
loadQuoteSnapshot();

let orSolution=null;
function orInputs(){
 const budget=Number(el("principal").value),target=Number(el("or-target").value),cap=Number(el("or-cap").value);
 const assets=simRows.map(r=>{
  if(String(r.price).trim()===""||String(r.dividend).trim()==="")throw Error(r.code+" 尚未填入價格或配息");
  return {price:Number(r.price),dividend:Number(r.dividend),months:parseMonths(r.months)};
 });
 return {budget,target,cap,assets};
}
function invalidateOR(){
 orSolution=null;el("or-apply").disabled=true;el("or-result").replaceChildren();
 el("or-status").textContent="輸入已變更，請重新搜尋。";
}
el("principal").addEventListener("input",invalidateOR);
el("sim-body").addEventListener("input",invalidateOR);
el("or-target").addEventListener("input",invalidateOR);
el("or-cap").addEventListener("input",invalidateOR);
el("quote-fill").addEventListener("click",invalidateOR);
el("or-run").addEventListener("click",()=>{
 invalidateOR();
 try{
  const input=orInputs(),result=optimizeCashflow(input.assets,input.budget,input.target,input.cap);
  if(!result.best){el("or-status").textContent="在此網格內無符合條件的配置。已搜尋 "+result.tested+" 組，最高可達月均 "+money(result.maxMean)+"。";return}
  const b=result.best;
  orSolution={key:JSON.stringify(input),weights:b.weights};
  el("or-status").textContent="已搜尋 "+result.tested+" 組，其中 "+result.feasible+" 組符合條件。";
  const table=document.createElement("table");table.className="sim-table";
  for(const row of [["ETF","預算配置","預估股數"],...simRows.map((r,i)=>[r.code,b.weights[i]+"%",b.shares[i].toLocaleString("zh-TW")])]){
   const tr=document.createElement("tr");row.forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td)});table.append(tr)
  }
  const note=document.createElement("p");note.textContent="投入 "+money(b.cost)+"｜保留 "+money(input.budget-b.cost)+"｜月均 "+money(b.mean)+"｜母體標準差 "+money(b.sd)+"｜最低月 "+money(Math.min(...b.monthly));
  el("or-result").append(table,note);el("or-apply").disabled=false;
 }catch(e){el("or-status").textContent="請檢查所有四檔價格、配息、月份及最佳化限制。"+e.message}
});
el("or-apply").addEventListener("click",()=>{
 try{
  if(!orSolution||orSolution.key!==JSON.stringify(orInputs())){invalidateOR();return}
  if(!confirm("套用模擬配置比例？不會變更配息月曆或下單。"))return;
  simRows.forEach((r,i)=>r.ratio=orSolution.weights[i]);
  try{localStorage.setItem(SIM_KEY,JSON.stringify(simRows))}catch{}
  renderSimRows();calculateSim();
  el("or-status").textContent="已套用比例；如需更新月曆，請另按加入月曆。";
 }catch{invalidateOR()}
});
