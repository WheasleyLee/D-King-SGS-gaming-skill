// Hypergeometric complement. Inputs refer only to the unknown pool.
export function probability(total, copies, hand) {
  if (![total,copies,hand].every(x=>Number.isSafeInteger(x)&&x>=0)
      || total<1 || total>10000 || copies>total || hand>total) return null
  if (hand>total-copies) return 1
  let none=1
  for(let i=0;i<hand;i++) none*=(total-copies-i)/(total-i)
  return 1-none
}

export function estimate(){
  const read=id=>document.getElementById(id).valueAsNumber
  const total=read('pool'),known=read('seen'),initial=read('initial')
  const p=Number.isInteger(known)&&known>=0&&Number.isInteger(initial)
    ? probability(total,initial-known,read('opponent')) : null
  document.getElementById('chance').textContent=p===null?'请核对数量，未知池须包含对方手牌。':
    '未知池剩 '+(initial-known)+' 张目标牌，对方至少持有一张的估计概率为 '+(100*p).toFixed(1)+'%'
}
