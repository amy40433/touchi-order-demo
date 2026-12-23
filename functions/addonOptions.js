// 前台統一取得加購選項：數量計價與自訂選項共用此方法。
export function getAddonOptions(group) {
  if (group.type === 'select-quantity') {
    const max = Math.min(100, Math.max(1, Math.floor(Number(group.maxQuantity) || 1)))
    const hasPrice = group.unitPrice !== '' && group.unitPrice != null
    return Array.from({ length: max + 1 }, (_, quantity) => ({
      id: String(quantity),
      name: quantity === 0 ? '不需要' : `${quantity} 組`,
      price: quantity === 0 || !hasPrice ? '' : String(quantity * Number(group.unitPrice || 0)),
      visible: true
    }))
  }
  return (group.options || []).filter(option => option.visible !== false).map((option,i)=>({
    ...option,id:option.id||String(i),name:option.name??option.label??'選項'
  }))
}
