import test from 'node:test'
import assert from 'node:assert/strict'
import { paymentIssue, paymentTotal, payoutNet, refundAmount, roundMoney, validNonNegativeAmount, validPaymentAmount } from '../src/payment-rules.ts'

test('money values round to cents and totals include only configured fees', () => {
  assert.equal(roundMoney(12.345), 12.35)
  assert.equal(paymentTotal(89.99, null), 89.99)
  assert.equal(paymentTotal(89.99, 2.5), 92.49)
  assert.equal(paymentTotal(-1, 2), 0)
  assert.equal(validPaymentAmount(0), false)
  assert.equal(validPaymentAmount(1.001), false)
  assert.equal(validPaymentAmount(1.01), true)
  assert.equal(validNonNegativeAmount(0), true)
  assert.equal(validNonNegativeAmount(-0.01), false)
})

test('checkout preflight rejects stale or unavailable bookings', () => {
  const ready = { amount: 90, holdActive: true, inventoryAvailable: true, requestApproved: true, experienceAvailable: true }
  assert.equal(paymentIssue(ready), '')
  assert.match(paymentIssue({ ...ready, amount: 0 }), /valid payment amount/i)
  assert.match(paymentIssue({ ...ready, holdActive: false }), /checkout expired/i)
  assert.match(paymentIssue({ ...ready, inventoryAvailable: false }), /no longer available/i)
  assert.match(paymentIssue({ ...ready, requestApproved: false }), /approval has expired/i)
  assert.match(paymentIssue({ ...ready, experienceAvailable: false }), /experience is no longer available/i)
})

test('refund policy applies full, partial and no refund at calendar-day cutoffs', () => {
  const policy = { refundDays: 3, lateRefund: 25 }
  assert.equal(refundAmount(100.01, '2027-01-10', '2027-01-07', policy), 100.01)
  assert.equal(refundAmount(100.01, '2027-01-10', '2027-01-08', policy), 25)
  assert.equal(refundAmount(100.01, '2027-01-10', '2027-01-10', { refundDays: 3, lateRefund: 0 }), 0)
  assert.equal(refundAmount(100, '2027-02-30', '2027-01-01', policy), 0)
  assert.equal(refundAmount(100, '2027-01-10', '2027-01-07', { refundDays: 4, lateRefund: 25 }), 0)
})

test('payout net validates fee values and rounds adjustments', () => {
  assert.equal(payoutNet(100.25, 5.25, -2), 93)
  assert.equal(payoutNet(100, 101), null)
  assert.equal(payoutNet(100, -1), null)
  assert.equal(payoutNet(100, 5, -200), 0)
})
