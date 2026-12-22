import { advise } from './advice.js'
import { match } from './match.js'


const $=id=>document.getElementById(id),c=$('c'),g=c.getContext('2d'),v=$('v'),raw=document.createElement('canvas'),r=raw.getContext('2d',{willReadFrequently:true}),tiny=document.createElement('canvas')
tiny.width=32;tiny.height=24
let boxes=[],bank=[],guess=[],start=null,timer,stream,epoch=0
function stale(){$('out').textContent='请核对当前局面后重新分析';$('promptbox').hidden=true}
document.oninput=stale
function clearState(){for(let k of ['hand','info','hp','maxhp'])$(k).value='';stale()}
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
async function load(f){if(!f)return;stop();let id=epoch;try{let img=await createImageBitmap(f);if(id===epoch){clearState();frame(img,img.width,img.height)}img.close()}catch{$('status').textContent='无法打开，请选 PNG 或 JPG'}}
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''}
document.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();load(e.clipboardData.files[0])}}
$('share').onclick=async()=>{stop();let id=epoch;try{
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
$('sample').onclick=()=>{stop();boxes=[];guess=[];c.hidden=true;$('status').textContent='模拟局面 · 无截图';['农民','自己出牌',2,4,'杀 闪 桃 无中生有 决斗','队友剩 1 点体力，地主 3 点体力，手牌 4 张'].forEach((x,i)=>$(['role','phase','hp','maxhp','hand','info'][i]).value=x);$('go').click()}

function readState() {
  const fields = ['role','phase','hp','maxhp','hand']
  return Object.fromEntries(fields.map(key => [key, $(key).value.trim()]))
}
$('go').onclick=()=>{$('out').textContent='本次核对结果 · '+$('phase').value+'\n'+advise(readState())}
$('copy').onclick=async()=>{let q=$('promptbox');q.value='请按三国杀移动版斗地主分析截图。先核对牌名和技能，区分可见事实与推测，不猜暗牌。先给当前一步及目标，再给理由、备选、风险和需要重新判断的条件。信息不足时指出缺项。\n'+['role','phase','hp','maxhp','hand','info'].map((k,i)=>['身份','阶段','体力','上限','手牌','补充'][i]+'：'+$(k).value).join('\n');q.hidden=false;q.select();try{await navigator.clipboard.writeText(q.value);$('out').textContent='已复制文字，请另附截图。'}catch{$('out').textContent='请手动复制下方文字并附截图。'}}
