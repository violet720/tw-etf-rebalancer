"use strict";
function forecastDividend(history,shares,frequency){
 if(!Array.isArray(history)||history.length<2||history.length>24||history.some(x=>!Number.isFinite(x)||x<0)||!Number.isSafeInteger(shares)||shares<0||![1,2,4,12].includes(frequency))throw Error("Invalid forecast inputs");
 const n=history.length,mean=history.reduce((a,b)=>a+b,0)/n;
 const wma=history.reduce((s,d,i)=>s+d*(i+1),0)/(n*(n+1)/2);
 const sd=Math.sqrt(history.reduce((s,d)=>s+(d-mean)**2,0)/n);
 const base=shares*frequency*wma,low=shares*frequency*Math.max(0,wma-sd),high=shares*frequency*(wma+sd);
 if(![mean,wma,sd,base,low,high].every(Number.isFinite))throw Error("Numeric overflow");
 return {mean,wma,sd,base,low,high,shares,frequency,n};
}
function forecastPrompt(results){
 return "你是 ETF 配息研究助理。以下是使用者手動輸入資料，由確定性數學程式計算的情境結果。只解釋數據、比較情境、指出限制；不得編造行情或配息、不得提供買賣指令。保守與樂觀情境為加權平均±歷史母體標準差，不是信賴區間。以繁體中文回答，清楚說明不是保證收入。\n"+JSON.stringify(results,null,2);
}
if(typeof module!=="undefined"&&module.exports)module.exports={forecastDividend,forecastPrompt};
