import { useState, type FormEvent } from "react"
import { Icon } from "../components/Icon"
import { Photo } from "../components/Photo"
import { stays } from "../data/stays"

const conversations = [
  { name: "Jane Doe", message: "Confirm booking", color: "bg-[#dce9fa] text-winter" },
  { name: "Siri", message: "Hello", color: "bg-[#e7f6ef] text-spring" },
  { name: "Jasmine", message: "Hello", color: "bg-[#fff0e5] text-autumn" },
  { name: "Rose", message: "Thanks so much", color: "bg-[#edf3fb] text-winter" },
  { name: "Jasmine", message: "Is breakfast included?", color: "bg-[#e7f6ef] text-spring" },
]

const monthLabel = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" })

export function HostMessages() {
  const [activeContact, setActiveContact] = useState("Jane Doe")
  const [query, setQuery] = useState("")
  const [draft, setDraft] = useState("")
  const [sentMessages, setSentMessages] = useState<string[]>([])
  const [detailsOpen, setDetailsOpen] = useState(false)
  const month = new Date()
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const calendar = [...Array.from({ length: firstDay }, () => null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1), ...Array.from({ length: 42 - firstDay - daysInMonth }, () => null)]
  const matches = conversations.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase()))
  const stay = stays[0]
  const contactEmail = `${activeContact.toLowerCase().replaceAll(" ", ".")}@gmail.com`
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft.trim()) return
    setSentMessages((items) => [...items, draft.trim()])
    setDraft("")
  }

  return <div className="mx-auto grid min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-line bg-white xl:w-4/5 lg:grid-cols-2">
    <aside aria-label="Guest conversations" className="flex min-h-60 flex-col border-b border-line bg-[#fbfcfe] lg:min-h-0 lg:border-r lg:border-b-0">
      <div className="border-b border-line px-4 py-4"><label className="relative block"><span className="sr-only">Search messages</span><span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"><Icon name="search" size={17} /></span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search guests" className="min-h-10 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-sm placeholder:text-muted focus-visible:outline-none" /></label></div>
      <div className="flex-1 overflow-y-auto p-2">
        {matches.map((contact) => <button key={`${contact.name}-${contact.message}`} type="button" onClick={() => setActiveContact(contact.name)} aria-current={activeContact === contact.name ? "true" : undefined} className={`flex min-h-[66px] w-full items-center gap-3 rounded-xl px-3 text-left transition ${activeContact === contact.name ? "bg-[#eaf1fc]" : "hover:bg-[#f1f5fa]"}`}>
          <span className={`grid size-10 shrink-0 place-items-center rounded-full ${contact.color}`}><Icon name="profile" size={20} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{contact.name}</span><span className="mt-0.5 block truncate text-xs text-muted">{contact.message}</span></span>{contact.message === "Confirm booking" && <span className="size-2 rounded-full bg-spring" />}
        </button>)}
      </div>
    </aside>

    <section aria-label={`Conversation with ${activeContact}`} className="flex min-h-[420px] min-w-0 flex-col lg:min-h-0">
      <button type="button" onClick={() => setDetailsOpen(true)} aria-haspopup="dialog" aria-label={`View ${activeContact}'s details`} className="flex min-h-[76px] w-full items-center gap-3 border-b border-line px-4 text-left transition hover:bg-[#f7faff]"><span className="grid size-11 place-items-center rounded-full bg-[#edf3fb] text-winter"><Icon name="profile" size={22} /></span><span><span className="block font-bold">{activeContact}</span><span className="mt-0.5 block text-xs text-spring">Guest conversation</span></span><span aria-hidden="true" title="View guest details" className="ml-auto grid size-9 place-items-center rounded-full bg-[#edf3fb] text-winter"><Icon name="info" size={18} /></span></button>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-gradient-to-b from-white to-[#f8fbff] p-4">
        <p className="max-w-[82%] self-start rounded-xl rounded-tl-sm border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm">Hello!</p>
        <p className="max-w-[82%] self-end rounded-xl rounded-tr-sm bg-winter px-3.5 py-2.5 text-sm text-white shadow-sm">Hi there</p>
        <p className="max-w-[82%] self-end rounded-xl rounded-tr-sm bg-[#eaf1fc] px-3.5 py-2.5 text-sm text-ink">I want to confirm your booking with us.</p>
        {sentMessages.map((message, index) => <p key={`${message}-${index}`} className="max-w-[82%] self-end rounded-xl rounded-tr-sm bg-winter px-3.5 py-2.5 text-sm text-white shadow-sm">{message}</p>)}
      </div>
      <form onSubmit={send} className="border-t border-line bg-white p-3">
        <label className="sr-only" htmlFor="host-message-draft">Write a message</label><textarea id="host-message-draft" value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} placeholder="What would you like to know?" className="block w-full resize-none rounded-xl border border-line px-3 py-2.5 text-sm placeholder:text-muted focus-visible:outline-none" />
        <button type="submit" className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-winter px-4 text-sm font-bold text-white transition hover:bg-[#34599b]">Send message <Icon name="arrow" size={17} /></button>
      </form>
    </section>

    {detailsOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-[#111c29a6] p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailsOpen(false) }}>
      <section role="dialog" aria-modal="true" aria-labelledby="guest-details-title" className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[20px] bg-white p-4 shadow-[0_24px_70px_#111c2950] sm:p-6">
      <div className="mb-4 flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-[.14em] text-winter">Guest and booking</p><button type="button" onClick={() => setDetailsOpen(false)} aria-label="Close guest details" className="grid size-10 place-items-center rounded-xl text-muted hover:bg-[#edf3fb] hover:text-winter"><Icon name="close" size={19} /></button></div>
      <div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-bold">{activeContact}</h2><a href={`mailto:${contactEmail}`} className="mt-1 block text-sm text-winter underline decoration-winter/40 underline-offset-2">{contactEmail}</a><p className="mt-1 text-xs text-muted">+94 77 123 4567</p><p className="mt-2 inline-flex items-center gap-1.5 text-sm"><span className="text-summer">★★★★★</span><span className="text-muted">Reviews</span></p></div><span className="grid size-16 shrink-0 place-items-center rounded-full bg-[#e5e7eb] text-ink sm:size-20"><Icon name="profile" size={43} /></span></div>
      <div className="mt-5 border-t border-line pt-4"><div className="flex items-center justify-between gap-2"><h3 className="font-bold">Reservations</h3><span className="rounded-full bg-[#e7f6ef] px-2.5 py-1 text-xs font-bold text-spring">Upcoming</span></div>
        <div className="mt-3 flex justify-between gap-2 text-sm"><strong className="font-serif">{stay.name}</strong><span className="text-right text-muted">{stay.location}</span></div>
        <Photo image={stay.img} alt={stay.name} className="mt-2 aspect-[2.1] w-full rounded-xl object-cover" />
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-[#f5f9ff] p-3 text-sm"><ReservationDetail label="Booking ID" value="AV-2048" /><ReservationDetail label="Days" value="4 nights" /><ReservationDetail label="Type" value="Villa" /><ReservationDetail label="Total cost" value={`$${stay.price * 4}`} /><ReservationDetail label="Guests" value="2 guests" /></div>
      </div>
      <div className="mt-5 border-t border-line pt-4"><div className="flex items-center justify-between"><h3 className="font-bold">Reserved days</h3><span className="text-xs font-semibold text-winter">{monthLabel.format(month)}</span></div>
        <div className="mt-3 grid grid-cols-7 gap-1 rounded-xl border border-[#dce6f2] bg-[#f8fbff] p-2 text-center text-[10px] sm:gap-1.5 sm:p-3 sm:text-xs">{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day} className="pb-1 font-bold text-muted">{day}</span>)}{calendar.map((date, index) => <span key={index} className={`grid aspect-square place-items-center rounded-md ${date && date >= 9 && date <= 13 ? "bg-winter font-bold text-white" : "text-ink"}`}>{date}</span>)}</div>
      </div>
      </section>
    </div>}
  </div>
}

function ReservationDetail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[11px] text-muted">{label}</p><p className="mt-0.5 text-xs font-semibold text-ink">{value}</p></div>
}
