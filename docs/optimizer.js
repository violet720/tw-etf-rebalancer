"use strict";
// Exhaustive search on a 5 percentage-point budget grid, including unused cash.
function optimizeCashflow(assets,budget,target,cap){
 if(!Array.isArray(assets)||assets.length!==4||!Number.isFinite(budget)||budget<=0||!Number.isFinite(target)||target<=0||!Number.isFinite(cap)||cap<5||cap>100)throw new RangeError("Invalid optimization inputs");
 for(const a of assets){
  if(!Number.isFinite(a.price)||a.price<=0||!Number.isFinite(a.dividend)||a.dividend<0||!Array.isArray(a.months)||!a.months.length||a.months.some(m=>!Number.isInteger(m)||m<1||m>12)||new Set(a.months).size!==a.months.length||!Number.isSafeInteger(Math.floor(budget/a.price)))throw new RangeError("Invalid asset assumptions");
 }
 const step=5, limit=Math.floor(cap/step), units=20;
 const choices=assets.map(a=>Array.from({length:limit+1},(_,k)=>{
  const shares=Math.floor(budget*(k*step/100)/a.price);
  const cost=shares*a.price;
  const monthly=Array(12).fill(0);
  for(const m of a.months)monthly[m-1]=shares*a.dividend;
  if(!Number.isFinite(cost)||monthly.some(v=>!Number.isFinite(v)))throw new RangeError("Numeric overflow");
  return {shares,cost,monthly,weight:k*step};
 }));
 let best=null, tested=0, feasible=0,maxMean=0;
 const selected=[];
 function visit(i,remaining){
  if(i<4){
   for(let k=0;k<=Math.min(remaining,limit);k++){selected[i]=choices[i][k];visit(i+1,remaining-k)}
   return;
  }
  tested++;
  const cost=selected.reduce((s,a)=>s+a.cost,0);
  if(cost>budget+1e-7||selected.some(a=>a.cost>budget*cap/100+1e-7))return;
  const monthly=Array.from({length:12},(_,m)=>selected.reduce((s,a)=>s+a.monthly[m],0));
  const total=monthly.reduce((s,v)=>s+v,0),mean=total/12;
  const variance=monthly.reduce((s,v)=>s+(v-mean)**2,0)/12;
  if(!Number.isFinite(variance)||!Number.isFinite(mean))throw new RangeError("Numeric overflow");
  maxMean=Math.max(maxMean,mean);
  if(mean+1e-8<target)return;
  feasible++;
  if(!best||variance<best.variance-1e-8||(Math.abs(variance-best.variance)<=1e-8&&mean>best.mean)){
   best={weights:selected.map(a=>a.weight),shares:selected.map(a=>a.shares),cost,monthly,mean,variance,sd:Math.sqrt(variance),total};
  }
 }
 visit(0,units);
 return {best,tested,feasible,maxMean,step};
}
if(typeof module!=="undefined"&&module.exports)module.exports={optimizeCashflow};
