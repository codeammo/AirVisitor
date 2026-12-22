import { useState } from "react"
import { stays } from "../data/stays"
import { Brand } from "../components/Brand"
import { Photo } from "../components/Photo"
import { Icon } from "../components/Icon"
import { HostMessages } from "./HostMessages"
import { propertyTypes, propertyTypeAccents } from "../data/propertyTypes"
import { EditListingScreen } from "./EditListingScreen"

const sections = [
  { label: "My Listings", icon: "camera" as const },
  { label: "Calendar", icon: "calendar" as const },
  { label: "Messages", icon: "mail" as const },
]

const emptyAddress = { district: "", mapsLink: "" }
const emptyListingDetails = { title: "", description: "", image: "", imageName: "" }
type ListingDraft = { propertyType: string; address: typeof emptyAddress; details: typeof emptyListingDetails }
const southernDistricts = ["Galle", "Matara", "Hambantota"]

export function HostDashboard() {
  const [active, setActive] = useState("My Listings")
  const [createOpen, setCreateOpen] = useState(false)
  const [editingStay, setEditingStay] = useState<(typeof stays)[number] | null>(null)
  const [listingStep, setListingStep] = useState(1)
  const [propertyType, setPropertyType] = useState("")
  const [address, setAddress] = useState(emptyAddress)
  const [listingDetails, setListingDetails] = useState(emptyListingDetails)
  const [draftSaved, setDraftSaved] = useState(false)
  const [drafts, setDrafts] = useState<ListingDraft[]>([])
  const [draftsView, setDraftsView] = useState(false)
  const [draftIndex, setDraftIndex] = useState<number | null>(null)
  const [imageError, setImageError] = useState("")
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const openNewListing = () => {
    setListingStep(1); setPropertyType(""); setAddress(emptyAddress); setListingDetails(emptyListingDetails)
    setDraftIndex(null); setDraftSaved(false); setImageError(""); setCreateOpen(true)
  }
  const openDraft = (index: number) => {
    const draft = drafts[index]
    setPropertyType(draft.propertyType); setAddress(draft.address); setListingDetails(draft.details)
    setDraftIndex(index); setListingStep(3); setDraftSaved(false); setImageError(""); setCreateOpen(true)
  }
  const saveDraft = () => {
    const draft = { propertyType, address, details: listingDetails }
    setDrafts((current) => draftIndex === null ? [...current, draft] : current.map((item, index) => index === draftIndex ? draft : item))
    setDraftSaved(true); setCreateOpen(false); setDraftsView(true)
  }
  const currentMonth = new Date()
  const monthTitle = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(currentMonth)
  const monthDays = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate()
  const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay()
  const calendarCells = [...Array.from({ length: monthStart }, () => null), ...Array.from({ length: monthDays }, (_, index) => index + 1), ...Array.from({ length: 42 - monthStart - monthDays }, () => null)]
  return <main className="flex h-screen flex-1 flex-col overflow-y-auto overflow-x-hidden bg-[#f8fafc] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between border-b border-line bg-white px-5 sm:px-8 lg:px-10">
      <Brand header />
      <button type="button" aria-label="Host profile: John Doe" className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-[#f3f7fd]"><span className="grid size-10 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#dce9fa] to-[#a9c3e9] text-winter"><Icon name="profile" size={22} /></span><span className="hidden text-sm font-bold sm:block">John Doe</span></button>
    </header>
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
    <aside aria-label="Host dashboard navigation" className={`shrink-0 border-b border-line bg-white p-4 transition-[width] duration-200 lg:min-h-[calc(100dvh-76px)] lg:border-r lg:border-b-0 lg:p-5 ${sidebarCollapsed ? "lg:w-20" : "lg:w-60"}`}>
      <div className={`mb-4 flex ${sidebarCollapsed ? "justify-center" : "justify-end"}`}>
        <button type="button" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!sidebarCollapsed} onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} className="grid size-10 place-items-center rounded-xl text-winter transition hover:bg-[#edf3fb]">
          <span className={sidebarCollapsed ? "" : "rotate-180"}><Icon name="chevron" size={19} /></span>
        </button>
      </div>
      <nav className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-3">
        {sections.map(({ label, icon }) => <button key={label} type="button" title={sidebarCollapsed ? label : undefined} onClick={() => { setActive(label); setEditingStay(null); setDraftsView(false) }} aria-current={active === label ? "page" : undefined} className={`flex min-h-11 items-center rounded-xl text-sm font-semibold transition ${sidebarCollapsed ? "justify-center px-2" : "gap-2 px-3 text-left"} ${active === label ? "bg-winter text-white shadow-sm" : "text-ink hover:bg-[#edf3fb]"}`}><Icon name={icon} size={17} />{!sidebarCollapsed && <span>{label}</span>}</button>)}
      </nav>
    </aside>
    <section className="flex min-h-0 min-w-0 flex-1 flex-col p-4 sm:p-6 lg:p-8" aria-labelledby="dashboard-section-title">
      {editingStay ? <EditListingScreen stay={editingStay} onClose={() => setEditingStay(null)} /> : <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[.16em] text-winter">Air Visitor for hosts</p><h1 id="page-title" tabIndex={-1} className="mt-1 text-2xl font-bold tracking-[-.05em] sm:text-3xl">{active === "My Listings" && draftsView ? "Drafts" : active}</h1><p id="dashboard-section-title" className="mt-1 text-sm text-muted">{active === "My Listings" ? draftsView ? "Continue working on your listing drafts." : "Manage your stays and keep your details up to date." : active === "Calendar" ? "Keep track of your hosting calendar." : "Stay in touch with your guests."}</p></div>
        <div className="flex items-center gap-3">
          {active === "My Listings" && <><button type="button" onClick={() => setDraftsView(!draftsView)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold text-winter transition hover:bg-[#eff5ff]">{draftsView ? "My Listings" : "Drafts"}</button><button type="button" onClick={openNewListing} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-winter px-4 text-sm font-bold text-white transition hover:bg-[#34599b]"><Icon name="plus" size={17} />Create New Listing</button></>}
        </div>
      </div>
          {active === "My Listings" && draftsView && drafts.length > 0 && <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{drafts.map((draft, index) => <article key={index} className="overflow-hidden rounded-xl border border-line bg-white shadow-sm"><img src={draft.details.image} alt={draft.details.title} className="aspect-[1.68] w-full object-cover" /><div className="p-4"><h3 className="font-bold">{draft.details.title}</h3><p className="mt-1 text-sm text-muted">{draft.propertyType} · {draft.address.district}</p><button type="button" onClick={() => openDraft(index)} className="mt-4 min-h-10 w-full rounded-xl border border-line text-sm font-bold text-winter hover:bg-[#eff5ff]">Continue editing</button></div></article>)}</div>}
          {active === "My Listings" && draftsView && drafts.length === 0 && <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center"><h2 className="text-lg font-bold">No drafts yet</h2><p className="mt-2 text-sm text-muted">Drafts you save while creating a listing will appear here.</p></div>}
          {active === "My Listings" && !draftsView && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stays.slice(0, 6).map((stay, index) => <article key={stay.id} className="overflow-hidden rounded-xl border border-line bg-white shadow-[0_3px_12px_#202c4a09]">
              <Photo image={stay.img} alt={stay.name} className="aspect-[1.68] w-full object-cover" />
              <div className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="line-clamp-2 min-h-12 text-base font-bold">{stay.name}</h3><span className="shrink-0 rounded-full bg-[#e7f6ef] px-2.5 py-1 text-xs font-bold text-[#258452]">{index < 3 ? "Active" : "Draft"}</span></div>
                <div className="mt-1 flex items-center justify-between text-sm"><span className="text-muted">{index + 4} reviews</span><span className="font-bold text-autumn">${stay.price}<span className="font-normal text-muted"> / night</span></span></div>
                <button type="button" onClick={() => setEditingStay(stay)} className="mt-4 min-h-10 w-full rounded-xl border border-line text-sm font-bold text-winter transition hover:bg-[#eff5ff]">Edit listing</button>
              </div>
            </article>)}
          </div>}
          {active === "Calendar" && <div className="flex flex-1 flex-col rounded-2xl border border-[#dce6f2] bg-[#f5f9ff] p-4 sm:p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">{monthTitle}</h2><span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-winter">Availability overview</span></div><div className="mt-4 grid min-h-[calc(100dvh-220px)] flex-1 grid-cols-7 grid-rows-[auto_repeat(6,minmax(0,1fr))] gap-2 text-center text-xs text-muted">{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day} className="py-2 font-bold">{day}</span>)}{calendarCells.map((date, index) => <span key={index} className={`flex min-h-12 items-start justify-center rounded-xl p-2 text-sm sm:justify-start ${date && date % 5 === 0 ? "bg-winter font-bold text-white" : "bg-white text-ink"}`}>{date}</span>)}</div><p className="mt-3 text-sm text-muted"><span className="mr-2 inline-block size-2.5 rounded-full bg-winter" />Booked dates</p></div>}
          {active === "Messages" && <HostMessages />}
      </>}
      </section>
    </div>
    {createOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-[#111c29a6] p-2" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false) }}>
        <section role="dialog" aria-modal="true" aria-labelledby="new-listing-dialog-title" className="flex h-[95vh] w-[95vw] max-w-none flex-col overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_24px_70px_#111c2950]">
          <div className="shrink-0 border-b border-line bg-gradient-to-r from-[#f2f7ff] via-white to-[#f3faf6] px-5 py-4 sm:px-8 sm:py-5">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-winter">Step {listingStep} of 3</p><h2 id="new-listing-dialog-title" className="mt-1 text-xl font-bold sm:text-2xl">Create New Listing</h2></div><button type="button" onClick={() => setCreateOpen(false)} aria-label="Close dialog" className="grid size-10 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-[#edf3fb] hover:text-winter"><Icon name="close" size={19} /></button></div>
            <div aria-label={`Step ${listingStep} of 3`} className="mt-4 flex gap-2">{[1, 2, 3].map((step) => <span key={step} className={`h-1.5 flex-1 rounded-full ${listingStep >= step ? "bg-winter" : "bg-[#dce6f2]"}`} />)}</div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
            {listingStep === 1 && <div className="mx-auto max-w-6xl"><div className="mb-6 text-center"><h3 className="text-2xl font-bold tracking-[-.04em] sm:text-3xl">What type of place are you listing?</h3><p className="mt-2 text-sm text-muted">Choose the option that best describes your property.</p></div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">{propertyTypes.map((type, index) => <button key={type} type="button" aria-pressed={propertyType === type} onClick={() => setPropertyType(type)} className={`overflow-hidden rounded-xl border bg-white text-left transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_#25334a18] ${propertyType === type ? "border-winter ring-2 ring-winter/20 shadow-md" : "border-line shadow-[0_3px_12px_#25334a0c]"}`}>
                <span role="img" aria-label={`${type} photo placeholder`} className={`grid aspect-[1.2] place-items-center bg-gradient-to-br ${propertyTypeAccents[index]} text-white`}><span className="grid size-11 place-items-center rounded-xl bg-white/25 backdrop-blur-sm"><Icon name="camera" size={23} /></span></span>
                <span className="block px-3 py-3 text-center text-sm font-bold text-ink">{type}</span>
              </button>)}</div>
            </div>}
            {listingStep === 2 && <form id="listing-address-form" onSubmit={(event) => { event.preventDefault(); setListingStep(3) }} className="mx-auto max-w-3xl">
              <div className="mb-6"><span className="mb-3 inline-grid size-12 place-items-center rounded-xl bg-[#edf3fb] text-winter"><Icon name="pin" size={24} /></span><h3 className="text-2xl font-bold tracking-[-.04em] sm:text-3xl">Where is your place located?</h3><p className="mt-2 text-sm text-muted">Select the district and paste your listing’s Google Maps link.</p></div>
              <div className="grid gap-4 rounded-2xl border border-line bg-[#f8fafc] p-4 sm:grid-cols-2 sm:p-6">
                <label className="text-sm font-bold sm:col-span-2">District<select required value={address.district} onChange={(event) => setAddress({ ...address, district: event.target.value })} className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-white px-3 font-normal"><option value="">Select district</option>{southernDistricts.map((district) => <option key={district} value={district}>{district}</option>)}</select></label>
                <label className="text-sm font-bold sm:col-span-2">Google Maps location link<input required type="url" value={address.mapsLink} onChange={(event) => setAddress({ ...address, mapsLink: event.target.value })} placeholder="Paste your Google Maps link" className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-white px-3 font-normal" /><span className="mt-2 block text-xs font-normal text-muted">Open your place in Google Maps, select Share, and copy the link.</span></label>
              </div>
            </form>}
            {listingStep === 3 && <form id="listing-details-form" onSubmit={(event) => { event.preventDefault(); if (!listingDetails.image) { setImageError("Choose a main image to continue."); return } saveDraft() }} onChange={() => setDraftSaved(false)} className="mx-auto max-w-3xl">
              <div className="mb-6"><span className="mb-3 inline-grid size-12 place-items-center rounded-xl bg-[#edf3fb] text-winter"><Icon name="camera" size={24} /></span><h3 className="text-2xl font-bold tracking-[-.04em] sm:text-3xl">Introduce your place</h3><p className="mt-2 text-sm text-muted">Choose a main photo and tell guests what makes your listing special.</p></div>
              <div className="space-y-5 rounded-2xl border border-line bg-[#f8fafc] p-4 sm:p-6">
                <div><label htmlFor="listing-main-image" className="text-sm font-bold">Main image</label>
                  {listingDetails.image && <img src={listingDetails.image} alt="Main listing preview" className="mt-2 aspect-[2.2] w-full rounded-xl border border-line object-cover" />}
                  <label htmlFor="listing-main-image" className="mt-2 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-winter/60 bg-[#edf3fb] px-4 py-4 text-sm font-semibold text-winter"><Icon name="camera" size={23} />{listingDetails.image ? "Change image" : "Choose an image"}</label>
                  <input id="listing-main-image" type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (!file.type.startsWith("image/")) { setImageError("Please choose an image file."); return } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") { setListingDetails((details) => ({ ...details, image: reader.result as string, imageName: file.name })); setImageError(""); setDraftSaved(false) } }; reader.onerror = () => setImageError("The image could not be read. Please try another file."); reader.readAsDataURL(file) }} />
                  {listingDetails.imageName && <p className="mt-2 text-xs text-muted">{listingDetails.imageName}</p>}{imageError && <p role="alert" className="mt-2 text-sm text-autumn">{imageError}</p>}
                </div>
                <label className="block text-sm font-bold">Listing title<input required value={listingDetails.title} onChange={(event) => setListingDetails({ ...listingDetails, title: event.target.value })} placeholder="e.g. Ocean View Villa in Galle" className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-white px-3 font-normal" /></label>
                <label className="block text-sm font-bold">Description<textarea required rows={5} value={listingDetails.description} onChange={(event) => setListingDetails({ ...listingDetails, description: event.target.value })} placeholder="Describe the space, its surroundings and what guests can expect." className="mt-2 block w-full resize-y rounded-xl border border-line bg-white px-3 py-3 font-normal leading-6" /></label>
              </div>
              {draftSaved && <p role="status" className="mt-4 rounded-xl bg-[#e7f6ef] px-4 py-3 text-sm font-semibold text-[#258452]">Listing draft saved for this session.</p>}
            </form>}
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-white px-5 py-4 sm:px-8">
            {listingStep > 1 ? <button type="button" onClick={() => setListingStep(listingStep - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-winter transition hover:bg-[#eff5ff]"><span className="rotate-180"><Icon name="arrow" size={17} /></span>Previous step</button> : <span className="text-sm text-muted">{propertyType ? `Selected: ${propertyType}` : "Select a property type to continue"}</span>}
            {listingStep === 1 && <button type="button" disabled={!propertyType} onClick={() => setListingStep(2)} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-xl bg-winter px-5 text-sm font-bold text-white transition hover:bg-[#34599b] disabled:cursor-not-allowed disabled:opacity-45">Next step <Icon name="arrow" size={17} /></button>}
            {listingStep === 2 && <button type="submit" form="listing-address-form" className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-xl bg-winter px-5 text-sm font-bold text-white transition hover:bg-[#34599b]">Next step <Icon name="arrow" size={17} /></button>}
            {listingStep === 3 && <button type="submit" form="listing-details-form" className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-xl bg-winter px-5 text-sm font-bold text-white transition hover:bg-[#34599b]">Save draft</button>}
          </div>
        </section>
    </div>}
  </main>
}
