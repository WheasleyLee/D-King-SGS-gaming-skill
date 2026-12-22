import {lookup} from './heroes.js'

const attacks=new Set(['杀','雷杀','火杀'])
const suits={红桃:'♥',方块:'♦',梅花:'♣',黑桃:'♠'}
const seat={自己:'self',下家:'next',上家:'last'}
function parseHand(text){
  if(text==='无')return []
  return text.split(/[、，,\s]+/).filter(Boolean).map(raw=>{
    const prefix=raw.match(/^(红桃|方块|梅花|黑桃|[♥♦♣♠])\uFE0F?/)
    const suit=suits[prefix?.[1]]||prefix?.[1]||''
    const name=raw.slice(prefix?.[0].length||0)
    return {raw,name,suit,red:['♥','♦'].includes(suit),black:['♠','♣'].includes(suit)}
  })
}

function rescue(s,cards,me,table){
  const own=s.phase==='自己濒死'
  if(!own&&s.role==='地主')return '地主没有队友，请核对身份。'
  const need=own?'需要回复 '+(1-Number(s.hp))+' 点才能脱离濒死。':''
  const checks=[]
  if(Object.values(table).includes('界朱治'))checks.push('核对安国标记和移标结算，再看是否仍濒死。')
  if(s.heal==='禁止')return checks.join('')+'当前禁止回复，不要消耗桃或酒尝试回血。'
  if(Object.values(table).includes('星马岱')&&s.heal!=='允许')
    checks.unshift('先查隐锋是否禁止本回合回复。')
  if(!own&&Object.values(table).includes('贾诩')){
    if(!seat[s.turn])checks.push('请确认回合归属，贾诩的完杀可能限制救援。')
    else if(table[seat[s.turn]]==='贾诩')
      return checks.join('')+'若完杀生效，你不能对队友用桃，包括视为使用桃。请检查其他救援方式。'
  }
  if(checks.length)return checks.join('')+'确认后按最新体力重新判断。'
  const has=name=>cards.some(c=>c.name===name)
  if(own&&has('酒'))return need+'可先用酒自救，保留桃。'
  if(has('桃'))return need+(own?'先用桃自救。':'若能救回队友，优先出桃。')
  if(['华佗','界华佗'].includes(me)&&s.turn!=='自己'){
    const red=cards.find(c=>c.red)
    return need+(s.turn?'':'先确认是回合外。')+(red?'若急救可用，可将'+red.raw+'当桃。':'急救需红色牌，核对手牌花色和装备。')
  }
  if(me==='神赵云')return need+'若龙魂可用，核对红桃牌能否转桃，双红桃可增加回复量。'
  if(me==='丁姝'&&cards.length)return need+'检查照抚本回合是否可用，比较弃光手牌转桃的代价。'
  return need+(own?'检查救援技能或等待他人救援。':'酒无法救队友，检查救援技能。')
}

