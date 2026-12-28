import { validDateKey } from './date-rules.ts'

export type RefundPolicyInput = { refundDays?: number; lateRefund?: number }

export function roundMoney(value: number) {
  return Number.isFinite(value) ? Math.round((value + Number.EPSILON) * 100) / 100 : 0
}

export function validPaymentAmount(value: number) {
  return Number.isFinite(value) && value > 0 && roundMoney(value) === value
}

export function validNonNegativeAmount(value: number) {
  return Number.isFinite(value) && value >= 0 && roundMoney(value) === value
}

export function paymentIssue(input: {
  amount: number; holdActive: boolean; inventoryAvailable: boolean
  requestApproved: boolean; experienceAvailable: boolean
}) {
  if (!validPaymentAmount(input.amount)) return 'Enter a valid payment amount.'
  if (!input.holdActive) return 'Checkout expired. Start again to check availability.'
  if (!input.inventoryAvailable) return 'These dates or booking options are no longer available.'
  if (!input.requestApproved) return 'The host approval has expired.'
  if (!input.experienceAvailable) return 'This experience is no longer available.'
  return ''
}

export function paymentTotal(subtotal: number, serviceFee: number | null) {
  if (!Number.isFinite(subtotal) || subtotal < 0 || serviceFee !== null && (!Number.isFinite(serviceFee) || serviceFee < 0)) return 0
  return roundMoney(subtotal + (serviceFee ?? 0))
}

function shiftDate(value: string, days: number) {
  return new Date(Date.parse(value + 'T00:00:00Z') - days * 86400000).toISOString().slice(0, 10)
}

export function refundAmount(total: number, checkIn: string, today: string, policy: RefundPolicyInput) {
  if (!Number.isFinite(total) || total <= 0 || !validDateKey(checkIn) || !validDateKey(today)) return 0
  const days = policy.refundDays ?? 2
  const latePercent = policy.lateRefund ?? 0
  if (![1, 2, 3, 5, 7, 14, 30].includes(days) || ![0, 25, 50].includes(latePercent)) return 0
  return today <= shiftDate(checkIn, days) ? roundMoney(total) : roundMoney(total * latePercent / 100)
}

export function payoutNet(gross: number, fee: number, adjustment = 0) {
  if (![gross, fee, adjustment].every(Number.isFinite) || gross < 0 || fee < 0 || fee > gross) return null
  return roundMoney(Math.max(0, gross - fee + adjustment))
}
