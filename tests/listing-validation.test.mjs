import test from 'node:test'
import assert from 'node:assert/strict'
import { listingIssues, validCapacity, validDateKey, validRate } from '../src/listing-validation.ts'
import { allowedDistrict, inMappedProvince, mapAnchors, nearestDistrict } from '../src/listing-location.ts'

const listing = {
  name: 'Dalawella Coast House', propertyType: 'Villa', description: 'A coastal stay.',
  town: 'Unawatuna', district: 'Galle', x: 155, y: 336,
  photos: [{ src: '/villa.jpg', alt: 'Villa' }], amenities: [], houseRules: 'No parties.',
  whole: { guests: 4, usd: 120 }, rooms: [{ id: 'palm', name: 'Palm', type: 'Private Room', guests: 2, usd: 92 }],
  refundDays: 2, lateRefund: 0,
}

test('complete listing is valid and drafts can be checked for missing fields', () => {
  assert.deepEqual(listingIssues(listing), [])
  assert.ok(listingIssues({ ...listing, name: '', description: '', photos: [], houseRules: '' }).length >= 4)
})

test('map validation rejects outside points and mismatched districts', () => {
  for (const anchor of mapAnchors) {
    assert.equal(inMappedProvince(anchor.x, anchor.y), true, anchor.label)
    assert.equal(nearestDistrict(anchor.x, anchor.y), anchor.district)
  }
  assert.equal(allowedDistrict('Colombo'), false)
  assert.equal(inMappedProvince(500, 500), false)
  assert.equal(inMappedProvince(NaN, 10), false)
  assert.ok(listingIssues({ ...listing, x: 500, y: 500 }).some((issue) => issue.step === 0 && issue.section === 2))
  assert.ok(listingIssues({ ...listing, district: 'Matara' }).some((issue) => issue.text.includes('selected district')))
})

test('prices, capacities and dates reject invalid values', () => {
  for (const rate of [0, -1, NaN, Infinity, 100001, 0.001]) assert.equal(validRate(rate), false)
  for (const count of [0, 31, 1.5, NaN]) assert.equal(validCapacity(count), false)
  assert.equal(validRate(0.01), true)
  assert.equal(validDateKey('2028-02-29'), true)
  assert.equal(validDateKey('2027-02-29'), false)
  assert.ok(listingIssues({ ...listing, availableFrom: '2027-02-30' }).some((issue) => issue.step === 5))
})

test('inventory IDs, optional spaces, and refund policy are checked', () => {
  assert.ok(listingIssues({ ...listing, whole: undefined, rooms: [] }).some((issue) => issue.step === 4))
  assert.ok(listingIssues({ ...listing, rooms: [{ ...listing.rooms[0], id: 'whole' }] }).some((issue) => issue.text.includes('unique')))
  assert.ok(listingIssues({ ...listing, photoSpaces: [{ id: 's', category: 'Garden', name: 'Garden', photos: [] }] }).some((issue) => issue.step === 2))
  assert.ok(listingIssues({ ...listing, refundDays: 99 }).some((issue) => issue.step === 5))
})
