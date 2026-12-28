import test from 'node:test'
import assert from 'node:assert/strict'
import { canDecideVerification, canModerateContent, canStartVerification, identityDocumentIssue, identitySelfieIssue, validOtpEntry, verificationAccess } from '../src/review-rules.ts'

test('identity documents and selfies enforce supported types and size limits', () => {
  assert.match(identityDocumentIssue('Drivers licence', 'ABC', { type: 'image/jpeg', size: 10 }), /supported/i)
  assert.match(identityDocumentIssue('NIC', '  ', { type: 'image/jpeg', size: 10 }), /NIC number/i)
  assert.match(identityDocumentIssue('Passport', 'P-123', undefined), /choose a document/i)
  assert.match(identityDocumentIssue('NIC', '123', { type: 'text/plain', size: 10 }), /image or PDF/i)
  assert.match(identityDocumentIssue('NIC', '123', { type: 'application/pdf', size: 10 * 1024 * 1024 + 1 }), /10 MB/i)
  assert.equal(identityDocumentIssue('Passport', ' P-123 ', { type: 'application/pdf', size: 1024 }), '')
  assert.match(identitySelfieIssue({ type: 'application/pdf', size: 10 }), /image file/i)
  assert.match(identitySelfieIssue({ type: 'image/jpeg', size: 5 * 1024 * 1024 + 1 }), /5 MB/i)
  assert.equal(identitySelfieIssue({ type: 'image/webp', size: 1024 }), '')
})

test('OTP entry requires a sent code and exactly six digits', () => {
  assert.equal(validOtpEntry(false, '123456'), false)
  assert.equal(validOtpEntry(true, '12345'), false)
  assert.equal(validOtpEntry(true, '1234567'), false)
  assert.equal(validOtpEntry(true, '12a456'), false)
  assert.equal(validOtpEntry(true, ' 123456 '), true)
})

test('unverified and inactive accounts cannot use host features', () => {
  assert.equal(verificationAccess('Verified'), 'allowed')
  assert.equal(verificationAccess('Under manual review'), 'verification-required')
  assert.equal(verificationAccess('Rejected'), 'verification-required')
  assert.equal(verificationAccess('Verified', 'Suspended'), 'blocked')
  assert.equal(canStartVerification('Not started'), true)
  assert.equal(canStartVerification('Under manual review'), false)
  assert.equal(canStartVerification('Verified'), false)
})

test('verification decisions require an admin, pending case and concise reason', () => {
  const pending = { isAdmin: true, status: 'Under manual review', reason: 'Document is legible' }
  assert.equal(canDecideVerification(pending), true)
  assert.equal(canDecideVerification({ ...pending, isAdmin: false }), false)
  assert.equal(canDecideVerification({ ...pending, status: 'Verified' }), false)
  assert.equal(canDecideVerification({ ...pending, reason: '   ' }), false)
  assert.equal(canDecideVerification({ ...pending, reason: 'x'.repeat(501) }), false)
})

test('moderation removal requires admin authorization and a valid reason', () => {
  const published = { isAdmin: true, status: 'Published', reason: 'Misleading information' }
  assert.equal(canModerateContent(published), true)
  assert.equal(canModerateContent({ ...published, isAdmin: false }), false)
  assert.equal(canModerateContent({ ...published, status: 'Removed' }), false)
  assert.equal(canModerateContent({ ...published, reason: '' }), false)
  assert.equal(canModerateContent({ ...published, reason: 'x'.repeat(501) }), false)
})
