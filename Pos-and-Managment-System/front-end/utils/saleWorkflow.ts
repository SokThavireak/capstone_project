import Decimal from 'decimal.js'

type Amount = Decimal.Value
type DiscountType = 'percent' | 'fixed'
type PricedItem = { price: Amount; quantity: Amount; discount?: Amount; discountType?: DiscountType }
type CartStockProduct = { id: number; stock: Amount; is_service?: number | boolean }
type CartStockLine = { id: number; cartItemId: string; quantity: Amount }
type ReturnItem = {
  id: number
  saleLineId?: number
  quantity: Amount
  returned_quantity?: Amount
  refunded_amount?: Amount
  net_line_total?: Amount
  refundable_line_total?: Amount
  returnQty: Amount
}

export const roundUSD = (value: Decimal.Value) => {
  const dec = new Decimal(value)
  if (dec.isNegative()) return dec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
  return dec.toDecimalPlaces(2, Decimal.ROUND_UP)
}
const toKHR = (value: Decimal, rate: Amount) =>
  value.times(rate).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100).toNumber()

const discountAmount = (gross: Decimal, value: Amount, type: DiscountType) =>
  Decimal.min(gross, roundUSD(type === 'fixed' ? Decimal.min(gross, value) : gross.times(value).div(100)))

export function parseCartQuantity(value: number | string) {
  try {
    const quantity = new Decimal(typeof value === 'string' ? value.trim() : value)
    return quantity.isFinite() && quantity.gt(0) && quantity.decimalPlaces() <= 4 ? quantity : null
  } catch {
    return null
  }
}

export function remainingCartStock(product: CartStockProduct, cart: CartStockLine[], excludedLineId?: string) {
  if (product.is_service) return null
  const used = cart.reduce((total, line) => {
    return line.id === product.id && line.cartItemId !== excludedLineId ? total.plus(line.quantity) : total
  }, new Decimal(0))
  return Decimal.max(0, new Decimal(product.stock).minus(used))
}

export function checkoutMayHaveSaved(statusCode: number | undefined, wasRetry: boolean, sessionChanged = false) {
  if (sessionChanged) return true
  // The sale service resolves the retry key before validating the order and returning 400 or 409.
  if (statusCode === 400 || statusCode === 409) return false
  if (wasRetry) return true
  return statusCode === undefined || statusCode === 408 || statusCode === 429 || statusCode >= 500
}

export function checkoutLineAmounts(item: PricedItem) {
  const gross = new Decimal(item.price).times(item.quantity)
  const discount = discountAmount(gross, item.discount || 0, item.discountType || 'percent')
  return { gross, discount, net: gross.minus(discount) }
}

