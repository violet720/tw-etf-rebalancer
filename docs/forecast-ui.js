"use strict";
(()=>{
const get=id=>document.getElementById(id);
const codes=["0050","00878","00919","00937B"];
let latest=null;
const fields=codes.map(code=>{
 const tr=document.createElement("tr"),label=document.createElement("td");label.textContent=code;tr.append(label);
 const items=["shares","history","frequency"].map(field=>{
 const td=document.createElement("td"),input=document.createElement(field==="frequency"?"select":"input");
 input.setAttribute("aria-label",code+" "+({shares:"持股股數",history:"歷史每股配息",frequency:"年配息次數"}[field]));
 if(field==="frequency"){for(const v of [1,2,4,12]){const o=document.createElement("option");o.value=v;o.textContent=v;input.append(o)}input.value="4"}
 else if(field==="shares"){input.type="number";input.min="0";input.step="1";input.placeholder="股數"}
 else{input.placeholder="0.4,0.45,0.5,0.55"}
 td.append(input);tr.append(td);return input;
 });get("forecast-body").append(tr);return items;
});
const fmt=n=>n.toLocaleString("zh-TW",{maximumFractionDigits:2});
function reset(){latest=null;for(const id of ["forecast-annual","forecast-range","forecast-monthly"])get(id).textContent="—";get("forecast-result").replaceChildren();get("forecast-prompt").value="";get("forecast-copy").disabled=true;get("forecast-status").textContent="資料已變更，請重新計算。"}
get("forecast-body").addEventListener("input",reset);get("forecast-body").addEventListener("change",reset);
get("forecast-run").addEventListener("click",()=>{
 reset();
 try{
 const rows=[];fields.forEach(([shares,history,freq],i)=>{
 if(!shares.value.trim()&&!history.value.trim())return;
 if(!shares.value.trim()||!history.value.trim())throw Error(codes[i]+" 請填股數與歷史配息");
 const parts=history.value.trim().split(/[,，、\s]+/);if(parts.some(s=>!s))throw Error("歷史配息格式錯誤");
 rows.push({code:codes[i],...forecastDividend(parts.map(Number),Number(shares.value),Number(freq.value))});
 });if(!rows.length)throw Error("請至少輸入一檔 ETF");
 const totals=["low","base","high"].map(k=>rows.reduce((s,r)=>s+r[k],0));if(!totals.every(Number.isFinite))throw Error("數值過大");
 const table=document.createElement("table");table.className="sim-table";
 const output=[["ETF","平均每股","加權平均每股","歷史標準差","保守年配息","基準年配息","樂觀年配息"],...rows.map(r=>[r.code,...[r.mean,r.wma,r.sd,r.low,r.base,r.high].map(fmt)]),["年度合計","—","—","—",...totals.map(fmt)],["月平均","—","—","—",...totals.map(v=>fmt(v/12))]];
 for(const row of output){const tr=document.createElement("tr");row.forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td)});table.append(tr)}
 get("forecast-result").append(table);get("forecast-annual").textContent="NT$ "+fmt(totals[1]);get("forecast-range").textContent="NT$ "+fmt(totals[0])+" ～ "+fmt(totals[2]);get("forecast-monthly").textContent="NT$ "+fmt(totals[1]/12);latest={source:"手動輸入、未驗證歷史資料",rows,annual:{low:totals[0],base:totals[1],high:totals[2]}};get("forecast-prompt").value=forecastPrompt(latest);get("forecast-copy").disabled=false;get("forecast-status").textContent="計算完成。未變更月曆或配置；配息次數須自行確認。";
 }catch(e){get("forecast-status").textContent=e.message}
});
get("forecast-copy").addEventListener("click",async()=>{if(!latest)return;try{await navigator.clipboard.writeText(get("forecast-prompt").value);get("forecast-status").textContent="已複製分析提示，可貼到 ChatGPT。"}catch{get("forecast-prompt").select();get("forecast-status").textContent="請手動複製選取文字。"}});
})();
