export type ReviewEligibility = {
  verified: boolean
  ownsStay: boolean
  completed: boolean
  cancelled: boolean
  alreadyReviewed: boolean
  rating: number
  text: string
}

export function messageIssue(text: string) {
  const value = text.trim()
  if (!value) return 'Write a message before sending.'
  if (value.length > 2000) return 'Messages must be 2,000 characters or fewer.'
  return ''
}

export function canStartConversation(input: { verified: boolean; propertyAvailable: boolean; hasBooking: boolean; isOwnProperty?: boolean }) {
  return input.verified && !input.isOwnProperty && (input.propertyAvailable || input.hasBooking)
}

export function canReplyToConversation(input: { canMessage: boolean; hasGuestMessage: boolean; recipient: string; host: string }) {
  return input.canMessage && input.hasGuestMessage && Boolean(input.recipient) && input.recipient !== input.host
}

export function reviewIssue(input: ReviewEligibility) {
  if (!input.verified) return 'Verify your identity before publishing a review.'
  if (!input.ownsStay) return 'You can only review your own stay.'
  if (input.cancelled) return 'Cancelled stays can’t be reviewed.'
  if (!input.completed) return 'You can review a stay after check-out.'
  if (input.alreadyReviewed) return 'You have already reviewed this stay.'
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return 'Choose a rating from 1 to 5 stars.'
  const text = input.text.trim()
  if (!text) return 'Enter a few details about your stay.'
  if (text.length > 2000) return 'Reviews must be 2,000 characters or fewer.'
  return ''
}
