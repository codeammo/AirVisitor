import { useState, type FormEvent } from "react"
import type { Trip } from "../data/stays"
import { stays, money } from "../data/stays"
import { Icon } from "../components/Icon"
import { Photo } from "../components/Photo"
import { shell } from "../styles/classes"
import { Link } from "react-router"

export function TravelerProfile({ email, trips, savedCount, initialName, initialPhone, onSave }: { email: string; trips: Trip[]; savedCount: number; initialName?: string; initialPhone?: string; onSave?: (name: string, phone: string) => boolean }) {
  const [name, setName] = useState(initialName || "Alex Morgan")
  const [phone, setPhone] = useState(initialPhone || "+94 77 123 4567")
  const [error, setError] = useState("")
  const [editOpen, setEditOpen] = useState(false)
  const [draftName, setDraftName] = useState(name)
  const [draftPhone, setDraftPhone] = useState(phone)
  const contactEmail = email || "alex.morgan@example.com"
  const sampleStay = stays.find((stay) => stay.id === "lago") ?? stays[0]
  const bookings = trips.length ? trips.slice(0, 2) : [{ stay: sampleStay, start: "2026-12-23", end: "2026-12-25", guests: "2", total: sampleStay.price * 2, id: -1 }]
  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (onSave && !onSave(draftName, draftPhone)) {
      setError("Enter a name and an unused mobile number with 8 to 15 digits.")
      return
    }
    setError("")
    setName(draftName || "Alex Morgan")
    setPhone(draftPhone || "+94 77 123 4567")
    setEditOpen(false)
  }

  return <main className={`${shell} grow pb-12 pt-5 sm:pb-16 sm:pt-8`}>
    <section aria-labelledby="traveler-name" className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_8px_28px_#25334a0c]">
      <div className="relative h-[190px] sm:h-[240px]">
        <img src={`${import.meta.env.BASE_URL}explore-map-coast.jpg`} alt="" className="absolute inset-0 size-full object-cover object-[center_60%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#13283ac9] via-[#13283a62] to-transparent" />
        <p className="absolute left-5 top-5 max-w-[300px] text-2xl font-bold leading-tight tracking-[-.04em] text-white drop-shadow sm:left-8 sm:top-7 sm:text-3xl">Good vibes.<br />Great stays. <span className="text-[#ffcb04]">♡</span></p>
        <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/45 bg-white/90 px-3 py-1.5 text-xs font-bold text-winter"><Icon name="compass" size={14} /> Traveler</span>
      </div>
      <div className="relative flex min-h-[150px] flex-col justify-center gap-4 bg-gradient-to-r from-[#f4f8ff] via-white to-[#f5fbf8] px-4 pb-5 pt-[58px] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-5 sm:pl-[150px]">
        <span className="absolute left-4 top-[-42px] grid size-[88px] place-items-center rounded-full border-4 border-white bg-gradient-to-br from-[#dce9fa] to-[#a9c3e9] text-winter shadow-md sm:left-6 sm:top-1/2 sm:size-[100px] sm:-translate-y-1/2"><Icon name="profile" size={48} /></span>
        <div><h1 id="traveler-name" className="text-2xl font-bold tracking-[-.045em]">{name}</h1><div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted"><span className="inline-flex items-center gap-1.5"><span className="text-spring"><Icon name="pin" size={15} /></span>Galle, Sri Lanka</span><span className="inline-flex items-center gap-1.5"><span className="text-winter"><Icon name="calendar" size={15} /></span>Joined June 2025</span></div></div>
        <button type="button" onClick={() => { setDraftName(name); setDraftPhone(phone); setEditOpen(true) }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-winter px-4 text-sm font-bold text-winter transition hover:bg-[#eff5ff]"><Icon name="profile" size={16} />Edit Profile</button>
      </div>
    </section>

    <section aria-label="Traveler activity" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatCard icon="calendar" value={String(trips.length)} label="Bookings" accent="text-winter" />
      <StatCard icon="heart" value={String(savedCount)} label="Wishlisted properties" accent="text-autumn" />
      <StatCard icon="star" value="4.8" label="Average rating" accent="text-summer" />
      <StatCard icon="compass" value="Top Traveler" label="in Southern Province" accent="text-spring" />
    </section>

    <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(280px,.8fr)_minmax(0,1.2fr)]">
      <section aria-labelledby="account-title" className="rounded-[20px] border border-line bg-white p-5 shadow-[0_3px_12px_#202c4a09] sm:p-6">
        <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#edf3fb] text-winter"><Icon name="profile" size={20} /></span><div><h2 id="account-title" className="font-bold">Account details</h2><p className="text-xs text-muted">Personal and contact information</p></div></div>
        <div className="mt-5 divide-y divide-line">
          <DetailRow icon="calendar" label="Date of birth" value="May 2004" />
          <DetailRow icon="pin" label="Location" value="Galle, Sri Lanka" />
          <DetailRow icon="mail" label="Email" value={contactEmail} />
          <DetailRow icon="phone" label="Phone" value={phone} />
        </div>
      </section>

      <div className="space-y-4">
        <section aria-labelledby="recent-bookings-title" className="rounded-[20px] border border-line bg-white p-5 shadow-[0_3px_12px_#202c4a09] sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><span className="text-winter"><Icon name="calendar" size={19} /></span><h2 id="recent-bookings-title" className="font-bold">Recent bookings</h2></div><Link to="/workspace/trips" className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-bold text-winter transition hover:bg-[#eff5ff]">View all <Icon name="arrow" size={14} /></Link></div>
          <div className="space-y-3">{bookings.map((trip) => <article key={trip.id} className="flex flex-col gap-3 rounded-xl bg-[#f8fafc] p-3 sm:flex-row sm:items-center">
            <Photo image={trip.stay.img} alt={trip.stay.name} className="aspect-[1.65] w-full rounded-lg object-cover sm:w-32" />
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="truncate font-bold">{trip.stay.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-muted"><span className="text-spring"><Icon name="pin" size={13} /></span>{trip.stay.location}</p></div><span className="rounded-full bg-[#e7f6ef] px-2.5 py-1 text-[11px] font-bold text-[#258452]">{trip.id === -1 ? "Upcoming" : "Planned"}</span></div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted"><span>{trip.start} – {trip.end}</span><span>{trip.guests} guests</span><strong className="text-autumn">{money(trip.total)}</strong></div></div>
          </article>)}</div>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <section aria-labelledby="reviews-title" className="rounded-[20px] border border-line bg-white p-5 shadow-[0_3px_12px_#202c4a09]">
            <div className="flex items-center justify-between gap-2"><h2 id="reviews-title" className="flex items-center gap-2 font-bold"><span className="text-summer"><Icon name="star" size={18} filled /></span>My reviews</h2><button type="button" className="text-xs font-bold text-winter">View all <Icon name="arrow" size={13} /></button></div>
            <div className="mt-4 flex gap-3"><Photo image="summer" alt="A coastal villa pool" className="h-20 w-24 shrink-0 rounded-lg object-cover" /><div className="min-w-0"><h3 className="truncate text-sm font-bold">Lago Alpine Retreat</h3><p className="mt-1 text-xs text-muted">★★★★★ <span className="text-summer">5.0</span></p><p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">“A peaceful and beautiful place to stay. We loved every moment.”</p><p className="mt-1 text-[10px] text-muted">November 2026</p></div></div>
          </section>
          <section aria-labelledby="settings-title" className="rounded-[20px] border border-line bg-white p-5 shadow-[0_3px_12px_#202c4a09]">
            <h2 id="settings-title" className="mb-3 flex items-center gap-2 font-bold"><span className="text-winter"><Icon name="info" size={18} /></span>Account settings</h2>
            <button type="button" onClick={() => { setDraftName(name); setDraftPhone(phone); setEditOpen(true) }} className="flex min-h-10 w-full items-center justify-between gap-2 border-t border-line text-left text-xs font-medium text-ink hover:text-accent"><span>Personal information</span><Icon name="chevron" size={15} /></button>
            {["Booking preferences", "Notifications", "Payment methods"].map((item) => <button key={item} type="button" className="flex min-h-9 w-full items-center justify-between gap-2 border-t border-line text-left text-xs font-medium text-ink transition hover:text-winter"><span>{item}</span><Icon name="chevron" size={15} /></button>)}
            <Link to="/account-settings" className="flex min-h-10 items-center justify-between gap-2 border-t border-line text-xs font-medium text-ink hover:text-accent"><span>Account settings & privacy</span><Icon name="chevron" size={15} /></Link>
          </section>
        </div>
      </div>
    </div>
    {editOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-[#111c29a6] p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditOpen(false) }}>
      <form onSubmit={saveProfile} className="w-full max-w-md rounded-[20px] bg-white p-5 shadow-[0_24px_70px_#111c2950] sm:p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Edit profile</h2><button type="button" aria-label="Close edit profile" onClick={() => setEditOpen(false)} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-[#edf3fb]"><Icon name="close" size={18} /></button></div>
        <label className="mt-5 block text-sm font-semibold">Full name<input value={draftName} onChange={(event) => setDraftName(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-line px-3 font-normal" /></label><label className="mt-4 block text-sm font-semibold">Phone number<input value={draftPhone} onChange={(event) => setDraftPhone(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-line px-3 font-normal" /></label>
        {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
        <button className="mt-5 min-h-11 w-full rounded-xl bg-accent px-4 text-sm font-bold text-on-accent transition hover:brightness-95">Save changes</button>
      </form>
    </div>}
  </main>
}

function StatCard({ icon, value, label, accent }: { icon: "calendar" | "heart" | "star" | "compass"; value: string; label: string; accent: string }) {
  return <div className="flex min-h-[82px] items-center gap-3 rounded-2xl border border-line bg-white px-3 py-3 shadow-[0_3px_12px_#202c4a09] sm:px-4"><span className={accent}><Icon name={icon} size={20} filled={icon === "heart" || icon === "star"} /></span><div className="min-w-0"><p className="truncate font-bold leading-tight">{value}</p><p className="mt-1 truncate text-[11px] leading-4 text-muted">{label}</p></div></div>
}

function DetailRow({ icon, label, value }: { icon: "calendar" | "pin" | "mail" | "phone"; label: string; value: string }) {
  return <div className="flex items-center gap-3 py-3"><span className="text-winter"><Icon name={icon} size={16} /></span><span className="w-[92px] shrink-0 text-xs text-muted">{label}</span><span className="min-w-0 truncate text-xs font-semibold text-ink">{value}</span></div>
}
