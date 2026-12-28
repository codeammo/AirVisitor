import { addDays, dateKey, type Trip } from './traveler-data'
import { payoutNet, roundMoney, validNonNegativeAmount } from './payment-rules'

// Set these once the payout policy is agreed with the product team.
export const payoutPolicy = { feePercent: null as number | null, delayDays: null as number | null }
export type PayoutStatus = 'Upcoming' | 'Pending' | 'Paid' | 'Failed'
export type PayoutRecord = { status: 'Pending' | 'Paid' | 'Failed'; paidAt?: string; feeAmount?: number; adjustment?: number; reason?: string }
export type PayoutDestination = { bank: string; lastFour: string; status: 'Awaiting verification' }

export function payoutSummary(trip: Trip, record?: PayoutRecord) {
  const status: PayoutStatus = record?.status === 'Paid' || record?.status === 'Failed' ? record.status : trip.end > dateKey() ? 'Upcoming' : 'Pending'
  const feeValue = record?.feeAmount ?? (payoutPolicy.feePercent === null ? null : roundMoney(trip.total * payoutPolicy.feePercent / 100))
  const fee = feeValue !== null && validNonNegativeAmount(feeValue) && feeValue <= trip.total ? feeValue : null
  const expected = status === 'Paid' ? record?.paidAt : payoutPolicy.delayDays === null ? undefined : addDays(trip.end, payoutPolicy.delayDays)
  const adjustment = record?.adjustment ?? 0
  return { status, fee, adjustment, net: fee === null ? null : payoutNet(trip.total, fee, adjustment), expected, reason: record?.reason }
}
