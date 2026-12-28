import test from 'node:test'
import assert from 'node:assert/strict'
import { bookingIssue, isAvailable, linkedSelection, selectionInfo, validSelection } from '../src/booking-rules.ts'

const property = {
  id: 'coast', name: 'Coast House', town: 'Unawatuna', district: 'Galle', x: 155, y: 336,
  photos: [{ src: '/coast.jpg', alt: 'Coast' }], host: 'Maya', rating: 'New',
  description: 'A coastal stay.', amenities: [], rooms: [
    { id: 'palm', name: 'Palm', type: 'Private Room', guests: 2, usd: 90 },
    { id: 'reef', name: 'Reef', type: 'Private Room', guests: 3, usd: 80 },
  ], whole: { guests: 5, usd: 180 },
}
const today = '2027-01-10'
const stay = { propertyId: 'coast', start: '2027-01-15', end: '2027-01-18', guests: 2, selection: ['palm'] }
const trip = (selection, start = '2027-01-16', end = '2027-01-18', extra = {}) => ({
  id: 'b1', propertyId: 'coast', owner: 'guest@example.com', start, end, selection, guests: 1, total: 100, ...extra,
})

test('valid booking requires valid nights, selection and guest capacity', () => {
  assert.equal(bookingIssue(property, stay, today, []), '')
  assert.match(bookingIssue(property, { ...stay, start: '2027-02-30' }, today, []), /valid check-in/)
  assert.match(bookingIssue(property, { ...stay, start: '2027-01-18', end: '2027-01-18' }, today, []), /valid check-in/)
  assert.match(bookingIssue(property, { ...stay, start: '2027-01-09' }, today, []), /valid check-in/)
  assert.match(bookingIssue(property, { ...stay, guests: 0 }, today, []), /whole number/)
  assert.match(bookingIssue(property, { ...stay, guests: 3 }, today, []), /accommodates up to 2/)
  assert.match(bookingIssue(undefined, stay, today, []), /no longer available/)
})

test('selection IDs are unique and full property cannot be mixed with rooms', () => {
  assert.equal(validSelection(property, ['palm', 'reef']), true)
  assert.equal(selectionInfo(property, ['palm', 'reef']).guests, 5)
  assert.equal(validSelection(property, ['palm', 'palm']), false)
  assert.equal(validSelection(property, ['whole', 'palm']), false)
  assert.equal(validSelection(property, ['missing']), false)
  assert.equal(linkedSelection(['whole'], ['reef']), true)
})

test('overlapping whole-property and same-room bookings conflict, other rooms remain available', () => {
  assert.equal(isAvailable(property, ['palm'], stay.start, stay.end, [trip(['whole'])]), false)
  assert.equal(isAvailable(property, ['whole'], stay.start, stay.end, [trip(['reef'])]), false)
  assert.equal(isAvailable(property, ['palm'], stay.start, stay.end, [trip(['palm'])]), false)
  assert.equal(isAvailable(property, ['reef'], stay.start, stay.end, [trip(['palm'])]), true)
  assert.equal(isAvailable(property, ['palm'], stay.start, stay.end, [trip(['palm'], '2027-01-12', '2027-01-15')]), true)
  assert.equal(isAvailable(property, ['palm'], stay.start, stay.end, [trip(['palm'], stay.start, stay.end, { cancelled: true })]), true)
})

test('manual and external calendar blocks apply across the selected nights only', () => {
  const manual = { ...property, calendar: { palm: { '2027-01-16': { manual: true } } } }
  const synced = { ...property, calendar: { palm: { '2027-01-16': { external: true } } } }
  const after = { ...property, calendar: { palm: { '2027-01-18': { manual: true } } } }
  assert.equal(isAvailable(manual, ['palm'], stay.start, stay.end, []), false)
  assert.equal(isAvailable(synced, ['palm'], stay.start, stay.end, []), false)
  assert.equal(isAvailable(after, ['palm'], stay.start, stay.end, []), true)
})
