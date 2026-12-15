const test=require("node:test");
const assert=require("node:assert/strict");
const {optimizeCashflow}=require("../docs/optimizer.js");
const a=[{price:85.2,dividend:.6,months:[2,8]},{price:27.15,dividend:1.25,months:[3,6,9,12]},{price:26.16,dividend:1.1,months:[1,4,7,10]},{price:14.47,dividend:.072,months:Array.from({length:12},(_,i)=>i+1)}];
test("budget, cap, target and whole shares",()=>{const r=optimizeCashflow(a,1e6,5000,50);assert.ok(r.best);assert.ok(r.best.cost<=1e6);assert.ok(r.best.mean>=5000);assert.ok(r.best.weights.every(w=>w<=50));assert.ok(r.best.shares.every(Number.isInteger));assert.ok(r.feasible>0)});
test("infeasible target",()=>{assert.equal(optimizeCashflow(a,1e6,1e9,50).best,null)});
test("constant cash flow gives zero variance",()=>{const x=Array.from({length:4},()=>({price:10,dividend:1,months:Array.from({length:12},(_,i)=>i+1)}));assert.equal(optimizeCashflow(x,1000,50,50).best.sd,0)});
test("invalid inputs",()=>{assert.throws(()=>optimizeCashflow(a,0,5000,50));assert.throws(()=>optimizeCashflow(a,1e6,0,50));assert.throws(()=>optimizeCashflow(a,1e6,5000,101));assert.throws(()=>optimizeCashflow(a.map(x=>({...x,price:0})),1e6,5000,50))});
