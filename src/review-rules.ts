export type VerificationState = 'Not started' | 'Checking' | 'Under manual review' | 'Verified' | 'Rejected'
export type ModerationStatus = 'Draft' | 'Published' | 'Hidden' | 'Archived' | 'Removed'

type UploadedFile = { type: string; size: number } | undefined

export function identityDocumentIssue(kind: string, number: string, file: UploadedFile) {
  if (kind !== 'NIC' && kind !== 'Passport') return 'Choose a supported identity document.'
  if (!number.trim()) return `Enter your ${kind} number to continue.`
  if (!file || file.size <= 0) return 'Choose a document to continue.'
  if (!(file.type.startsWith('image/') || file.type === 'application/pdf')) return 'Choose an image or PDF document.'
  if (file.size > 10 * 1024 * 1024) return 'Choose a file smaller than 10 MB.'
  return ''
}

export function identitySelfieIssue(file: UploadedFile) {
  if (!file || file.size <= 0) return 'Choose a selfie to continue.'
  if (!file.type.startsWith('image/')) return 'Choose an image file for your selfie.'
  if (file.size > 5 * 1024 * 1024) return 'Choose a file smaller than 5 MB.'
  return ''
}

export function validOtpEntry(sent: boolean, value: string) {
  return sent && /^\d{6}$/.test(value.trim())
}

export function canStartVerification(status: VerificationState) {
  return status === 'Not started'
}

export function canDecideVerification(input: { isAdmin: boolean; status: VerificationState; reason: string }) {
  return input.isAdmin && input.status === 'Under manual review' && Boolean(input.reason.trim()) && input.reason.trim().length <= 500
}

export function canModerateContent(input: { isAdmin: boolean; status: ModerationStatus; reason: string }) {
  return input.isAdmin && input.status !== 'Removed' && Boolean(input.reason.trim()) && input.reason.trim().length <= 500
}

export function verificationAccess(status: VerificationState, accountStatus: 'Active' | 'Suspended' | 'Deactivated' = 'Active') {
  if (accountStatus !== 'Active') return 'blocked' as const
  return status === 'Verified' ? 'allowed' as const : 'verification-required' as const
}
