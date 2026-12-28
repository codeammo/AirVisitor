export const permissions = ['Full Control', 'Messaging', 'Block Calendar', 'Handle Bookings'] as const
export type Permission = (typeof permissions)[number]
export type Invitation = {
  id: string; propertyId: string; recipient: string; sender: string; permissions: Permission[]
  status: 'Pending' | 'Accepted' | 'Declined' | 'Revoked'
}

export function hasPermission(invites: Invitation[], propertyId: string, recipient: string, permission: Permission) {
  return Boolean(recipient) && invites.some((invite) => invite.propertyId === propertyId && invite.recipient === recipient && invite.status === 'Accepted' &&
    (invite.permissions.includes('Full Control') || invite.permissions.includes(permission)))
}

export function canManageProperty(input: {
  verified: boolean; mode: string; owner: string; propertyId: string; permission: Permission
  listings: readonly { id: string; owner: string }[]; invites: Invitation[]
}) {
  if (!input.verified || !input.owner) return false
  if (input.mode === 'Host') return input.listings.some((listing) => listing.id === input.propertyId && listing.owner === input.owner)
  if (input.mode === 'Co-host') return hasPermission(input.invites, input.propertyId, input.owner, input.permission)
  return false
}