function respond(s,cards,me,table){
  const dodge=s.phase==='响应杀'
  const want=dodge?'闪':'杀'
  const rival=table[seat[s.rival]]
  const double=name=>['吕布','界吕布'].includes(name)
  if(!seat[s.rival]&&[table.next,table.last].includes('谋吕布')&&!s.demand)
    return '请先确认对手是否为谋吕布，按弹窗填写剩余需求。'
  if(!seat[s.rival]&&[table.next,table.last].some(double)&&!s.demand)
    return '请先确认对手。吕布或界吕布的无双生效时需两张'+want+'，也可按弹窗填写剩余需求。'
  if(rival==='谋吕布'&&!s.demand)return '谋吕布的无双与原版不同，请按当前弹窗填写还需几张'+want+'。'
  const count=Number(s.demand)||(double(rival)?2:1)
  const direct=cards.filter(c=>dodge?c.name==='闪':attacks.has(c.name))
  const options=[]
  if(['赵云','界赵云','SP赵云'].includes(me))
    options.push(['龙胆',c=>dodge?attacks.has(c.name):c.name==='闪'])
  if(me==='神赵云')options.push(['龙魂',c=>c.suit===(dodge?'♣':'♦')])
  if(dodge&&['甄姬','界甄姬'].includes(me))options.push(['倾国',c=>c.black])
  if(!dodge&&['关羽','界关羽','SP关羽'].includes(me))options.push(['武圣',c=>c.red])
  const extra=[]
  for(const [skill,eligible] of options){
    for(const c of cards)if(!direct.includes(c)&&eligible(c))extra.push(skill+'将'+c.raw+'转'+want)
  }
  const prefix=s.demand?'按弹窗还需'+count+'张'+want+'。':double(rival)?'若无双生效，本轮需要两张'+want+'。':''
  if(direct.length>=count)return prefix+(dodge?'优先出闪避免伤害。':'可先出杀继续决斗，注意后续响应。')
  const gap=count-direct.length
  if(dodge&&me==='丁姝'&&count===2&&direct.length===1&&cards.length>1)
    return prefix+'若照抚未用，先以手中的闪响应，再确认能否弃光余牌用照抚补第二张闪。'
  if(extra.length>=gap)return prefix+'已有'+direct.length+'张'+want+'，若技能可用，可用'+extra.slice(0,gap).join('、')+'补足。'
  if(dodge&&me==='丁姝'&&cards.length&&count===1)
    return prefix+'若本回合照抚未用且允许使用闪，可考虑弃光手牌转闪。先比较弃牌代价。'
  const hint=options.length?'核对'+options[0][0]+'的条件和手牌花色。':''
  return prefix+'明牌可直接响应'+direct.length+'张，可选转化'+extra.length+'张，尚缺'+(gap-extra.length)+'张'+want+'。'+hint+'检查其他技能或装备。'
}

export function advise(s){
  const {role,phase,hp,maxhp,quota,reach}=s
  const hand=String(s.hand??'').trim()
  if(!['地主','农民'].includes(role)||!['自己出牌','响应杀','响应决斗','自己濒死','队友濒死'].includes(phase))return '请核对身份和阶段。'
  const cards=parseHand(hand)
  if(hp==null||hp===''||!Number.isInteger(+hp)||!Number.isInteger(+maxhp)||+maxhp<1||+hp>+maxhp||
    /[?？]/.test(hand)||(!cards.length&&hand!=='无')||cards.some(c=>!c.name||c.name==='无'))
    return '请补齐体力和手牌，核对所有问号。无手牌可填“无”。'
  if((+hp<=0)!==(phase==='自己濒死'))return '请核对体力和濒死阶段。'
  const table=Object.fromEntries(['self','next','last'].map(k=>[k,lookup(s[k])?.[0]]))
  const me=table.self
  if(phase.endsWith('濒死'))return rescue(s,cards,me,table)
  if(phase.startsWith('响应'))return respond(s,cards,me,table)
  const has=name=>cards.some(c=>c.name===name)
  const target=role==='农民'?'地主':'手牌较少、体力较低且可攻击的农民'
  if(has('桃')&&+hp<+maxhp&&+hp<=1&&s.heal!=='禁止'){
    if(Object.values(table).includes('星马岱')&&!s.heal)return '先核对隐锋是否禁止回复，再决定是否吃桃。'
    return '优先吃桃脱离一血，降低下回合风险。'
  }
  if(has('无中生有'))return '先用无中生有补充手牌，摸牌后重新判断。'
  if(has('过河拆桥')||has('顺手牵羊'))return '若目标合法，先用'+(has('顺手牵羊')?'顺手牵羊':'过河拆桥')+'削弱'+target+'的防御。'
  const kills=cards.filter(c=>attacks.has(c.name))
  if(!kills.length)return '暂无明确进攻建议。保留防御牌，检查技能和弃牌上限。'
  if(reach==='否')return '暂缓出杀。当前没有合法目标。'
  if(quota!=null&&quota!==''&&+quota<=0){
    if(['张飞','界张飞'].includes(me))return '若咆哮生效，杀无次数限制。请核对合法目标和其他禁用效果。'
    if(me==='魔曹植'&&kills.some(c=>!c.suit||c.suit==='♣'))return '核对梅花杀与维清翻面效果。生效时梅花牌可突破次数和距离，仍需合法目标。'
    return '暂缓出杀。剩余出杀次数不足。'
  }
  return '若有剩余出杀次数且在范围内，考虑杀'+target+'。'+(has('闪')?'保留闪防守。':'缺少闪，注意回合外防御。')
}
