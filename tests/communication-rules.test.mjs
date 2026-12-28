import test from 'node:test'
import assert from 'node:assert/strict'
import { canReplyToConversation, canStartConversation, messageIssue, reviewIssue } from '../src/communication-rules.ts'

test('messages require content and stay within the shared character limit', () => {
  assert.match(messageIssue('  '), /write a message/i)
  assert.equal(messageIssue('  Hello there  '), '')
  assert.match(messageIssue('x'.repeat(2001)), /2,000 characters/i)
})

test('conversation access requires a verified traveler and a live property or own booking', () => {
  assert.equal(canStartConversation({ verified: true, propertyAvailable: true, hasBooking: false }), true)
  assert.equal(canStartConversation({ verified: true, propertyAvailable: false, hasBooking: true }), true)
  assert.equal(canStartConversation({ verified: false, propertyAvailable: true, hasBooking: false }), false)
  assert.equal(canStartConversation({ verified: true, propertyAvailable: false, hasBooking: false }), false)
  assert.equal(canStartConversation({ verified: true, propertyAvailable: true, hasBooking: false, isOwnProperty: true }), false)
})

test('host replies require messaging permission and an existing guest message', () => {
  const valid = { canMessage: true, hasGuestMessage: true, recipient: 'guest@example.test', host: 'host@example.test' }
  assert.equal(canReplyToConversation(valid), true)
  assert.equal(canReplyToConversation({ ...valid, canMessage: false }), false)
  assert.equal(canReplyToConversation({ ...valid, hasGuestMessage: false }), false)
  assert.equal(canReplyToConversation({ ...valid, recipient: valid.host }), false)
  assert.equal(canReplyToConversation({ ...valid, recipient: '' }), false)
})

test('reviews require a verified guest, completed stay, one rating and one submission', () => {
  const valid = { verified: true, ownsStay: true, completed: true, cancelled: false, alreadyReviewed: false, rating: 5, text: 'A lovely stay.' }
  assert.equal(reviewIssue(valid), '')
  assert.match(reviewIssue({ ...valid, verified: false }), /verify your identity/i)
  assert.match(reviewIssue({ ...valid, ownsStay: false }), /own stay/i)
  assert.match(reviewIssue({ ...valid, completed: false }), /after check-out/i)
  assert.match(reviewIssue({ ...valid, cancelled: true }), /cancelled stays/i)
  assert.match(reviewIssue({ ...valid, alreadyReviewed: true }), /already reviewed/i)
  assert.match(reviewIssue({ ...valid, rating: 0 }), /1 to 5 stars/i)
  assert.match(reviewIssue({ ...valid, rating: 2.5 }), /1 to 5 stars/i)
  assert.match(reviewIssue({ ...valid, text: '   ' }), /details/i)
  assert.match(reviewIssue({ ...valid, text: 'x'.repeat(2001) }), /2,000 characters/i)
})
