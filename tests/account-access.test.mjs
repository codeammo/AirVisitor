import test from 'node:test'
import assert from 'node:assert/strict'
import { registrationError, validEmail, validPhone, validPassword } from '../src/account-rules.ts'
import { canManageProperty } from '../src/access-rules.ts'

const account = { name: 'Maya', email: 'maya@example.com', phone: '0770000102', password: 'Password1' }
const directory = [account]
const fresh = { ...account, email: 'new@example.com', phone: '0770000103' }
const validate = (input) => registrationError(input, directory, 'admin@example.com')

test('registration validates required fields and the existing eight-character minimum', () => {
  assert.equal(validate(fresh), '')
  for (const change of [{ name: ' ' }, { email: 'invalid' }, { phone: 'abc12345678' }, { password: '1234567' }]) {
    assert.notEqual(validate({ ...fresh, ...change }), '')
  }
  assert.equal(validPassword('12345678'), true)
  assert.equal(validEmail('  NEW@example.com '), true)
  assert.equal(validPhone('+94 77 000 0103'), true)
})

test('duplicate email and equivalent Sri Lankan phone formats are rejected', () => {
  assert.notEqual(validate({ ...fresh, email: ' MAYA@example.com ' }), '')
  assert.notEqual(validate({ ...fresh, phone: '+94 77 000 0102' }), '')
  assert.notEqual(validate({ ...fresh, email: 'ADMIN@example.com' }), '')
})

const base = {
  verified: true, mode: 'Host', owner: 'host@example.com', propertyId: 'p1', permission: 'Messaging',
  listings: [{ id: 'p1', owner: 'host@example.com' }],
  invites: [{ id: 'i1', propertyId: 'p1', recipient: 'co@example.com', sender: 'Host', permissions: ['Messaging'], status: 'Accepted' }],
}

test('property access requires verification and ownership or an accepted scoped grant', () => {
  assert.equal(canManageProperty(base), true)
  assert.equal(canManageProperty({ ...base, verified: false }), false)
  assert.equal(canManageProperty({ ...base, owner: 'other@example.com' }), false)
  const co = { ...base, mode: 'Co-host', owner: 'co@example.com' }
  assert.equal(canManageProperty(co), true)
  assert.equal(canManageProperty({ ...co, propertyId: 'p2' }), false)
  assert.equal(canManageProperty({ ...co, permission: 'Block Calendar' }), false)
  assert.equal(canManageProperty({ ...co, invites: [{ ...base.invites[0], status: 'Revoked' }] }), false)
  assert.equal(canManageProperty({ ...co, invites: [{ ...base.invites[0], status: 'Pending' }] }), false)
  assert.equal(canManageProperty({ ...co, permission: 'Full Control' }), false)
  assert.equal(canManageProperty({ ...co, permission: 'Block Calendar', invites: [{ ...base.invites[0], permissions: ['Full Control'] }] }), true)
  assert.equal(canManageProperty({ ...base, mode: 'Traveler' }), false)
})
