import type { ListingInput } from './host-data'
import { allowedDistrict, inMappedProvince, nearestDistrict } from './listing-location.ts'
import { validDateKey } from './date-rules.ts'
export { validDateKey } from './date-rules.ts'

export const propertyTypes = ['Villa', 'Cottage', 'Apartment', 'Guesthouse', 'House', 'Lodge', 'Other']
export const listingPhotoLimit = 6
export const listingRoomLimit = 8
export const validRate = (value: number) => Number.isFinite(value) && value >= 0.01 && value <= 100000 && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001
export const validCapacity = (value: number) => Number.isInteger(value) && value >= 1 && value <= 30

export function listingIssues(input: ListingInput) {
  const issues: { step: number; section: number; text: string }[] = []
  const add = (step: number, section: number, text: string) => issues.push({ step, section, text })
  if (!propertyTypes.includes(input.propertyType ?? '')) add(0, 0, 'Choose a property type.')
  if (!input.name.trim() || input.name.trim().length > 90) add(0, 1, 'Enter a listing name of up to 90 characters.')
  if (!input.description.trim()) add(0, 1, 'Write a short description.')
  if (!allowedDistrict(input.district)) add(0, 2, 'Select Galle, Matara, or Hambantota.')
  else if (!input.town.trim() || input.town.trim().length > 70 || !Number.isFinite(input.x) || !Number.isFinite(input.y) || input.x <= 0 || input.y <= 0) add(0, 2, 'Enter the town and mark the property on the map.')
  else if (!inMappedProvince(input.x, input.y)) add(0, 2, 'Place the map pin inside Southern Province.')
  else if (nearestDistrict(input.x, input.y) !== input.district) add(0, 2, 'Move the map pin to the selected district.')
  if (!input.photos.length) add(1, 0, 'Add at least one property photo.')
  if (input.photos.length > listingPhotoLimit || input.photos.some((photo) => !photo.src.trim())) add(1, 0, 'Keep up to six valid property photos.')
  if (input.photoSpaces?.some((space) => !space.name.trim() || !space.photos.length || space.photos.length > listingPhotoLimit || space.photos.some((photo) => !photo.src.trim()))) add(2, 0, 'Give each added space a name and one to six photos, or remove the empty space.')
  if (!input.houseRules?.trim()) add(3, 1, 'Enter your house rules.')
  if (!input.whole && !input.rooms.length) add(4, 0, 'Offer the full property or at least one room.')
  if (input.whole && (!validCapacity(input.whole.guests) || !validRate(input.whole.usd))) add(4, 0, 'Enter a guest limit from 1 to 30 and a nightly rate from $0.01 to $100,000.')
  if (input.rooms.length > listingRoomLimit) add(4, 1, 'Offer up to eight rooms per property.')
  if (input.rooms.some((room) => !room.name.trim() || room.name.trim().length > 70 || !['Private Room', 'Shared Room'].includes(room.type) || !validCapacity(room.guests) || !validRate(room.usd))) add(4, 1, 'Each room needs a name, type, guest limit from 1 to 30, and a valid nightly rate.')
  const roomIds = input.rooms.map((room) => room.id)
  if (roomIds.some((id) => !id || id === 'whole') || new Set(roomIds).size !== roomIds.length) add(4, 1, 'Each room must have a unique inventory ID.')
  if (input.availableFrom && !validDateKey(input.availableFrom)) add(5, 0, 'Enter a valid first available date.')
  if ((input.refundDays !== undefined && ![1, 2, 3, 5, 7, 14, 30].includes(input.refundDays)) || (input.lateRefund !== undefined && ![0, 25, 50].includes(input.lateRefund))) add(5, 1, 'Choose a valid refund policy.')
  return issues
}
