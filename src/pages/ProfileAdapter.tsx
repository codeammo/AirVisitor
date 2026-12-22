import { useDemo } from "../demo-account"
import { useTraveler } from "../traveler-state"
import { stays, type Trip } from "../data/stays"
import { TravelerProfile } from "./TravelerProfile"

export default function ProfileAdapter() {
  const demo = useDemo()
  const traveler = useTraveler()
  if (!demo.account) return null
  const trips: Trip[] = traveler.myTrips.flatMap((trip, index) => {
    const property = traveler.propertyById(trip.propertyId)
    if (!property) return []
    const stay = stays.find((item) => item.id === property.id) ?? {
      id: property.id, name: property.name, location: `${property.town}, ${property.district}`,
      img: "dolomites", price: trip.total, rating: property.rating, guests: trip.guests, label: "", description: property.description,
    }
    return [{ stay, start: trip.start, end: trip.end, guests: String(trip.guests), total: trip.total, id: index + 1 }]
  })
  return <TravelerProfile email={demo.account.email} initialName={demo.account.name} initialPhone={demo.account.phone}
    trips={trips} savedCount={traveler.wishlist.length} onSave={demo.updateProfile} />
}
