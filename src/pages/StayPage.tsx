import { useState } from "react"
import type { Stay, Search, Trip } from "../data/stays"
import { day, money, nextDay } from "../data/stays"
import { Icon } from "../components/Icon"
import { Photo } from "../components/Photo"
import { Page } from "../components/Page"
import { StayDatePicker } from "../components/StayDatePicker"
import { primary, quiet } from "../styles/classes"

export function StayPage({ stay, search, saved, toggle, reserve }: { stay: Stay; search: Search | null; saved: boolean; toggle: () => void; reserve: (trip: Trip) => void }) {
  const [booking, setBooking] = useState({ start: search?.start || '', end: search?.end || '', guests: search?.guests && +search.guests <= stay.guests ? search.guests : '1' })
  const today = day()
  const nights = booking.start && booking.end ? Math.max(0, Math.round((Date.parse(booking.end) - Date.parse(booking.start)) / 86_400_000)) : 0
  return <Page title={stay.name} intro={<span className="flex flex-wrap items-center gap-2"><span className="text-spring"><Icon name="pin" size={17} /></span><span className="text-spring">{stay.location}</span> · Up to {stay.guests} guests</span>} action={<button type="button" onClick={toggle} aria-pressed={saved} className={`${quiet} border border-line bg-white text-winter`}><Icon name="heart" size={18} filled={saved} />{saved ? 'Saved' : 'Save stay'}</button>}>
    <Photo image={stay.img} alt={stay.name} className="h-[clamp(264px,43.2vw,516px)] w-full rounded-[20px] object-cover" />
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(400px,0.78fr)]">
      <div className="space-y-8">
        <section aria-labelledby="about-stay">
          <h2 id="about-stay" className="text-xl font-bold tracking-tight">About this stay</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{stay.description} Settle into a thoughtfully prepared space with room to slow down, take in the scenery, and enjoy the best of {stay.location}. Whether you are planning quiet mornings, long days outdoors, or evenings gathered together, this stay makes a comfortable base for your time away.</p>
        </section>
        <section aria-labelledby="see-stay">
          <h2 id="see-stay" className="text-xl font-bold tracking-tight">See where you stay</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[1, 2].map((photo) => <div key={photo} role="img" aria-label={`Stay photo ${photo} placeholder`} className="grid aspect-[1.45] place-items-center overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#dbe8f1] via-[#b8cbd4] to-[#718b92] text-white"><span className="grid size-12 place-items-center rounded-full bg-black/20"><Icon name="camera" size={24} /></span></div>)}
          </div>
        </section>
        <section aria-labelledby="offers">
          <h2 id="offers" className="text-xl font-bold tracking-tight">This place offers</h2>
          <div className="mt-4 flex flex-wrap gap-2">{['Wifi', 'Free parking', 'Kitchen', 'Air conditioning', 'Scenic views', 'Self check-in'].map((item) => <span key={item} className="rounded-xl border border-winter bg-white px-4 py-2 text-sm font-medium text-winter">{item}</span>)}</div>
        </section>
        <StayDatePicker
          start={booking.start}
          end={booking.end}
          onChange={(start, end) => setBooking((previous) => ({ ...previous, start, end }))}
          onClear={() => setBooking((previous) => ({ ...previous, start: "", end: "" }))}
          onAddTrip={() => { if (nights) reserve({ stay, ...booking, total: nights * stay.price, id: Date.now() }) }}
        />
        <section aria-labelledby="host">
          <h2 id="host" className="text-xl font-bold tracking-tight">Hosted by</h2>
          <div className="mt-4 flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
            <span className="grid size-14 place-items-center rounded-full bg-[#edf3fb] text-winter"><Icon name="profile" size={28} /></span>
            <div><h3 className="font-bold">John Doe</h3><p className="mt-1 text-sm text-muted">9 months hosting</p></div>
          </div>
        </section>
      </div>
      <form className="rounded-[20px] border border-line bg-white p-4 sm:p-6 lg:sticky lg:top-6" onSubmit={(event) => event.preventDefault()}>
        <h2 className="mb-4 text-xl font-bold tracking-tight">Plan your stay</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-sm font-bold">Check in<input required type="date" value={booking.start} min={today} onChange={(event) => setBooking({ ...booking, start: event.target.value, end: booking.end > event.target.value ? booking.end : '' })} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line px-2 font-normal" /></label>
          <label className="text-sm font-bold">Check out<input required type="date" value={booking.end} min={booking.start ? nextDay(booking.start) : today} onChange={(event) => setBooking({ ...booking, end: event.target.value })} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line px-2 font-normal" /></label>
          <label className="text-sm font-bold">Guests<select value={booking.guests} onChange={(event) => setBooking({ ...booking, guests: event.target.value })} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line px-2 font-normal">{Array.from({ length: stay.guests }, (_, index) => <option key={index}>{index + 1}</option>)}</select></label>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p aria-live="polite" className="text-sm"><strong className="text-lg text-autumn">{money(stay.price * (nights || 1))}</strong> {nights ? `estimate for ${nights} ${nights === 1 ? 'night' : 'nights'}` : '/ night'}</p><button type="button" onClick={() => document.getElementById("checkin-dates")?.scrollIntoView({ behavior: "smooth", block: "start" })} className={primary}>Check availability <Icon name="arrow" size={17} /></button></div>
      </form>
    </div>
    <section aria-labelledby="reviews" className="mt-12 rounded-[28px] bg-[#edf3fb] px-4 py-8 sm:px-7 sm:py-10">
      <div className="mx-auto max-w-3xl rounded-2xl bg-gradient-to-r from-winter to-[#668bd0] px-5 py-6 text-center text-white shadow-[0_12px_30px_#426ab333] sm:px-8">
        <p className="text-xs font-bold tracking-[.18em] text-white/80">GUEST EXPERIENCES</p>
        <h2 id="reviews" className="mt-2 text-2xl font-bold tracking-[-.045em] sm:text-3xl">Loved by travelers</h2>
        <div className="mt-3 flex items-center justify-center gap-2"><span aria-label="5 out of 5 stars" className="text-xl tracking-[.15em] text-summer">★★★★★</span><span className="text-sm font-semibold">{stay.rating} guest rating</span></div>
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[{ icon: 'map' as const, title: 'View on Map', subtitle: stay.location }, { icon: 'info' as const, title: 'Stay details', subtitle: 'Everything you need' }, { icon: 'phone' as const, title: 'Contact host', subtitle: 'John Doe' }, { icon: 'mail' as const, title: 'Send a message', subtitle: 'Ask about this stay' }].map((item, index) => <div key={item.title} className={`grid min-h-28 content-center justify-items-center gap-1 rounded-xl border p-4 text-center shadow-[0_3px_12px_#202c4a09] ${index % 2 ? 'border-[#d7e4f6] bg-[#f8fbff]' : 'border-white bg-white/85'}`}><span className="text-winter"><Icon name={item.icon} size={25} /></span><strong className="mt-1 text-sm text-ink">{item.title}</strong><span className="text-xs text-muted">{item.subtitle}</span></div>)}
      </div>
      <div className="mb-4 mt-8 flex items-center justify-between gap-3"><h3 className="text-lg font-bold tracking-tight text-ink">Latest reviews</h3><span className="rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-winter">Verified guest feedback</span></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {['A peaceful, beautiful place to unwind.', 'The stay was comfortable and exactly as described.', 'Wonderful views and a thoughtful, welcoming host.'].map((review, index) => <article key={review} className={`overflow-hidden rounded-xl border bg-white shadow-[0_6px_18px_#25334a12] ${['border-[#cddcf2]', 'border-[#cbe9dd]', 'border-[#f5ddbf]'][index]}`}>
          <div className={`h-1.5 ${['bg-winter', 'bg-spring', 'bg-autumn'][index]}`} />
          <div className="p-4"><div className="flex items-center justify-between"><div aria-label="5 out of 5 stars" className="text-sm tracking-widest text-summer">★★★★★</div><span className="rounded-full bg-[#edf3fb] px-2.5 py-1 text-[10px] font-bold text-winter">5.0</span></div><h4 className="mt-3 font-bold text-ink">{['A lovely escape', 'Comfortable stay', 'Beautiful surroundings'][index]}</h4><p className="mt-1 text-sm leading-6 text-muted">{review}</p>
          <div className="mt-4 flex items-center gap-2.5 border-t border-line pt-3"><span className={`grid size-9 place-items-center rounded-full ${['bg-[#edf3fb] text-winter', 'bg-[#e7f6ef] text-[#258452]', 'bg-[#fff0e5] text-[#bb5b2e]'][index]}`}><Icon name="profile" size={20} /></span><div><p className="text-xs font-semibold text-ink">{['Alex Morgan', 'Sam Taylor', 'Jamie Lee'][index]}</p><p className="mt-0.5 text-xs text-muted">{['October 2026', 'September 2026', 'August 2026'][index]}</p></div></div></div>
        </article>)}
      </div>
    </section>
  </Page>
}
