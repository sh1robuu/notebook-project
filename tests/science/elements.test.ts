import {test} from 'node:test'
import assert from 'node:assert/strict'
import {elements,searchElements,insertElementText} from '../../src/modules/science/elements.ts'

test('118 distinct elements and positions, with 15 members per detached series',()=>{
 assert.equal(elements.length,118)
 assert.equal(new Set(elements.map(e=>e.symbol)).size,118)
 assert.equal(new Set(elements.map(e=>`${e.row}:${e.column}`)).size,118)
 assert.deepEqual(Array.from({length:7},(_,i)=>elements.filter(e=>e.period===i+1).length),[2,8,8,18,18,32,32])
 assert.equal(elements.filter(e=>e.weight!==null).length,84)
 for(const e of elements){
  assert.ok(e.column>=1&&e.column<=18)
  assert.equal(searchElements(e.symbol)[0],e)
  assert.equal(searchElements(e.name)[0],e)
  assert.equal(searchElements(String(e.z))[0],e)
 }
 for(const first of [57,89]){
  const series=elements.slice(first-1,first+14)
  assert.ok(series.every((e,i)=>e.group===null && e.column===3+i && e.row===e.period+2))
  assert.equal(elements[first+14].group,4)
 }
 assert.deepEqual([1,2,5,10,21,26,56,86,118].map(z=>elements[z-1].group),[1,18,13,18,3,8,2,18,18])
})

test('Vietnamese aliases, normalized and partial search',()=>{
 for(const q of [' FE ','sắt','Sat','26','iron']) assert.deepEqual(searchElements(q),[elements[25]])
 assert.equal(searchElements('dong')[0].symbol,'Cu')
 assert.ok(searchElements('ium').length>1)
 for(const q of ['0','119','1.5','xyz'])assert.deepEqual(searchElements(q),[])
})

test('insert names, location and available standard weight only',()=>{
 assert.equal(insertElementText(elements[25]),'Fe — Iron (Sắt)\nZ = 26 · Chu kì 4 · Nhóm 8\nNguyên tử khối chuẩn ≈ 55,845')
 assert.match(insertElementText(elements[56]),/Dãy Lanthanoid/)
 assert.doesNotMatch(insertElementText(elements[117]),/khối|null/)
})
