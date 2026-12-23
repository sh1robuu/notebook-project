import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultFigureStyle,mathFigureSampleCount,mathFigureSourceSize,validateMathFigure,type GraphFigure} from '../../src/modules/math/descriptor.ts';
import {parseExpression} from '../../src/modules/math/expression.ts';
import {samplePlot} from '../../src/modules/math/plot.ts';
import {verifyMathFigures} from '../../src/modules/math/integrity.ts';
const viewport={xMin:-5,xMax:5,yMin:-5,yMax:10},sampleSize={width:640,height:400};
function plot(source:string){const p=parseExpression(source);assert.equal(p.status,'supported');const s=samplePlot(p.value,viewport,sampleSize);assert.equal(s.status,'supported');return {expression:p.value,data:s.value}}
const first:GraphFigure={kind:'graph',schemaVersion:1,viewport,sampleSize,style:defaultFigureStyle,...plot('x^2')};
const second={...plot('(1.25)x'),stroke:'#754631',parameters:{template:'ax',values:{a:1.25}}};
const multi:GraphFigure={...first,additionalCurves:[second],parameterSteps:{a:0.01}};
test('Retain v1 and verify every curve',()=>{
verifyMathFigures([first,JSON.parse(JSON.stringify(multi))]);
assert.equal(mathFigureSampleCount(multi),mathFigureSampleCount(first)+mathFigureSampleCount({...first,data:second.data}));assert.ok(mathFigureSourceSize(multi)>mathFigureSourceSize(first));
const bad=structuredClone(multi);bad.additionalCurves![0].data.segments[0][1].y+=0.01;assert.throws(()=>verifyMathFigures([bad]));
});
test('Reject bad curve metadata',()=>{
for (const additionalCurves of [[],Array(6).fill(second),[{...second,stroke:'url(foo)'}],[{...second,parameters:{template:'ax',values:{a:2}}}]]) assert.throws(()=>validateMathFigure({...multi,additionalCurves}));
assert.throws(()=>validateMathFigure({...multi,parameterSteps:{a:0.03}}));
});
