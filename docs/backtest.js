"use strict";
// Fixed initial allocations, buy and hold, fractional units, adjusted close total-return proxy.
function runBacktest(rows,weights,budget){
 if(!Array.isArray(rows)||rows.length<3||!Array.isArray(weights)||weights.length!==4||weights.some(w=>!Number.isFinite(w)||w<0)||weights.reduce((a,b)=>a+b,0)>100+1e-9||!Number.isFinite(budget)||budget<=0)throw Error("Invalid inputs");
 let previous="";
 for(const r of rows){if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date||r.date<=previous||!Array.isArray(r.prices)||r.prices.length!==4||r.prices.some(p=>!Number.isFinite(p)||p<=0))throw Error("Invalid or unordered prices");previous=r.date}
 const units=weights.map((w,i)=>budget*w/100/rows[0].prices[i]);
 const cash=budget*(1-weights.reduce((a,b)=>a+b,0)/100);
 const values=rows.map(r=>cash+r.prices.reduce((s,p,i)=>s+p*units[i],0));
 if(values.some(v=>!Number.isFinite(v)||v<=0))throw Error("Invalid portfolio values");
 const returns=values.slice(1).map((v,i)=>v/values[i]-1);
 const mean=returns.reduce((s,v)=>s+v,0)/returns.length;
 const sd=Math.sqrt(returns.reduce((s,v)=>s+(v-mean)**2,0)/(returns.length-1));
 let peak=values[0],mdd=0;
 for(const v of values){peak=Math.max(peak,v);mdd=Math.max(mdd,1-v/peak)}
 const years=(Date.parse(rows.at(-1).date)-Date.parse(rows[0].date))/86400000/365.25;
 return {values,end:values.at(-1),total:values.at(-1)/budget-1,cagr:(values.at(-1)/budget)**(1/years)-1,vol:sd*Math.sqrt(252),sharpe:sd>0?mean/sd*Math.sqrt(252):null,mdd};
}
function parseBacktestCSV(text){
 const lines=text.trim().replace(/^\uFEFF/,"").split(/\r?\n/);
 if(lines.shift()?.trim()!=="date,0050,00878,00919,00937B")throw Error("CSV 欄位必須是 date,0050,00878,00919,00937B");
 return lines.map(l=>{const p=l.split(",").map(x=>x.trim());if(p.length!==5||p.slice(1).some(x=>!x))throw Error("缺少價格欄位");return {date:p[0],prices:p.slice(1).map(Number)}});
}
if(typeof module!=="undefined"&&module.exports)module.exports={runBacktest,parseBacktestCSV};
