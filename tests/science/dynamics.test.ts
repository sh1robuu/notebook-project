import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults,invalid} from '../../src/modules/science/types.ts'
import {dynamics} from '../../src/modules/science/dynamics/index.ts'
import {motionState,slope,oscillation,wave,gasState} from '../../src/modules/science/dynamics/state.ts'
const close=(v:number,e:number)=>assert.ok(Math.abs(v-e)<1e-9,`${v} vs ${e}`)
const [m,i,s,d,w,b,g]=dynamics.map(defaults)
test('motion: five modes, ground clamp and reversal',()=>{
const at=(mode:number)=>motionState({...m,mode,g:10,height:20,speed:10,a:-5})
close(at(0).at(3).x,30);close(at(1).at(3).vx,-5);close(at(2).end,2);close(at(3).at(5).x,20);close(at(4).at(20).y,0);const q=motionState({...m,height:0,g:10});close(q.at(q.end).x,40)
})
test('friction threshold and sign',()=>{const p={...i,g:10,angle:0,force:4};close(slope(p).friction,-4);close(slope({...p,force:5}).a,2.5);close(slope({...p,angle:30,force:0,muK:0}).a,-5)})
test('spring, damping and pendulum',()=>{const q=oscillation({...s,k:4},false);close(q.period,Math.PI);close(q.at(Math.PI/4).v,-1.6);close(oscillation({...d,g:4},true).period,Math.PI);const a=oscillation({...s,damping:.3},false);close(a.at(a.period).x,.8*Math.exp(-.3*a.period))})
test('boundary spectra and wave sign',()=>{for(const boundary of [0,1]){const q=wave({...b,length:12,boundary},true);close(q.wavelength,boundary?9.6:8);close(q.at(12,0),boundary?.75:0);for(const n of q.nodes)close(q.at(n,.13),0)}close(wave({...w,length:12},false).at(2,.5),.75)})
test('ideal gas',()=>{close(gasState(g).P,99.77355141783888);close(gasState({...g,process:1}).V,24.94338785445972);assert.ok(invalid(dynamics[6],{...g,temperature:0}))})
for(const model of dynamics)test(model.id+' reset',()=>{const p=defaults(model),v=model.scene(p);assert.equal(invalid(model,p),undefined);for(const t of [0,model.duration(p),0]){v.update(t);v.root.updateMatrixWorld();v.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));assert.ok(model.solve(p,t).graph?.points.flat().every(Number.isFinite))}})
