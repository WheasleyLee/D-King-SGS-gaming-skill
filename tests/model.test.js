import test from 'node:test'
import assert from 'node:assert/strict'
import {config,analyze} from '../model.js'
import {advise} from '../src/advice.js'

const settings=config({SGS_BASE_URL:'https://example.invalid/v1/',SGS_MODEL:'vision',SGS_API_KEY:'dummy'})
const input={image:'data:image/jpeg;base64,YQ==',history:[{role:'农民'}]}
test('send snapshot and history, preserve numeric zero',async()=>{
  const result=await analyze(input,settings,async(url,options)=>{
    assert.equal(url,'https://example.invalid/v1/chat/completions')
    assert.equal(options.redirect,'error')
    assert.equal(options.headers.Authorization,'Bearer dummy')
    const content=JSON.parse(options.body).messages[1].content
    assert.equal(content[1].image_url.url,input.image)
    assert.match(content[0].text,/农民/)
    return Response.json({choices:[{message:{content:JSON.stringify({hp:0,quota:0,advice:'等待救援'})}}]})
  })
  assert.equal(result.state.hp,'0')
  assert.equal(result.state.quota,'0')
  assert.equal(result.state.hand,'')
})
test('reject insecure provider',()=>assert.throws(()=>config({SGS_BASE_URL:'http://example.invalid'})))
test('reject oversized history before sending',()=>assert.rejects(analyze({...input,history:Array(6)},settings,()=>assert.fail()),/输入无效/))
test('malformed model response',()=>assert.rejects(analyze(input,settings,async()=>Response.json({choices:[{message:{content:'{}'}}]})),/输出无效/))
test('provider failure hides response body',()=>assert.rejects(analyze(input,settings,async()=>new Response('secret',{status:401})),/^Error: HTTP 401$/))
const state={role:'地主',hp:'2',maxhp:'4',phase:'自己出牌',hand:'杀'}
test('no remaining attacks',()=>assert.match(advise({...state,quota:'0'}),/暂缓/))
test('no legal target',()=>assert.match(advise({...state,reach:'否'}),/暂缓/))
test('duel independent of attack quota',()=>assert.match(advise({...state,phase:'响应决斗',quota:'0'}),/出杀/))
