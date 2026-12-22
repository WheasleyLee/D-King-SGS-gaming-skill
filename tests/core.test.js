import test from 'node:test'
import assert from 'node:assert/strict'
import { advise } from '../src/advice.js'
import { match } from '../src/match.js'

for (const [phase, hand, hp, expected, role='农民'] of [
  ['自己出牌','杀 无中生有',2,/补充/],
  ['自己出牌','杀',2,/攻击的农民/,'地主'],
  ['自己出牌','火杀',2,/杀地主/],
  ['响应杀','闪',1,/出闪/],
  ['响应决斗','雷杀',1,/出杀/],
  ['自己濒死','酒',-1,/回复 2/],
  ['队友濒死','桃',2,/出桃/],
  ['队友濒死','桃',2,/核对身份/,'地主'],
  ['自己出牌','?',2,/核对所有/]
]) {
  test([role,phase,hand].join(' '), () => {
    assert.match(advise({role,phase,hand,hp:String(hp),maxhp:'4'}), expected)
  })
}
const samples = [[[10,20,30],'杀']]
test('near match',()=>assert.equal(match([10,22,30],samples),'杀'))
test('reject unrelated',()=>assert.equal(match([100,100,100],samples),'?'))
test('reject ambiguous',()=>assert.equal(match([10,20,30],[...samples,[[10,20,31],'闪']]),'?'))
