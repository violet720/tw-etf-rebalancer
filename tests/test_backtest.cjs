const test=require("node:test"),assert=require("node:assert/strict");const {runBacktest,parseBacktestCSV}=require("../docs/backtest.js");
const rows=[{date:"2025-01-02",prices:[100,100,100,100]},{date:"2025-01-03",prices:[120,100,100,100]},{date:"2025-01-06",prices:[90,100,100,100]}];
test("return and drawdown",()=>{const r=runBacktest(rows,[100,0,0,0],1000);assert.equal(r.end,900);assert.ok(Math.abs(r.total+.1)<1e-12);assert.ok(Math.abs(r.mdd-.25)<1e-12)});
test("cash and fractional units",()=>{assert.equal(runBacktest(rows,[50,0,0,0],1000).end,950)});
test("reject invalid dates, weights and missing prices",()=>{assert.throws(()=>runBacktest([...rows].reverse(),[100,0,0,0],1000));assert.throws(()=>runBacktest(rows,[100,1,0,0],1000));assert.throws(()=>parseBacktestCSV("date,0050,00878,00919,00937B\n2025-01-01,1,,1,1"))});
test("flat series",()=>{const r=runBacktest(rows,[0,0,0,0],1000);assert.equal(r.vol,0);assert.equal(r.sharpe,null);assert.equal(r.mdd,0)});
