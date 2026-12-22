import {heroes,seats,lookup,context,updates,distinctCount,searchHeroes} from './heroes.js'
import {estimate} from './tracker.js'
import { advise } from './advice.js'
import { match } from './match.js'


const $=id=>document.getElementById(id),c=$('c'),g=c.getContext('2d'),v=$('v'),raw=document.createElement('canvas'),r=raw.getContext('2d',{willReadFrequently:true}),tiny=document.createElement('canvas')
tiny.width=32;tiny.height=24
let boxes=[],bank=[],guess=[],start=null,timer,stream,epoch=0
function stale(){$('out').textContent='请核对当前局面后重新分析';$('promptbox').hidden=true}
document.oninput=stale
const conditions={turn:'当前回合',rival:'响应对手',demand:'弹窗剩余张数',heal:'回复限制'}
function resetConditions(){
  for(const key of Object.keys(conditions))$(key).value=''
}
$('phase').onchange=()=>{resetConditions();stale()}
$('rival').onchange=()=>{$('demand').value='';stale()}
function clearState(){resetConditions();for(let k of ['hand','info','hp','maxhp','quota','reach','role','phase'])$(k).value='';stale()}
function stop(){epoch++;clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());stream=null;v.srcObject=null}
$('stop').onclick=()=>{stop();$('status').textContent='共享已停止，保留最后一帧'}
function draw(){
 if(!raw.width||c.hidden)return
 g.drawImage(raw,0,0);guess=[]
 for(let [x,y,w,h] of boxes){
 let t=tiny.getContext('2d',{willReadFrequently:true});t.drawImage(raw,x,y,w,h,0,0,32,24)
 let a=t.getImageData(0,0,32,24).data.filter((_,i)=>i%4!=3)
 const name=match(a,bank)
 guess.push(name);g.strokeStyle='#ffcc55';g.lineWidth=3;g.strokeRect(x,y,w,h)
 }
 $('status').textContent='样本 '+bank.length+' 张　从左到右的候选：'+(guess.join(' · ')||'尚未框选')+'　请手动核对'
}
function frame(src,w,h){
 if(!w||!h)return
 if(c.width!=w||c.height!=h){boxes=[];start=null}
 c.hidden=false;raw.width=c.width=w;raw.height=c.height=h;r.drawImage(src,0,0);draw()
}
async function load(f){if(!f)return;stop();discard();let id=epoch;try{let img=await createImageBitmap(f);if(id===epoch){clearState();frame(img,img.width,img.height)}img.close()}catch{$('status').textContent='无法打开，请选 PNG 或 JPG'}}
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''}
document.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();load(e.clipboardData.files[0])}}
$('share').onclick=async()=>{stop();discard();let id=epoch;try{
let s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});if(id!==epoch){s.getTracks().forEach(t=>t.stop());return}
stream=s;v.srcObject=s;s.getVideoTracks()[0].onended=()=>$('stop').click();await v.play();if(id!==epoch)return;clearState()
timer=setInterval(()=>{if(!start&&v.readyState>=2)frame(v,v.videoWidth,v.videoHeight)},1000)
}catch{if(id===epoch){stop();$('status').textContent='共享未开启，请用桌面浏览器或导入截图'}}}
function point(e){let b=c.getBoundingClientRect();return [Math.max(0,Math.min(c.width,(e.clientX-b.left)*c.width/b.width)),Math.max(0,Math.min(c.height,(e.clientY-b.top)*c.height/b.height))]}
c.onpointerdown=e=>{start=point(e);c.setPointerCapture(e.pointerId)}
c.onpointercancel=()=>{start=null;draw()}
c.onpointermove=e=>{if(start){draw();let [x,y]=point(e);g.strokeStyle='cyan';g.strokeRect(...start,x-start[0],y-start[1])}}
c.onpointerup=e=>{if(!start)return;let [x,y]=start,[u,l]=point(e);start=null;let w=u-x,h=l-y;if(w>=5&&h>=5){
let n=prompt('输入牌名保存样本，留空仅匹配，取消放弃框选')
if(n!==null){boxes.push([x,y,w,h]);boxes.sort((a,b)=>a[0]-b[0]);if(n.trim()){let t=tiny.getContext('2d');t.drawImage(raw,x,y,w,h,0,0,32,24);bank.push([t.getImageData(0,0,32,24).data.filter((_,i)=>i%4!=3),n.trim()])}}}draw()}
$('reset').onclick=()=>{boxes=[];draw()};$('wipe').onclick=()=>{bank=[];draw()}
$('take').onclick=()=>{if(guess.length){$('hand').value=guess.join(' ');stale()}}
$('sample').onclick=()=>{stop();discard();clearState();boxes=[];guess=[];c.hidden=true;$('status').textContent='模拟局面 · 无截图';['农民','自己出牌',2,4,'杀 闪 桃 无中生有 决斗','队友剩 1 点体力，地主 3 点体力，手牌 4 张'].forEach((x,i)=>$(['role','phase','hp','maxhp','hand','info'][i]).value=x);$('go').click()}

function readState() {
  const fields=Object.keys(labels)
  return Object.fromEntries(fields.map(key => [key, $(key).value.trim()]))
}
$('go').onclick=()=>{$('out').textContent='本次核对结果 · '+$('phase').value+'\n'+advise(readState())+'\n'+context(lineup())}
$('copy').onclick=async()=>{let q=$('promptbox');q.value='请按三国杀移动版斗地主分析截图。只用手杀版本，排除其他服和国战规则。先核对牌名和技能，区分可见事实与推测，不猜暗牌。先给当前一步及目标，再给理由、备选、风险和需要重新判断的条件。信息不足时指出缺项。\n'+describe(readState())+'\n'+context(lineup());q.hidden=false;q.select();try{await navigator.clipboard.writeText(q.value);$('out').textContent='已复制文字，请另附截图。'}catch{$('out').textContent='请手动复制下方文字并附截图。'}}

