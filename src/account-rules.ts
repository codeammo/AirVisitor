export const minimumPasswordLength = 8
export const neatEmail = (email: string) => email.trim().toLowerCase()
export const phoneKey = (phone: string) => phone.replace(/\D/g, '').replace(/^(?:00)?94(?=\d{9}$)/, '0')

export function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(neatEmail(email))
}

export function validPhone(phone: string) {
  return /^[+\d\s().-]+$/.test(phone.trim()) && /^\d{8,15}$/.test(phoneKey(phone))
}

export function validPassword(password: string) {
  return password.length >= minimumPasswordLength
}

export function registrationError(
  input: { name: string; email: string; phone: string; password: string },
  accounts: readonly { email: string; phone: string }[],
  adminEmail: string,
) {
  if (!input.name.trim()) return 'Enter your full name.'
  if (!validEmail(input.email)) return 'Enter a valid email address.'
  if (!validPhone(input.phone)) return 'Enter a valid mobile number.'
  if (!validPassword(input.password)) return `Use at least ${minimumPasswordLength} characters for your password.`
  if (neatEmail(input.email) === neatEmail(adminEmail) || accounts.some((account) =>
    neatEmail(account.email) === neatEmail(input.email) || phoneKey(account.phone) === phoneKey(input.phone))) {
    return 'An account already exists with this email or mobile number. Sign in or reset your password instead.'
  }
  return ''
}
