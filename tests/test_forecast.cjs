const test=require("node:test"),assert=require("node:assert/strict");const {forecastDividend,forecastPrompt}=require("../docs/forecast.js");
test("weighted forecast",()=>{const r=forecastDividend([.4,.45,.5,.55],3000,4);assert.ok(Math.abs(r.wma-.5)<1e-12);assert.ok(Math.abs(r.base-6000)<1e-8);assert.ok(r.low<r.base&&r.high>r.base)});
test("zero and invalid data",()=>{assert.equal(forecastDividend([0,0],100,4).base,0);assert.throws(()=>forecastDividend([1,-1],100,4));assert.throws(()=>forecastDividend([1,2],1.5,4));assert.throws(()=>forecastDividend([1,2],100,3))});
test("prompt has computed data and caveat",()=>{assert.match(forecastPrompt({base:6000}),/6000/);assert.match(forecastPrompt({}),/不是信賴區間/)});
