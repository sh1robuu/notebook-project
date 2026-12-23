import test from 'node:test';
import assert from 'node:assert/strict';
import {circuitExample, newDiagram, part, connect, isDiagram} from '../../src/modules/science/diagram.ts';
import {solveCircuit} from '../../src/modules/science/circuit.ts';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} ≠ ${y}`);
test('series, rotation, labels, edits and a broken wire',()=>{
 const d=circuitExample(false);
 assert.ok(isDiagram(d));
 const a=solveCircuit(d);
 near(a.current,.04); near(a.resistance,300);
 near(a.branches[0].voltage,4); near(a.branches[1].voltage,8);
 d.parts[1].reading=200; d.parts[1].angle=270; d.parts[2].label='R1';
 near(solveCircuit(d).current,.03);
 d.wires.pop(); assert.equal(solveCircuit(d).status,'open');
});
test('parallel current sum and ideal voltmeter',()=>{
 const d=circuitExample(true);d.parts.push(part(6,'voltmeter',220,220));
 const a=solveCircuit(connect(connect(d,{id:6,index:0},{id:4,index:0}),{id:6,index:1},{id:5,index:0}));
 near(a.current,.18);near(a.resistance,200/3);
 near(a.branches[0].current,.12); near(a.branches[1].current,.06); near(a.branches[2].voltage,12);
});
test('switch and ideal ammeter',()=>{
 const d=newDiagram(false);
 const a=solveCircuit(d);assert.equal(a.status,'open');near(a.current,0);
 d.parts[2].closed=true; near(solveCircuit(d).branches[1].current,.06);
 d.parts[1].kind='variable';d.parts[0].kind='cell';near(solveCircuit(d).current,.06);
});
test('short, unsupported symbols, invalid data, floating branch',()=>{
 const d=circuitExample(false); assert.equal(solveCircuit(connect(d,{id:4,index:0},{id:5,index:0})).status,'short');
 d.parts.push(part(6,'resistor',20,20),part(7,'resistor',40,40));
 const c=solveCircuit(connect(d,{id:6,index:0},{id:7,index:0}));assert.equal(c.branches.at(-1).voltage,null);
 for(const kind of ['source','lamp','diode']){d.parts[5].kind=kind;assert.equal(solveCircuit(d).status,'unsupported')}
 d.parts[5].kind='resistor';for(const reading of [NaN,-5,0,Infinity]){d.parts[5].reading=reading;assert.equal(solveCircuit(d).status,'invalid')}
});
