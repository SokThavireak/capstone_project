import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkoutTotals, returnLines, refundPreview } from '../utils/saleWorkflow.ts'

test('checkout rounds each discount and derives KHR from the rounded USD total', () => {
  const items = [{ price: 45, quantity: 1.5 }, { price: 3.33, quantity: 1, discount: 10 }]
  const totals = checkoutTotals(items, 0, 'percent', 4100)
  assert.deepEqual(totals, { subtotal: 70.83, itemDiscounts: 0.33, orderDiscount: 0, total: 70.5, totalKHR: 289050 })
})

test('returns use sale line IDs and the final return absorbs the rounding remainder', () => {
  const line = { id: 81, saleLineId: 81, product_id: 12, quantity: 3, returned_quantity: 2, refunded_amount: 6.66, net_line_total: 10 }
  const items = [{ ...line, returnQty: 1 }]
  assert.deepEqual(returnLines(items), [{ sale_line_id: 81, quantity: 1 }])
  assert.equal(refundPreview(items, 4100).usd, 3.34)
  assert.equal(refundPreview(items, 4100).khr, 13694)
})
