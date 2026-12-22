import test from 'node:test'
import assert from 'node:assert/strict'
import {advise} from '../src/advice.js'

const base={role:'农民',phase:'响应杀',hp:'2',maxhp:'4',hand:'闪',next:'界吕布',rival:'下家'}
for(const [title,patch,expected] of [
  ['谋吕布对手待定',{next:'谋吕布',rival:''},/请先确认对手/],
  ['丁姝先出实体闪',{self:'丁姝',hand:'闪 杀'},/照抚补第二张闪/],
  ['双闪不足',{},/两张闪.*尚缺1/],
  ['只剩一张响应',{demand:'1'},/优先出闪/],
  ['吕布不是对手',{rival:'上家'},/优先出闪/],
  ['没有指定对手',{rival:''},/先确认对手/],
  ['区分谋吕布',{next:'谋吕布'},/弹窗/],
  ['火杀龙胆补闪',{hand:'闪 火杀',self:'界·赵云'},/龙胆将火杀转闪/],
  ['决斗双杀',{phase:'响应决斗',hand:'雷杀 闪',self:'赵云',quota:'0'},/龙胆将闪转杀/],
  ['黑闪不重复计算',{hand:'黑桃闪',self:'甄姬'},/尚缺1/],
  ['倾国补足双闪',{hand:'闪 ♠杀',self:'甄姬'},/倾国/],
  ['龙魂梅花转闪',{hand:'闪 梅花桃',self:'神赵云'},/龙魂/],
  ['龙魂方块转杀',{phase:'响应决斗',hand:'杀 ♦闪',self:'神赵云'},/龙魂/],
  ['武圣转杀',{phase:'响应决斗',hand:'火杀 红桃闪',self:'关羽'},/武圣/],
  ['照抚不能直接补双闪',{hand:'杀',self:'丁姝'},/尚缺2/],
  ['禁止回血优先',{phase:'自己濒死',hp:0,hand:'酒 桃',heal:'禁止'},/禁止回复/],
  ['贾诩回合完杀',{phase:'队友濒死',next:'贾诩',turn:'下家',hand:'桃'},/不能对队友用桃/],
  ['其他人回合可用桃',{phase:'队友濒死',next:'贾诩',turn:'上家',hand:'桃'},/优先出桃/],
  ['完杀不限制濒死者自救',{phase:'自己濒死',hp:'0',next:'贾诩',turn:'下家',hand:'桃'},/先用桃/],
  ['华佗回合外急救',{phase:'队友濒死',self:'华佗',turn:'上家',hand:'♥杀'},/急救/],
  ['华佗回合内无急救',{phase:'队友濒死',self:'华佗',turn:'自己',hand:'♥杀'},/检查救援/],
  ['咆哮突破次数',{phase:'自己出牌',quota:0,self:'界张飞',hand:'杀'},/咆哮/],
  ['咆哮不突破目标禁用',{phase:'自己出牌',quota:0,reach:'否',self:'界张飞',hand:'杀'},/没有合法目标/],
  ['非梅花不套用维清',{phase:'自己出牌',quota:0,self:'魔曹植',hand:'红桃杀'},/暂缓/],
  ['花色标注桃',{phase:'自己出牌',hp:'1',hand:'方块桃 无中生有'},/吃桃/]
])test(title,()=>assert.match(advise({...base,...patch}),expected))
