import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as workflow from '../utils/saleWorkflow.ts'
const { checkoutTotals, canSubmitCashTender, receiptSettlementSummary, roundUSD } = workflow

test('checkout rounds each discount with USD ROUND_UP and derives KHR from the rounded USD total', () => {
  const items = [{ price: 45, quantity: 1.5 }, { price: 3.33, quantity: 1, discount: 10 }]
  const totals = checkoutTotals(items, 0, 'percent', 4100)
  assert.deepEqual(totals, { subtotal: 70.83, itemDiscounts: 0.34, orderDiscount: 0, total: 70.49, totalKHR: 289000 })
})

test('USD ROUND_UP boundary values round any positive remainder beyond cents upward', () => {
  assert.equal(roundUSD('0.000').toFixed(2), '0.00')
  assert.equal(roundUSD('0.001').toFixed(2), '0.01')
  assert.equal(roundUSD('0.009').toFixed(2), '0.01')
  assert.equal(roundUSD('1.120').toFixed(2), '1.12')
  assert.equal(roundUSD('1.121').toFixed(2), '1.13')
  assert.equal(roundUSD('10.991').toFixed(2), '11.00')
})

test('a rounded discount cannot exceed a fractional-cent gross amount', () => {
  const items = [{ price: 0.06, quantity: 0.1, discount: 100 }, { price: 1, quantity: 1 }]
  assert.equal(checkoutTotals(items, 0, 'percent', 4100).itemDiscounts, 0.006)
  assert.equal(checkoutTotals(items.slice(0, 1), 100, 'percent', 4100).orderDiscount, 0)
  assert.equal(checkoutTotals([{ price: 0.06, quantity: 0.1 }], 100, 'percent', 4100).orderDiscount, 0.006)
  assert.equal(checkoutTotals([{ price: 0.04, quantity: 0.1, discount: 1, discountType: 'fixed' }], 0, 'percent', 4100).itemDiscounts, 0.004)
})

test('quantity editing treats blank or invalid input as uncommitted and preserves four-place values', () => {
  const { parseCartQuantity } = workflow
  for (const value of ['', ' ', 'abc', '0', '0.00001', '1.00005', -2, Infinity]) {
    assert.equal(parseCartQuantity(value), null)
  }
  assert.equal(parseCartQuantity('1.0005')?.toNumber(), 1.0005)
})

test('stock available to a cart line accounts for duplicate product lines exactly', () => {
  const { remainingCartStock } = workflow
  const product = { id: 1, stock: 0.3 }
  const cart = [
    { id: 1, cartItemId: 'first', quantity: 0.1 },
    { id: 1, cartItemId: 'second', quantity: 0.2 },
    { id: 2, cartItemId: 'third', quantity: 8 }
  ]
  assert.equal(remainingCartStock(product, cart)?.toNumber(), 0)
  assert.equal(remainingCartStock(product, cart, 'first')?.toNumber(), 0.1)
  assert.equal(remainingCartStock({ ...product, stock: 0, is_service: 1 }, cart), null)
})

test('an uncertain checkout survives network failures and a blocked retry until the sale service answers', () => {
  const { checkoutMayHaveSaved } = workflow
  assert.equal(checkoutMayHaveSaved(undefined, false), true)
  assert.equal(checkoutMayHaveSaved(503, false), true)
  assert.equal(checkoutMayHaveSaved(401, false), false)
  assert.equal(checkoutMayHaveSaved(401, false, true), true)
  assert.equal(checkoutMayHaveSaved(401, true), true)
  assert.equal(checkoutMayHaveSaved(409, true), false)
})

test('cash tender allows exact USD when KHR rounds up and enforces 100-riel multiples for KHR', () => {
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 67.5, cashReceivedKHR: null }), true)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 67.5, cashReceivedKHR: '' }), true)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 67.49, cashReceivedKHR: null }), false)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 0, cashReceivedKHR: 276800 }), true)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 0, cashReceivedKHR: 276750 }), false)
  assert.equal(canSubmitCashTender({ cartTotal: 0.01, cartTotalKHR: 0, exchangeRate: 4100, cashReceivedUSD: 0, cashReceivedKHR: 100 }), false)
  assert.equal(canSubmitCashTender({ cartTotal: 0.01, cartTotalKHR: 0, exchangeRate: 4100, cashReceivedUSD: 0.01, cashReceivedKHR: 0 }), true)
})

test('replacement invoice receipts show transferred value, top-up, full settlement, and $0.00 due', () => {
  // 1. $50 -> $50 equal-value exchange
  const eq50 = receiptSettlementSummary({
    total: 50, amount_paid: 50, replaces_sale_id: 10,
    transferred_payment_usd: 50, additional_payment_usd: 0, cash_tendered_usd: 0, payment_status: 'paid',
  })
  assert.equal(eq50.isExchange, true)
  assert.equal(eq50.transferredUSD, 50)
  assert.equal(eq50.additionalUSD, 0)
  assert.equal(eq50.totalSettledUSD, 50)
  assert.equal(eq50.balanceDueUSD, 0)
  assert.equal(eq50.paymentStatus, 'PAID')

  // 2. $50 -> $60 higher-value exchange
  const up60 = receiptSettlementSummary({
    total: 60, amount_paid: 60, replaces_sale_id: 11,
    transferred_payment_usd: 50, additional_payment_usd: 10, cash_tendered_usd: 10, payment_status: 'paid',
  })
  assert.equal(up60.transferredUSD, 50)
  assert.equal(up60.additionalUSD, 10)
  assert.equal(up60.totalSettledUSD, 60)
  assert.equal(up60.balanceDueUSD, 0)

  // 3. $67.50 -> $90 regression case (must NOT show $22.50 paid / $67.50 due)
  const up90 = receiptSettlementSummary({
    total: 90, amount_paid: 90, replaces_sale_id: 12,
    transferred_payment_usd: 67.5, additional_payment_usd: 22.5, cash_tendered_usd: 22.5, payment_status: 'paid',
  })
  assert.equal(up90.transferredUSD, 67.5)
  assert.equal(up90.additionalUSD, 22.5)
  assert.equal(up90.totalSettledUSD, 90)
  assert.equal(up90.balanceDueUSD, 0)
  assert.equal(up90.paymentStatus, 'PAID')

  // 4. $50 -> $60 -> $100 chained exchange
  const chain100 = receiptSettlementSummary({
    total: 100, amount_paid: 100, replaces_sale_id: 13,
    transferred_payment_usd: 60, additional_payment_usd: 40, cash_tendered_usd: 40, payment_status: 'paid',
  })
  assert.equal(chain100.transferredUSD, 60)
  assert.equal(chain100.additionalUSD, 40)
  assert.equal(chain100.totalSettledUSD, 100)
  assert.equal(chain100.balanceDueUSD, 0)
  assert.equal(chain100.paymentStatus, 'PAID')

  // 5. Ordinary non-exchange sale ($67.50 paid $70 cash)
  const ordinary = receiptSettlementSummary({
    total: 67.5, amount_paid: 67.5, cash_tendered_usd: 70, change_usd: 2.5, payment_status: 'paid',
  })
  assert.equal(ordinary.isExchange, false)
  assert.equal(ordinary.paidDisplayUSD, 70)
  assert.equal(ordinary.changeUSD, 2.5)
  assert.equal(ordinary.balanceDueUSD, 0)
})
