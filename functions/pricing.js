const reactive = value => value
// 後台串接前的示意規則。正式上線後改由 Firebase 讀取、後端重新驗證。
// min6/max6 代表六吋盒數；min4/max4 代表四吋盒數。
// null 表示該尺寸不限制；可設定多種六吋／四吋組合，符合第一條的規則生效。
// 目前只開放六吋；以下 1 盒與 9 盒沒有明確報價，所以標示「待人工確認」，不會猜金額。
export const shippingRules = reactive([
  { id: 'two', min6: 2, max6: 2, min4: 0, max4: 0, fee: 180, label: '六吋 2 盒' },
  { id: 'three-four', min6: 3, max6: 4, min4: 0, max4: 0, fee: 240, label: '六吋 3–4 盒' },
  { id: 'five-eight', min6: 5, max6: 8, min4: 0, max4: 0, fee: 310, label: '六吋 5–8 盒' },
  { id: 'free-ten', min6: 10, max6: null, min4: 0, max4: 0, fee: 0, label: '六吋滿 10 盒免運' },
  // 未來自行加入組合範例（請依實際運費確認後啟用）：
  // { id: 'mix-two', min6: 0, max6: 2, min4: 2, max4: 2, fee: 180, label: '六吋 0–2 盒＋四吋 2 盒' },
])

// 每筆優惠碼可為金額折抵、滿額折扣、滿盒數贈品，並可設定使用條件。
// 這兩個僅為測試用示範優惠碼；正式上線前須刪除並由後台管理。
export const promoRules = reactive([
  { code: 'DEMO50', type: 'discount', minSubtotal: 1000, amount: 50, enabled: true, label: '示範：商品滿 NT$1,000 折 NT$50' },
  { code: 'DEMOGIFT', type: 'gift', min6: 2, min4: 0, gift: '示範贈品 1 份（口味請填備註）', enabled: true, label: '示範：購買六吋 2 盒贈送贈品' },
])

export function cakeBoxCounts(products, quantities) {
  return products.reduce((result, product) => {
    const count = Math.max(0, Number(quantities[product.id]) || 0)
    if(product.sizeId)result.bySize[product.sizeId]=(result.bySize[product.sizeId]||0)+count
    if (product.sizeId === 'size-4' || (!product.sizeId && Number(product.size) === 4)) result.four += count
    if (product.sizeId === 'size-6' || (!product.sizeId && Number(product.size) === 6)) result.six += count
    return result
  }, { six: 0, four: 0, bySize: {} })
}

function sizeQuantity(counts, sizeId) {
  if (sizeId==='size-6') return Number(counts.bySize?.[sizeId]??counts.six??0)
  if (sizeId==='size-4') return Number(counts.bySize?.[sizeId]??counts.four??0)
  return Number(counts.bySize?.[sizeId]||0)
}
export function calculateShipping(shippingMethod, counts, rules = shippingRules) {
  if (shippingMethod !== 'delivery') return { fee: 0, pending: false, label: '面交／自取免運費' }
  if (counts.six + counts.four + Object.entries(counts.bySize||{}).filter(([id])=>!['size-6','size-4'].includes(id)).reduce((sum,[,n])=>sum+Number(n||0),0) === 0) return { fee: null, pending: true, label: '尚未選擇商品' }
  const match = rules.find(rule => {
    if(rule.visible===false)return false
    const ranges=rule.sizeRanges?.length?rule.sizeRanges:[{sizeId:'size-6',min:rule.min6??0,max:rule.max6},{sizeId:'size-4',min:rule.min4??0,max:rule.max4}]
    const declared=new Set(ranges.map(x=>x.sizeId))
    const unknown=(Object.entries(counts.bySize||{}).some(([id,n])=>!declared.has(id)&&Number(n)>0))
    return !unknown && ranges.every(range=>{
      const n=sizeQuantity(counts,range.sizeId)
      return n>=Number(range.min||0) && (range.max==null||range.max===''||n<=Number(range.max))
    })
  })
  return match ? { fee: match.fee, pending: false, label: match.label } :
    { fee: null, pending: true, label: '此組合運費須由 LINE 人工確認' }
}

