import { addDays, dateKey, type Trip } from './traveler-data'

// Set these once the payout policy is agreed with the product team.
export const payoutPolicy = { feePercent: null as number | null, delayDays: null as number | null }
export type PayoutStatus = 'Upcoming' | 'Pending' | 'Paid' | 'Failed'
export type PayoutRecord = { status: 'Pending' | 'Paid' | 'Failed'; paidAt?: string; feeAmount?: number; adjustment?: number; reason?: string }
export type PayoutDestination = { bank: string; lastFour: string; status: 'Awaiting verification' }

export function payoutSummary(trip: Trip, record?: PayoutRecord) {
  const status: PayoutStatus = record?.status === 'Paid' || record?.status === 'Failed' ? record.status : trip.end > dateKey() ? 'Upcoming' : 'Pending'
  const fee = record?.feeAmount ?? (payoutPolicy.feePercent === null ? null : Math.round(trip.total * payoutPolicy.feePercent) / 100)
  const expected = status === 'Paid' ? record?.paidAt : payoutPolicy.delayDays === null ? undefined : addDays(trip.end, payoutPolicy.delayDays)
  const adjustment = record?.adjustment ?? 0
  return { status, fee, adjustment, net: fee === null ? null : Math.max(0, trip.total - fee + adjustment), expected, reason: record?.reason }
}