const records=[]
const labels={...seats,...conditions,role:'身份',phase:'阶段',hp:'体力',maxhp:'上限',hand:'手牌',quota:'出杀余量',reach:'合法杀目标',info:'补充'}
const describe=state=>Object.entries(labels).map(([key,name])=>name+'：'+(state[key]||'未知')).join(' · ')
let candidate,revision=0,ready=false
function discard(){
  revision++
  candidate=null
  $('apply').hidden=true
  $('result').textContent=''
  $('ai').disabled=!ready
}
$('save').onclick=()=>{
  const state=readState()
  if((state.role==='地主'&&state.phase==='队友濒死')||!state.role||!state.phase||!state.hand||!state.hp||!state.maxhp||/[?？]/.test(state.hand)
    ||!Number.isInteger(+state.hp)||!Number.isInteger(+state.maxhp)||+state.maxhp<1||+state.hp>+state.maxhp
    ||(+state.hp<=0)!==(state.phase==='自己濒死')||state.info.length+state.hand.length>2000){
    $('history').textContent='请核对身份、阶段、体力、手牌，手牌和补充合计限 2000 字。'
    return
  }
  records.push(state)
  if(records.length>5)records.shift()
  $('history').textContent=records.map((item,i)=>(i+1)+'. '+describe(item)).join('\n')
}
$('newgame').onclick=()=>{
  stop();discard();clearState()
  records.length=0
  for(const key of [...Object.keys(seats),'card','initial','seen','pool','opponent'])$(key).value=''
  $('chance').textContent=''
  renderRoster()
  $('history').textContent=''
  $('promptbox').value=''
  c.hidden=true
  raw.width=c.width=0
  boxes=[];guess=[];start=null
  $('status').textContent='新对局 · 等待截图'
}
fetch('/config').then(res=>res.json()).then(cfg=>{
  ready=cfg.ready
  $('provider').textContent=ready?cfg.model+' · '+cfg.url:'本地模式 · 配置 SGS_API_KEY、SGS_MODEL 和 SGS_BASE_URL 后重启。'
  $('ai').disabled=!ready
}).catch(()=>{$('provider').textContent='本地模式 · 请用 npm start 启动'})
$('ai').onclick=async()=>{
  if(c.hidden||!raw.width){$('result').textContent='请先导入截图。';return}
  stop();discard()
  const id=revision
  $('ai').disabled=true
  $('result').textContent='正在分析当前帧…'
  try{
    const snap=document.createElement('canvas')
    const scale=Math.min(1,2048/Math.max(raw.width,raw.height))
    snap.width=Math.max(1,Math.round(raw.width*scale))
    snap.height=Math.max(1,Math.round(raw.height*scale))
    snap.getContext('2d').drawImage(raw,0,0,snap.width,snap.height)
    const response=await fetch('/analyze',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({lineup:lineup(),image:snap.toDataURL('image/jpeg',0.9),history:records})})
    const data=await response.json()
    if(id!==revision)return
    if(!response.ok){$('result').textContent=data.error;return}
    candidate=data.state
    $('result').textContent='识别草稿 · 请核对\n'+describe(candidate)+'\n\n模型建议（未经规则验证）\n'+data.advice
    $('apply').hidden=false
  }catch{if(id===revision)$('result').textContent='本地服务连接失败，请重试。'}
  finally{if(id===revision)$('ai').disabled=!ready}
}
$('apply').onclick=()=>{
  if(!candidate)return
  resetConditions()
  for(const key of ['role','phase','hp','maxhp','hand','quota','reach','info'])$(key).value=candidate[key]??''
  $('apply').hidden=true
  stale()
}

function lineup(){
  return Object.fromEntries(Object.keys(seats).map(k=>[k,$(k).value.trim()]))
}
function renderRoster(){
  const box=$('hints')
  box.textContent=''
  for(const [key,name] of Object.entries(lineup())){
    if(!name)continue
    const entry=lookup(name)
    if(!entry){
      box.append(seats[key]+(name==='国战于禁'?'：国战专用，请重新选择。':'：未收录此手杀版本，请核对客户端技能。')+'\n')
      continue
    }
    const [version,skills,hint,url]=entry
    const link=document.createElement('a')
    link.href=url
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent=[seats[key],version,updates[version],skills,'查来源 ↗'].filter(Boolean).join(' · ')
    box.append(link,hint+'\n')
  }
}
for(const [name,skills] of heroes){
  const option=document.createElement('option')
  option.value=name
  option.label=[updates[name],skills].filter(Boolean).join(' · ')
  $('options').append(option)
}
$('roster').oninput=()=>{resetConditions();discard();renderRoster()}
$('calc').onclick=estimate
$('ledger').oninput=()=>{$('chance').textContent=''}

$('summary').textContent='武将图鉴 · '+distinctCount+' 个去重将名 / '+heroes.length+' 个版本'
function showMatches(){
  const rows=searchHeroes($('search').value)
  $('count').textContent=rows.length?'匹配 '+rows.length+' 个版本，点击填入所选座次':'无匹配，请尝试简短的将名或技能名'
  $('results').textContent=''
  for(const [name,skills] of rows){
    const item=document.createElement('button')
    item.textContent=name+'　'+skills
    item.onclick=()=>{
      $($('seat').value).value=name
      resetConditions()
      discard()
      renderRoster()
      stale()
      $('directory').open=false
    }
    $('results').append(item)
  }
}
$('directory').ontoggle=()=>{if($('directory').open)showMatches()}
$('search').oninput=showMatches
