import {special} from './heroes.js'
export function advise(state) {
  const {role,phase:p,hp:h,maxhp:m,hand,quota,reach}=state
  if(!["地主","农民"].includes(role)||!["自己出牌","响应杀","响应决斗","自己濒死","队友濒死"].includes(p))return "请核对身份和阶段。"
  const a=hand.split(/[、，,\s]+/),has=n=>a.includes(n),kill=a.some(x=>['杀','雷杀','火杀'].includes(x)),farmer=role==='农民'
  if(!h||!m||!hand||hand.includes('?')||hand.includes('？')||+h>+m||+m<1||![+h,+m].every(Number.isInteger))return '请补齐体力和手牌，核对所有问号。无手牌可填“无”。'
  if((+h<=0)!=(p==='自己濒死'))return '请核对体力和濒死阶段。'
  const exception=special(state)
  if(exception)return exception
  if(p==='自己濒死')return '需要回复 '+(1-h)+' 点才能脱离濒死。'+(has('酒')?'可先用酒自救，保留桃的救援能力。':has('桃')?'先用桃自救。':'检查救援技能或等待他人救援。')
  if(p==='队友濒死')return !farmer?'地主没有队友，请核对身份。':has('桃')?'若能救回队友，优先出桃保留队友行动机会。':'酒无法救队友，检查救援技能。'
  if(p==='响应杀')return has('闪')?'优先出闪避免伤害，确认是否需要多张闪。':'没看到闪，检查防具和转化技能。'
  if(p==='响应决斗')return kill?'可先出杀继续决斗，注意对手可能继续出杀。':'没有普通杀牌响应，检查转化技能。'
let target=farmer?'地主':'手牌较少、体力较低且可攻击的农民'
  if(has('无中生有'))return '先用无中生有补充手牌，摸牌后重新判断，暂缓决斗。'
  if(has('桃')&&+h<+m&&+h<=1)return '优先吃桃脱离一血，降低下回合被击倒的风险。'
  if(has('过河拆桥')||has('顺手牵羊'))return '若目标合法，先用'+(has('顺手牵羊')?'顺手牵羊':'过河拆桥')+'削弱'+target+'的防御，再判断能否进攻。'
  if(kill&&(reach==="否"||(quota!=null&&quota!==""&&Number(quota)<=0)))return "暂缓出杀。请核对剩余次数和合法目标，考虑保留手牌。"
  if(kill)return '若有剩余出杀次数且在范围内，考虑杀'+target+'。'+(has('闪')?'保留闪防守。':'缺少闪，注意回合外防御。')
return '暂无明确进攻建议。保留关键防御牌，检查技能和弃牌上限。'
}
