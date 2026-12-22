import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,lookup,context,updates} from '../src/heroes.js'
import {advise} from '../src/advice.js'
test('each entry has distinct version, source and skill',()=>{
  assert.ok(heroes.length>=67)
  for(const row of heroes){
    assert.equal(lookup(row[0]),row)
    assert.ok(row[1]&&row[2])
    assert.equal(new URL(row[3]).protocol,'https:')
  }
  for(const name in updates)assert.ok(lookup(name))
})
test('do not conflate editions',()=>{
  assert.notEqual(lookup('界·徐盛'),lookup('徐盛'))
  assert.equal(lookup('曹植'),undefined)
  assert.equal(lookup('谋·马超')[0],'谋马超')
  assert.match(context({next:'魔曹植'}),/下家.*维清/)
})
test('conditional response and quota exception',()=>{
  const state={role:'农民',hp:'2',maxhp:'4',hand:'杀',phase:'响应杀',self:'丁姝'}
  assert.match(advise(state),/照抚/)
  assert.match(advise({...state,self:'魔曹植',phase:'自己出牌',quota:'0'}),/梅花/)
  assert.doesNotMatch(advise({...state,hand:'?'}),/照抚/)
})
test('check recovery restrictions and rescue triggers before recommending peach',()=>{
  const state={role:'农民',phase:'队友濒死',hp:'2',maxhp:'4',hand:'桃',next:'星·马岱',last:'界朱治'}
  assert.match(advise(state),/隐锋.*安国/)
  assert.doesNotMatch(advise(state),/优先出桃/)
})