// 優惠併用需雙方允許；是否取代其他活動由優惠碼的獨立勾選控制。
export function promoCategory(rule){
  if(['special','combo'].includes(rule.conditionType))return 'price'
  if(rule.conditionType==='quantity'||(rule.type==='gift'&&!rule.conditionType))return (rule.benefitType==='gift'||rule.type==='gift')?'quantityGift':'quantityDiscount'
  return (rule.benefitType==='gift'||rule.type==='gift')?'amountGift':'amountDiscount'
}
// 指定併用以活動 ID 判斷；舊版分類資料仍可兼容。
function allowsRule(source,target){
  const mode=source.stackMode||'none'
  if(mode==='all')return true
  if(mode==='fixed')return target.benefitType==='fixed'
  if(mode!=='custom')return false
  // 另一檔已改成不可併用時，舊資料中的指定 ID 不得繼續生效。
  if(target.stackMode==='none')return false
  if(Array.isArray(source.stackRuleIds))return source.stackRuleIds.includes(target.id)
  return (source.stackCategories||[]).includes(promoCategory(target))
}
function canStack(a,b){
  return allowsRule(a.rule,b.rule)&&allowsRule(b.rule,a.rule)
}
function orderEntries(entries,order){
  const priority=new Map((order||[]).map((id,i)=>[id,i]))
  const fallback=e=>e.benefitType==='fixed'?0:e.benefitType==='percent'?1:2
  return [...entries].sort((a,b)=>(priority.get(a.id)??(100000+fallback(a)))-(priority.get(b.id)??(100000+fallback(b))))
}
function discountFor(entries,subtotal,order=[],discountableSubtotal=subtotal){
  let remain=Math.max(0,Math.min(subtotal,discountableSubtotal))
  for(const e of orderEntries(entries,order)){
    if(e.benefitType==='fixed')remain=Math.max(0,remain-e.amount)
    if(e.benefitType==='percent')remain*=e.rate/100
  }
  return Math.min(subtotal,Math.max(0,Math.round(Math.min(subtotal,discountableSubtotal)-remain)))
}
function selectActivities(entries,manualId,subtotal,order=[],discountableSubtotal=subtotal){
  if(!entries.length)return []
  const manual=entries.find(e=>e.id===manualId)
  if(manual?.rule.replaceOtherPromos===true)return [manual]
  // 優惠碼已符合時，優先保留優惠碼，僅排除無法互相併用的活動。
  // 不因購物車同時符合一個贈品活動而拒絕整個優惠碼。
  const pool=entries.filter(e=>e!==manual && (!manual||canStack(e,manual)))
  // 舊有優惠碼不能在與所有既有優惠均衝突時偷偷覆蓋原優惠。
  if(manual && !pool.length && entries.some(e=>e!==manual))
    return selectActivities(entries.filter(e=>e!==manual),null,subtotal,order,discountableSubtotal)
  const score=chosen=>discountFor(chosen,subtotal,order,discountableSubtotal)*100+chosen.filter(e=>e.benefitType==='gift').length
  let best=manual?[manual]:[],bestScore=score(best)
  const visit=(index,chosen)=>{
    if(index===pool.length){
      const current=score(chosen)
      if(current>bestScore||(current===bestScore&&chosen.length>best.length)){best=[...chosen];bestScore=current}
      return
    }
    visit(index+1,chosen)
    if(chosen.every(other=>canStack(pool[index],other))){chosen.push(pool[index]);visit(index+1,chosen);chosen.pop()}
  }
  if(pool.length<=15)visit(0,manual?[manual]:[])
  else for(const entry of orderEntries(pool,order))if(best.every(x=>canStack(entry,x)))best.push(entry)
  return orderEntries(best,order)
}
// 特價商品先重新定價；同一件商品不重複參與單品特價與 A+B 組合價。
// 計價以 SKU 為單位；組合價差記為商品價格折扣，不修改商品管理的原價。
export function calculatePricePromotions(products,quantities,rules=[],now=new Date(Date.now()+8*3600000).toISOString().slice(0,16),preferCombo=false){
  const active=rules.filter(r=>r.enabled!==false&&r.autoApply===true&&(!r.startAt||r.startAt<=now)&&(!r.endAt||r.endAt>=now))
  const lines=products.map(p=>({id:p.id,flavorId:p.flavorId||p.id,sizeId:p.sizeId,price:Number(p.price)||0,quantity:Math.max(0,Number(quantities[p.id])||0),specialQty:0,specialSubtotal:0,specialSegments:[],regularQty:Math.max(0,Number(quantities[p.id])||0)}))
  let priceDiscount=0
  const applied=[]
  const available=id=>lines.find(x=>x.id===id)
  const take=(line,qty,perUnitDiscount,rule)=>{
    if(!line||qty<=0||perUnitDiscount<=0)return
    line.regularQty-=qty;line.specialQty+=qty
    line.specialSubtotal+=qty*(line.price-perUnitDiscount)
    line.specialSegments.push({ruleId:rule.id,quantity:qty,subtotal:qty*(line.price-perUnitDiscount)})
    priceDiscount+=qty*perUnitDiscount
  }
  // 一檔特價可指定多個口味及尺寸，活動期間以商品管理的原價為基礎。
  const applySpecial=()=>{for(const rule of active.filter(r=>r.conditionType==='special')){
    let used=0
    for(const t of rule.specialItems||[]){
      const line=available(t.skuId)
      if(!line||!line.regularQty)continue
      const price=Number(t.salePrice)
      if(!Number.isFinite(price)||price<0||price>=line.price)continue
      used+=line.regularQty
      take(line,line.regularQty,line.price-price,rule)
    }
    if(used)applied.push(rule)
  }
  }
  const applyCombo=()=>{for(const rule of active.filter(r=>r.conditionType==='combo')){
    const as=(rule.comboA||[]).map(available).filter(Boolean)
    const bs=(rule.comboB||[]).map(available).filter(Boolean)
    if(!as.length||!bs.length||!Number.isFinite(Number(rule.comboPrice)))continue
    const groups=rule.comboRepeat===false?1:Infinity
    let matched=0
    while(matched<groups){
      // 任選組合依實際購物車尋找節省金額最多的可配對商品。
      const pair=as.flatMap(a=>bs.filter(b=>b.id!==a.id&&a.regularQty>0&&b.regularQty>0).map(b=>({a,b})))
        .sort((x,y)=>(y.a.price+y.b.price)-(x.a.price+x.b.price))[0]
      if(!pair)break
      const {a,b}=pair
      const reduction=Math.round(a.price+b.price-Number(rule.comboPrice))
      if(reduction<=0)break
      // 組合價差依原價比例分攤至兩件商品，保持商品價不為負數。
      const shareA=Math.round(reduction*a.price/(a.price+b.price))
      take(a,1,shareA,rule);take(b,1,reduction-shareA,rule)
      matched++
    }
    if(matched)applied.push(rule)
  }
  }
  if(preferCombo){applyCombo();applySpecial()}else{applySpecial();applyCombo()}
  const subtotal=lines.reduce((sum,l)=>sum+(l.regularQty*l.price+l.specialSubtotal),0)
  const normalSubtotal=lines.reduce((sum,l)=>sum+l.regularQty*l.price,0)
  const original=lines.reduce((sum,l)=>sum+l.price*l.quantity,0)
  const eligibilityFor=(target)=>{
    const counts={six:0,four:0,bySize:{}}
    let eligibleSubtotal=0
    for(const line of lines){
      let quantity=line.regularQty
      let value=line.regularQty*line.price
      for(const segment of line.specialSegments){
        const priceRule=active.find(r=>r.id===segment.ruleId)
        // 併用控制的是「同一件已特價商品」，不是全張訂單。
        if(priceRule && allowsRule(priceRule,target) && allowsRule(target,priceRule)){
          quantity+=segment.quantity
          value+=segment.subtotal
        }
      }
      eligibleSubtotal+=value
      counts.bySize[line.sizeId]=(counts.bySize[line.sizeId]||0)+quantity
      if(line.sizeId==='size-6')counts.six+=quantity
      if(line.sizeId==='size-4')counts.four+=quantity
    }
    return {subtotal:eligibleSubtotal,counts}
  }
  const regularCounts={six:0,four:0,bySize:{}}
  for(const line of lines){
    regularCounts.bySize[line.sizeId]=(regularCounts.bySize[line.sizeId]||0)+line.regularQty
    if(line.sizeId==='size-6')regularCounts.six+=line.regularQty
    if(line.sizeId==='size-4')regularCounts.four+=line.regularQty
  }
  const result={lines,subtotal,original,priceDiscount:original-subtotal,normalSubtotal,
    normalCounts:regularCounts,quantityDiscountCounts:regularCounts,
    amountSubtotal:subtotal,discountableSubtotal:normalSubtotal,
    eligibilityFor,
    activities:applied.map(r=>({ruleId:r.id,title:r.title,description:r.label||'',benefitType:'price',discount:0}))}
  if(preferCombo)return result
  const alternate=calculatePricePromotions(products,quantities,rules,now,true)
  return alternate.subtotal<result.subtotal?alternate:result
}
export function calculatePromo(code, subtotal, counts, rules = promoRules, options = {}) {
  const discountOrder=options.discountOrder||[]
  const discountableSubtotal=options.discountableSubtotal??subtotal
  const hasPricePromo=options.hasPricePromo===true
  const amountSubtotal=options.amountSubtotal??subtotal
  const quantityCounts=options.quantityCounts||counts
  const quantityDiscountCounts=options.quantityDiscountCounts||quantityCounts
  const now = new Date(Date.now()+8*3600000).toISOString().slice(0,16)
  const keyword=String(code||'').trim().toUpperCase()
  const active=rules.filter(r=>r.enabled!==false&&(!r.startAt||now>=r.startAt)&&(!r.endAt||now<=r.endAt))
  // 只接受「輸入優惠碼」專屬活動；不能透過輸入公開活動的 code 重複套用。
  const manual=keyword?active.find(r=>r.autoApply!==true&&String(r.code||'').trim().toUpperCase()===keyword):null
  const candidates=active.filter(r=>(r.autoApply===true||r===manual)&&!['special','combo'].includes(r.conditionType))
  const eligible=[]
  for (const rule of candidates) {
    const eligibility=options.priceInfo?.eligibilityFor?.(rule)
    const ruleSubtotal=eligibility ? eligibility.subtotal+Number(options.addonTotal||0) : amountSubtotal
    const ruleQuantityCounts=eligibility ? eligibility.counts : quantityCounts
    const ruleQuantityDiscountCounts=eligibility ? eligibility.counts : quantityDiscountCounts
    const conditionType=rule.conditionType||(rule.type==='gift'?'quantity':'amount')
    const benefitType=rule.benefitType||(rule.type==='gift'?'gift':'fixed')
    const thresholds=Array.isArray(rule.tiers)&&rule.tiers.length?rule.tiers:[{minSubtotal:Number(rule.minSubtotal||0),amount:Number(rule.amount||0),discountRate:Number(rule.discountRate??100),sizeId:rule.conditions?.[0]?.sizeId||'size-6',min:Number(rule.conditions?.[0]?.min||rule.min6||0)}]
    const qtyCondition=rule.conditions?.length?rule.conditions:[{sizeId:'size-6',min:Number(rule.min6||0)},{sizeId:'size-4',min:Number(rule.min4||0)}].filter(c=>c.min>0)
    const selected=conditionType==='amount'
      ? (benefitType==='gift' ? (ruleSubtotal>=Number(rule.minSubtotal||0)?thresholds[0]:null) : [...thresholds].filter(t=>ruleSubtotal>=Number(t.minSubtotal||0)).sort((a,b)=>Number(b.minSubtotal||0)-Number(a.minSubtotal||0))[0])
      : ['percent','fixed'].includes(benefitType)
        ? [...thresholds].filter(t=>sizeQuantity(ruleQuantityDiscountCounts,t.sizeId||'size-6')>=Number(t.min||0)).sort((a,b)=>Number(b.min||0)-Number(a.min||0))[0]
        : qtyCondition.length&&qtyCondition.every(t=>sizeQuantity(ruleQuantityCounts,t.sizeId)>=Number(t.min||0))?thresholds[0]:null
    if(!selected)continue
    let amount=0,rate=100,quantity=0
    if(benefitType==='fixed')amount=Math.max(0,Number(selected.amount??rule.amount??0))
    else if(benefitType==='percent')rate=Math.max(0,Math.min(100,Number(selected.discountRate??rule.discountRate??100)))
    else if(benefitType==='gift'){
      const base=Math.max(1,Number(rule.giftQuantity||1))
      if(conditionType==='quantity'){
        const c=qtyCondition[0]
        const multiples=Math.floor(sizeQuantity(ruleQuantityCounts,c.sizeId)/Math.max(1,Number(c.min||1)))
        quantity=rule.repeatGift?multiples*base:base
      }else quantity=base
      if(rule.giftLimit!==''&&rule.giftLimit!=null&&Number(rule.giftLimit)>0)quantity=Math.min(quantity,Number(rule.giftLimit))
    }
    eligible.push({id:rule.id||rule.code,rule,benefitType,amount,rate,quantity,eligibleSubtotal:ruleSubtotal})
  }
  const manualId=manual?(manual.id||manual.code):null
  const selectableSubtotal=options.priceInfo
    ? Math.max(0,...eligible.filter(e=>e.benefitType!=='gift').map(e=>e.eligibleSubtotal),Number(options.priceInfo.normalSubtotal||0)+Number(options.addonTotal||0))
    : discountableSubtotal
  const selected=selectActivities(eligible,manualId,subtotal,discountOrder,selectableSubtotal)
  const gifts=selected.filter(e=>e.benefitType==='gift'&&e.quantity>0).map(e=>({
    ruleId:e.id,title:e.rule.title||e.rule.label||'優惠活動',kind:e.rule.giftKind||'other',
    sizeId:e.rule.giftSize||'',quantity:e.quantity,flavors:Array.isArray(e.rule.giftFlavors)?e.rule.giftFlavors:[],
    description:e.rule.giftName||e.rule.gift||'贈品'
  }))
  const discountBase=options.priceInfo
    ? Math.max(0,...selected.filter(e=>e.benefitType!=='gift').map(e=>e.eligibleSubtotal))
    : discountableSubtotal
  const discount=discountFor(selected,subtotal,discountOrder,discountBase)
  const activities=selected.map(e=>({
    ruleId:e.id,title:e.rule.title||e.rule.label||'優惠活動',
    description:String(e.rule.label||'').trim(),giftQuantity:e.quantity,benefitType:e.benefitType,
    discount:e.benefitType==='fixed'?e.amount:e.benefitType==='percent'?Math.round(subtotal*(1-e.rate/100)):0
  }))
  const manualApplied=!!manualId&&selected.some(e=>e.id===manualId)
  const replacementApplied=manualApplied&&manual?.replaceOtherPromos===true
  const message=!keyword?'':!manual?'查無有效優惠碼':!manualApplied?
    (eligible.some(e=>e.id===manualId)?'此優惠碼無法與目前已符合的優惠併用':'尚未符合優惠碼的使用條件'):
    `優惠碼已套用：${manual.title||manual.label||'優惠活動'}`
  return {status:manualApplied||(!keyword&&activities.length)?'valid':keyword?(manual?'ineligible':'invalid'):'empty',
    discount,gifts,activities,replacementApplied,gift:gifts.map(g=>g.description).join('、'),
    giftSize:gifts.find(g=>g.kind==='cake')?.sizeId||'',giftQuantity:gifts[0]?.quantity||0,
    message,ruleId:activities[0]?.ruleId||null}
}
