import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as workflow from '../utils/saleWorkflow.ts'
const { checkoutTotals, returnLines, refundPreview } = workflow

test('checkout rounds each discount with USD ROUND_UP and derives KHR from the rounded USD total', () => {
  const items = [{ price: 45, quantity: 1.5 }, { price: 3.33, quantity: 1, discount: 10 }]
  const totals = checkoutTotals(items, 0, 'percent', 4100)
  assert.deepEqual(totals, { subtotal: 70.83, itemDiscounts: 0.34, orderDiscount: 0, total: 70.49, totalKHR: 289000 })
})

test('USD ROUND_UP boundary values round any positive remainder beyond cents upward', () => {
  const { roundUSD } = workflow
  assert.equal(roundUSD('0.000').toFixed(2), '0.00')
  assert.equal(roundUSD('0.001').toFixed(2), '0.01')
  assert.equal(roundUSD('0.009').toFixed(2), '0.01')
  assert.equal(roundUSD('1.120').toFixed(2), '1.12')
  assert.equal(roundUSD('1.121').toFixed(2), '1.13')
  assert.equal(roundUSD('10.991').toFixed(2), '11.00')
})

test('returns use sale line IDs and the final return absorbs the rounding remainder', () => {
  const line = { id: 81, saleLineId: 81, product_id: 12, quantity: 3, returned_quantity: 2, refunded_amount: 6.66, net_line_total: 10 }
  const items = [{ ...line, returnQty: 1 }]
  assert.deepEqual(returnLines(items), [{ sale_line_id: 81, quantity: 1 }])
  assert.equal(refundPreview(items, 4100).usd, 3.34)
  assert.equal(refundPreview(items, 4100).khr, 13700)
})

test('a rounded discount cannot exceed a fractional-cent gross amount', () => {
  const items = [{ price: 0.06, quantity: 0.1, discount: 100 }, { price: 1, quantity: 1 }]
  assert.equal(checkoutTotals(items, 0, 'percent', 4100).itemDiscounts, 0.006)
  assert.equal(checkoutTotals(items.slice(0, 1), 100, 'percent', 4100).orderDiscount, 0)
  assert.equal(checkoutTotals([{ price: 0.06, quantity: 0.1 }], 100, 'percent', 4100).orderDiscount, 0.006)
  assert.equal(checkoutTotals([{ price: 0.04, quantity: 0.1, discount: 1, discountType: 'fixed' }], 0, 'percent', 4100).itemDiscounts, 0.004)
})

test('a partial refund catches up to the rounded cumulative entitlement', () => {
  const line = { id: 81, quantity: 3, returned_quantity: 1, refunded_amount: 3.33, net_line_total: 10 }
  assert.equal(refundPreview([{ ...line, returnQty: 1 }], 4100).usd, 3.34)
})

test('a legacy over-refund cannot produce a negative refund', () => {
  const line = { id: 81, quantity: 3, returned_quantity: 1, refunded_amount: 0.03, net_line_total: 0.02 }
  assert.equal(refundPreview([{ ...line, returnQty: 2 }], 4100).usd, 0)
})

test('refund preview uses the reconciled line budget and caps the total by the invoice balance', () => {
  const line = { id: 81, quantity: 1, net_line_total: 10, refundable_line_total: 9, returnQty: 1 }
  assert.equal(refundPreview([line], 4100).usd, 9)
  assert.equal(refundPreview([line], 4100, { paid: 10, refunded: 3 }).usd, 7)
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
  const { canSubmitCashTender } = workflow
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 67.5, cashReceivedKHR: null }), true)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 67.5, cashReceivedKHR: '' }), true)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 67.49, cashReceivedKHR: null }), false)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 0, cashReceivedKHR: 276800 }), true)
  assert.equal(canSubmitCashTender({ cartTotal: 67.5, cartTotalKHR: 276800, exchangeRate: 4100, cashReceivedUSD: 0, cashReceivedKHR: 276750 }), false)
  assert.equal(canSubmitCashTender({ cartTotal: 0.01, cartTotalKHR: 0, exchangeRate: 4100, cashReceivedUSD: 0, cashReceivedKHR: 100 }), false)
  assert.equal(canSubmitCashTender({ cartTotal: 0.01, cartTotalKHR: 0, exchangeRate: 4100, cashReceivedUSD: 0.01, cashReceivedKHR: 0 }), true)
})

test('refund completion message displays actual KHR payout and rounding adjustment instead of nominal USD only', () => {
  const { formatRefundCompletionMessage } = workflow
  assert.equal(
    formatRefundCompletionMessage({ total_refund: 0.16, payout_currency: 'KHR', payout_amount: 700, refund_rounding_adjustment: 44 }),
    'Refund completed: 700 KHR. (Nominal: $0.16 · Rounding adj: +44 KHR)'
  )
  assert.equal(
    formatRefundCompletionMessage({ total_refund: 10, payout_currency: 'KHR', payout_amount: 41000, refund_rounding_adjustment: 0 }),
    'Refund completed: 41,000 KHR. (Nominal: $10.00)'
  )
  assert.equal(
    formatRefundCompletionMessage({ total_refund: 22.5, payout_currency: 'USD', payout_amount: 22.5, refund_rounding_adjustment: 0 }),
    'Refund completed: $22.50 USD.'
  )
})
