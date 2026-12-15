"use strict";
function cashflowStatistics(values) {
  if (!Array.isArray(values) || values.length !== 12 || values.some(v => !Number.isFinite(v) || v < 0)) {
    throw new RangeError("Expected twelve nonnegative monthly cash flows");
  }
  const total = values.reduce((a,b)=>a+b,0);
  const mean = total / 12;
  const variance = values.reduce((s,v)=>s+(v-mean)**2,0)/12;
  const sd = Math.sqrt(variance);
  if (![total,mean,variance,sd].every(Number.isFinite)) throw new RangeError("Cash flow exceeds numeric range");
  return {total,mean,variance,sd,cv:mean>0?sd/mean:null,min:Math.min(...values),max:Math.max(...values),covered:values.filter(v=>v>0).length};
}
if (typeof module !== "undefined" && module.exports) module.exports = {cashflowStatistics};
