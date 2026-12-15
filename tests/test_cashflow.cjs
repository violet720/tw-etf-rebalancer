const test=require("node:test");
const assert=require("node:assert/strict");
const {cashflowStatistics}=require("../docs/cashflow.js");
test("equal monthly income",()=>{const s=cashflowStatistics(Array(12).fill(100));assert.equal(s.mean,100);assert.equal(s.sd,0);assert.equal(s.cv,0)});
test("zero income and undefined CV",()=>{const s=cashflowStatistics(Array(12).fill(0));assert.equal(s.cv,null);assert.equal(s.covered,0)});
test("zero months remain in population",()=>{const s=cashflowStatistics([1200,...Array(11).fill(0)]);assert.equal(s.mean,100);assert.equal(s.variance,110000);assert.equal(s.covered,1)});
test("manual million-dollar scenario",()=>{const s=cashflowStatistics([5696.904,2196.504,24512.704,5696.904,1492.704,24512.704,5696.904,2196.504,24512.704,5696.904,1492.704,24512.704]);assert.ok(Math.abs(s.total-128216.848)<1e-6);assert.ok(Math.abs(s.sd-9905.603371436908)<1e-6);assert.ok(Math.abs(s.cv-.9270797271294869)<1e-9)});
test("invalid observations",()=>{assert.throws(()=>cashflowStatistics([1]));assert.throws(()=>cashflowStatistics(Array(12).fill(-1)));assert.throws(()=>cashflowStatistics(Array(12).fill(Infinity)))});
