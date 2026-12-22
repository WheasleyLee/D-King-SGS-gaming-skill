import test from 'node:test'
import assert from 'node:assert/strict'
import {probability} from '../src/tracker.js'
test('sampling without replacement',()=>assert.ok(Math.abs(probability(10,2,2)-17/45)<1e-9))
test('guaranteed, absent, empty hand',()=>{
  assert.equal(probability(10,8,3),1)
  assert.equal(probability(10,0,5),0)
  assert.equal(probability(10,8,0),0)
})
test('impossible counts',()=>assert.equal(probability(10,11,2),null))
