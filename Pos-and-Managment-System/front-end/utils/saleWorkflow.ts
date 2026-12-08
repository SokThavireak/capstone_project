import Decimal from 'decimal.js'

type Amount = Decimal.Value
type DiscountType = 'percent' | 'fixed'
type PricedItem = { price: Amount; quantity: Amount; discount?: Amount; discountType?: DiscountType }
type ReturnItem = {
  id: number
  saleLineId?: number
  quantity: Amount
  returned_quantity?: Amount
  refunded_amount?: Amount
  net_line_total?: Amount
  returnQty: Amount
}

const roundUSD = (value: Decimal) => value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
const toKHR = (value: Decimal, rate: Amount) => value.times(rate).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber()

const discountAmount = (gross: Decimal, value: Amount, type: DiscountType) =>
  roundUSD(type === 'fixed' ? Decimal.min(gross, value) : gross.times(value).div(100))

export function checkoutTotals(items: PricedItem[], discount: Amount, type: DiscountType, rate: Amount) {
  let subtotal = new Decimal(0)
  let itemDiscounts = new Decimal(0)
  for (const item of items) {
    const gross = new Decimal(item.price).times(item.quantity)
    subtotal = subtotal.plus(gross)
    itemDiscounts = itemDiscounts.plus(discountAmount(gross, item.discount || 0, item.discountType || 'percent'))
  }
  const afterItemDiscounts = subtotal.minus(itemDiscounts)
  const orderDiscount = discountAmount(afterItemDiscounts, discount || 0, type)
  const total = roundUSD(Decimal.max(0, afterItemDiscounts.minus(orderDiscount)))
  return {
    subtotal: subtotal.toNumber(),
    itemDiscounts: itemDiscounts.toNumber(),
    orderDiscount: orderDiscount.toNumber(),
    total: total.toNumber(),
    totalKHR: toKHR(total, rate)
  }
}

export function remainingQuantity(item: Omit<ReturnItem, 'returnQty'>) {
  return Decimal.max(0, new Decimal(item.quantity).minus(item.returned_quantity ?? 0)).toNumber()
}

export function returnLines(items: ReturnItem[]) {
  return items.filter(item => Number(item.returnQty) > 0).map(item => ({
    sale_line_id: item.saleLineId ?? item.id,
    quantity: Number(item.returnQty)
  }))
}

export function refundPreview(items: ReturnItem[], rate: Amount) {
  const total = items.reduce((sum, item) => {
    const quantity = Decimal.min(remainingQuantity(item), Decimal.max(0, item.returnQty || 0))
    if (quantity.isZero()) return sum
    const net = new Decimal(item.net_line_total ?? 0)
    const refund = quantity.eq(remainingQuantity(item))
      ? net.minus(item.refunded_amount ?? 0)
      : roundUSD(net.times(quantity).div(item.quantity))
    return sum.plus(refund)
  }, new Decimal(0))
  return { usd: total.toNumber(), khr: toKHR(total, rate) }
}
