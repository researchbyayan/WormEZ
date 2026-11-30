// The Rust/WebAssembly geometry (native/anatomy-core) must match the JS geometry on real-shaped outlines.
const test=require('node:test'),assert=require('node:assert');
const A=require('../lib/anatomy.js');
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;};}
function blob(r,cx,cy,len,wid,bend,n,noise){const pts=[];for(let i=0;i<n;i++){const t=i/n*2*Math.PI,u=Math.cos(t)*len/2,v=Math.sin(t)*wid/2;const x=u,y=v+bend*(u/len)**2*len;pts.push({x:cx+x+(r()-.5)*noise,y:cy+y+(r()-.5)*noise});}return pts;}
test('wasm is loaded in node',()=>assert.ok(A.wasmReady()));
test('wasm geometry matches JS geometry',()=>{
  const r=rng(42);let compared=0,nulls=0;
  for(let k=0;k<300;k++){
    const o=blob(r,200+r()*400,100+r()*300,8+r()*160,3+r()*25,(r()-.5)*1.2,6+Math.floor(r()*200),r()*3);
    const a=A.geometryJs(o),b=A.geometry(o);
    assert.strictEqual(a===null,b===null,`null mismatch at case ${k}`);
    if(!a){nulls++;continue;}compared++;
    assert.ok(Math.abs(a.length-b.length)<1e-6,`length ${a.length} vs ${b.length}`);
    for(let j=0;j<21;j++)assert.ok(Math.hypot(a.line[j].x-b.line[j].x,a.line[j].y-b.line[j].y)<1e-6,`case ${k} point ${j}`);
  }
  assert.ok(compared>100,`only ${compared} non-null cases (${nulls} null)`);
});
test('degenerate input',()=>{for(const o of [null,[],[{x:1,y:1}],Array.from({length:8},()=>({x:5,y:5})),Array.from({length:8},(_,i)=>({x:i,y:NaN}))]){assert.strictEqual(A.geometry(o),A.geometryJs(o)===null?null:A.geometry(o));}});
