import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,lookup,context,updates,baseName,distinctCount,searchHeroes} from '../src/heroes.js'
import {advise} from '../src/advice.js'
test('each entry has distinct version, source and skill',()=>{
  assert.ok(heroes.length>=382)
  for(const row of heroes){
    assert.equal(lookup(row[0]),row)
    assert.ok(row[1]&&row[2])
    assert.equal(new URL(row[3]).protocol,'https:')
  }
  for(const name in updates)assert.ok(lookup(name))
})
test('do not conflate editions',()=>{
  assert.notEqual(lookup('界·徐盛'),lookup('徐盛'))
  assert.equal(lookup('曹植')[1],'落英、酒诗')
  assert.notEqual(lookup('曹植'),lookup('魔曹植'))
  assert.equal(lookup('谋曹植'),undefined)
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

test('coverage counts distinct names, not editions',()=>{
  assert.equal(distinctCount,246)
  assert.ok(distinctCount>=200)
  assert.equal(baseName('SP·孙策'),baseName('界孙策'))
  assert.equal(baseName('卧龙诸葛'),baseName('谋诸葛亮'))
  assert.equal(baseName('魔曹植'),baseName('曹植'))
  assert.equal(lookup('卧龙诸葛亮'),lookup('卧龙诸葛'))
})
test('unique mobile source IDs and explicit community exceptions',()=>{
  const ids=new Set()
  for(const [name,skills,hint,url] of heroes){
    const page=new URL(url)
    if(['苏越','SP孙策'].includes(name)){
      assert.match(hint,/社区资料/)
      continue
    }
    assert.match(page.hostname,/^(www|wwwtest)\.sanguosha\.cn$/)
    const id=page.pathname.match(/hero-detail-(\d+)\.html$/)?.[1]
    assert.ok(id&&!ids.has(id),name)
    ids.add(id)
    assert.equal(new Set(skills.split('、')).size,skills.split('、').length)
    assert.ok(hint.length>=6,name)
  }
})
test('search by version, alternate separator, skill or Latin prefix',()=>{
  assert.equal(searchHeroes('徐盛')[0][0],'徐盛')
  assert.equal(searchHeroes('谋 · 黄忠')[0][0],'谋黄忠')
  assert.equal(searchHeroes('sp孙策')[0][0],'SP孙策')
  assert.deepEqual(searchHeroes('破军').map(r=>r[0]).sort(),['徐盛','界徐盛'].sort())
  assert.equal(searchHeroes('不存在的武将').length,0)
})
test('new heroes reach lineup context with distinct skill sets',()=>{
  const prompt=context({self:'神姜维',next:'势钟会',last:'文鸯'})
  assert.match(prompt,/星魂[\s\S]+肆恣[\s\S]+却敌/)
  assert.doesNotMatch(prompt,/未收录/)
})