export function checkoutTotals(items: PricedItem[], discount: Amount, type: DiscountType, rate: Amount) {
  let subtotal = new Decimal(0)
  let itemDiscounts = new Decimal(0)
  for (const item of items) {
    const { gross, discount } = checkoutLineAmounts(item)
    subtotal = subtotal.plus(gross)
    itemDiscounts = itemDiscounts.plus(discount)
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

export function refundPreview(items: ReturnItem[], rate: Amount, invoice?: { paid: Amount; refunded: Amount }) {
  const total = items.reduce((sum, item) => {
    const originalQuantity = new Decimal(item.quantity)
    const returnedQuantity = new Decimal(item.returned_quantity ?? 0)
    const remaining = Decimal.max(0, originalQuantity.minus(returnedQuantity))
    const quantity = Decimal.min(remaining, Decimal.max(0, item.returnQty || 0))
    if (quantity.isZero()) return sum
    const net = roundUSD(new Decimal(item.refundable_line_total ?? item.net_line_total ?? 0))
    const refunded = new Decimal(item.refunded_amount ?? 0)
    const target = roundUSD(net.times(returnedQuantity.plus(quantity)).div(originalQuantity))
    const refund = Decimal.max(0, Decimal.min(target.minus(refunded), net.minus(refunded)))
    return sum.plus(refund)
  }, new Decimal(0))
  const refund = invoice ? Decimal.min(total, Decimal.max(0, new Decimal(invoice.paid).minus(invoice.refunded))) : total
  return { usd: refund.toNumber(), khr: toKHR(refund, rate) }
}

export function canSubmitCashTender(params: {
  cartTotal: number
  cartTotalKHR: number
  exchangeRate: number
  cashReceivedUSD: number | string | null | undefined
  cashReceivedKHR: number | string | null | undefined
}) {
  const parse = (value: number | string | null | undefined) => {
    if (value === null || value === undefined || value === '') return 0
    const parsed = typeof value === 'number' ? value : Number(value)
    return Number.isFinite(parsed) ? parsed : Number.NaN
  }
  const usdVal = parse(params.cashReceivedUSD)
  const khrVal = parse(params.cashReceivedKHR)
  if (!Number.isFinite(usdVal) || !Number.isFinite(khrVal) || usdVal < 0 || khrVal < 0) return false
  if (khrVal > 0 && (!Number.isInteger(khrVal) || khrVal % 100 !== 0)) return false
  if (params.cartTotal > 0 && usdVal === 0 && khrVal === 0) return false
  if (khrVal === 0) return new Decimal(usdVal).gte(params.cartTotal)
  if (params.cartTotal > 0 && params.cartTotalKHR === 0) return false
  return new Decimal(usdVal).times(params.exchangeRate).plus(khrVal).gte(params.cartTotalKHR)
}

export function receiptSettlementSummary(invoice: {
  total?: number
  grand_total?: number
  amount_paid?: number
  paidAmount?: number
  cash_tendered_usd?: number
  cash_tendered_khr?: number
  change_usd?: number
  change_khr?: number
  transferred_payment_usd?: number
  additional_payment_usd?: number
  replaces_sale_id?: number | null
  payment_status?: string
}) {
  const totalUSD = new Decimal(invoice?.total ?? invoice?.grand_total ?? 0).toDecimalPlaces(2).toNumber()
  const transferredUSD = new Decimal(invoice?.transferred_payment_usd ?? 0).toDecimalPlaces(2).toNumber()
  const isExchange = Boolean(invoice?.replaces_sale_id) || transferredUSD > 0
  const additionalUSD = isExchange
    ? new Decimal(invoice?.additional_payment_usd ?? Decimal.max(0, new Decimal(totalUSD).minus(transferredUSD))).toDecimalPlaces(2).toNumber()
    : new Decimal(invoice?.additional_payment_usd ?? invoice?.amount_paid ?? totalUSD).toDecimalPlaces(2).toNumber()

  let totalSettledUSD = 0
  if (isExchange) {
    const computedSettled = new Decimal(transferredUSD).plus(additionalUSD)
    totalSettledUSD = Decimal.min(totalUSD, invoice?.amount_paid !== undefined ? new Decimal(invoice.amount_paid) : computedSettled)
      .toDecimalPlaces(2)
      .toNumber()
  } else if (invoice?.amount_paid !== undefined) {
    totalSettledUSD = new Decimal(invoice.amount_paid).toDecimalPlaces(2).toNumber()
  } else if (invoice?.paidAmount !== undefined) {
    totalSettledUSD = new Decimal(invoice.paidAmount).toDecimalPlaces(2).toNumber()
  } else if (String(invoice?.payment_status).toLowerCase() === 'paid') {
    totalSettledUSD = totalUSD
  }

  const cashTenderedUSD = new Decimal(invoice?.cash_tendered_usd ?? 0).toDecimalPlaces(2).toNumber()
  const paidDisplayUSD = !isExchange && cashTenderedUSD > totalSettledUSD ? cashTenderedUSD : totalSettledUSD
  const changeUSD = invoice?.change_usd !== undefined
    ? new Decimal(invoice.change_usd).toDecimalPlaces(2).toNumber()
    : Math.max(0, new Decimal(paidDisplayUSD).minus(totalUSD).toDecimalPlaces(2).toNumber())
  const balanceDueUSD = Decimal.max(0, new Decimal(totalUSD).minus(totalSettledUSD)).toDecimalPlaces(2).toNumber()
  const paymentStatus = balanceDueUSD === 0 ? 'PAID' : String(invoice?.payment_status || 'UNPAID').toUpperCase()

  return {
    isExchange,
    totalUSD,
    transferredUSD,
    additionalUSD,
    totalSettledUSD,
    paidDisplayUSD,
    changeUSD,
    balanceDueUSD,
    paymentStatus,
  }
}
