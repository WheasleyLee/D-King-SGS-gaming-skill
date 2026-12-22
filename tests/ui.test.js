import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('mock DOM: history cap, draft, confirmation, new game',async()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const element=()=>({children:[],append(...items){this.children.push(...items)},
    set value(v){this.text=String(v)},get value(){return this.text||''},
    click(){return this.onclick()},getContext(){return {drawImage(){}}},
    toDataURL(){return 'data:image/jpeg;base64,YQ=='}
  })
  const ui=Object.fromEntries([...html.matchAll(/\bid=(\w+)/g)].map(m=>[m[1],element()]))
  global.document={getElementById:id=>ui[id],createElement:element}
  global.createImageBitmap=async()=>({width:800,height:450,close(){}})
  let payload
  global.fetch=async(path,opts)=>{
    if(path==='/config')return Response.json({ready:true})
    payload=JSON.parse(opts.body)
    return Response.json({state:{role:'地主',phase:'自己出牌',hp:'2',maxhp:'4',hand:'杀',quota:'0',reach:'是',info:''},advice:'建议'})
  }
  await import('../src/app.js')
  ui.seat.value="next"
  ui.search.value="星魂"
  ui.search.oninput()
  ui.results.children[0].click()
  assert.equal(ui.next.value,"神姜维")
  ui.newgame.click()
  ui.sample.click()
  assert.match(ui.out.textContent,/补充/)
  for(let i=0;i<6;i++)ui.save.click()
  ui.self.value='丁姝'
  ui.roster.oninput()
  ui.file.onchange({target:{files:[{}]}})
  await new Promise(resolve=>setImmediate(resolve))
  ui.hand.value='闪'
  await ui.ai.click()
  assert.equal(payload.lineup.self,'丁姝')
  assert.equal(payload.history.length,5)
  assert.equal(ui.hand.value,'闪')
  ui.turn.value='上家'
  ui.apply.click()
  assert.equal(ui.self.value,'丁姝')
  assert.equal(ui.turn.value,'')
  ui.go.click()
  assert.match(ui.out.textContent,/暂缓/)
  ui.newgame.click()
  assert.equal(ui.self.value,'')
  assert.equal(ui.history.textContent+ui.hand.value+ui.result.textContent,'')
})
