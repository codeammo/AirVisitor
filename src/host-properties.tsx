import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { TravelerPage, panel } from './traveler-shell'
import { Button, EmptyState, Field, Icon, Input, LoadingState, selectStyle } from './ui'

type PropertyDetails = {
  id: number; name: string; propertyType: string; address: string; addressExtra: string; town: string
  district: string; postalCode: string; latitude: number | null; longitude: number | null
}
type PropertyForm = Omit<PropertyDetails, 'id' | 'latitude' | 'longitude'> & { latitude: string; longitude: string }
const empty: PropertyForm = { name: '', propertyType: 'VILLA', address: '', addressExtra: '', town: '', district: '', postalCode: '', latitude: '', longitude: '' }
const types = ['VILLA', 'COTTAGE', 'APARTMENT', 'GUESTHOUSE', 'HOUSE', 'LODGE', 'OTHER']
const districts = ['GALLE', 'MATARA', 'HAMBANTOTA']
const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase()

function formFor(property?: PropertyDetails): PropertyForm {
  if (!property) return { ...empty }
  return { name: property.name, propertyType: property.propertyType, address: property.address, addressExtra: property.addressExtra,
    town: property.town, district: property.district, postalCode: property.postalCode,
    latitude: property.latitude?.toString() ?? '', longitude: property.longitude?.toString() ?? '' }
}

function PropertyEditor({ property, onSaved, onCancel }: { property?: PropertyDetails; onSaved: (property: PropertyDetails) => void; onCancel: () => void }) {
  const [form, setForm] = useState(() => formFor(property))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const change = (key: keyof PropertyForm, value: string) => { setForm((current) => ({ ...current, [key]: value })); setError('') }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (Boolean(form.latitude.trim()) !== Boolean(form.longitude.trim())) { setError('Enter both coordinates or leave both blank.'); return }
    setSaving(true)
    try {
      const response = await fetch(`/api/properties${property ? `/${property.id}` : ''}`, {
        method: property ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(form),
      })
      const result = await response.json() as { property?: PropertyDetails; error?: string }
      if (!response.ok || !result.property) {
        setError(response.status === 401 || response.status === 403 ? 'Switch to your verified Host account and try again.' : response.status === 400 ? 'Check the property details and try again.' : 'The property could not be saved. Please try again.')
        return
      }
      onSaved(result.property)
    } catch { setError('The property could not be saved. Check your connection and try again.') }
    finally { setSaving(false) }
  }
  const field = (key: keyof PropertyForm, title: string, maxLength: number, required = false) => <Field id={`property-${key}`} label={title}>
    <Input id={`property-${key}`} value={form[key]} maxLength={maxLength} required={required} onChange={(event) => change(key, event.target.value)} />
  </Field>
  return <form className={`${panel} max-w-3xl space-y-5`} onSubmit={(event) => void submit(event)}>
    <h2 className="text-xl font-semibold text-accent">{property ? 'Edit property' : 'Add a property'}</h2>
    {field('name', 'Property name', 160, true)}
    <Field id="property-type" label="Property type"><select id="property-type" className={`${selectStyle} w-full`} value={form.propertyType} onChange={(event) => change('propertyType', event.target.value)}>{types.map((type) => <option key={type} value={type}>{label(type)}</option>)}</select></Field>
    {field('address', 'Street address', 190, true)}
    {field('addressExtra', 'Address line 2 (optional)', 190)}
    <div className="grid gap-4 sm:grid-cols-2">
      {field('town', 'Town', 100, true)}
      <Field id="property-district" label="District"><select id="property-district" required className={`${selectStyle} w-full`} value={form.district} onChange={(event) => change('district', event.target.value)}><option value="">Select district</option>{districts.map((district) => <option key={district} value={district}>{label(district)}</option>)}</select></Field>
    </div>
    {field('postalCode', 'Postal code (optional)', 24)}
    <div className="grid gap-4 sm:grid-cols-2">{field('latitude', 'Latitude (optional)', 20)}{field('longitude', 'Longitude (optional)', 20)}</div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save property'}</Button><Button variant="secondary" onClick={onCancel}>Cancel</Button></div>
  </form>
}

export function HostProperties() {
  const [params, setParams] = useSearchParams()
  const edit = params.get('edit')
  const [properties, setProperties] = useState<PropertyDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError('')
    fetch('/api/properties', { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Properties unavailable')
        return response.json() as Promise<{ properties: PropertyDetails[] }>
      })
      .then((result) => { if (!controller.signal.aborted) setProperties(result.properties) })
      .catch(() => { if (!controller.signal.aborted) setError('Couldn’t load your properties. Check your connection or switch to verified Host mode.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [reload])
  function closeEditor() { setParams({}) }
  function saved(property: PropertyDetails) {
    setProperties((current) => [...current.filter((item) => item.id !== property.id), property].sort((a, b) => a.name.localeCompare(b.name)))
    setNotice('Property saved.'); closeEditor()
  }
  const selected = edit && edit !== 'new' ? properties.find((property) => String(property.id) === edit) : undefined
  return <TravelerPage title="Properties" eyebrow="Host workspace" description="Manage the property details used for your accommodation listings.">
    {notice && <p role="status" className="mb-4 text-sm text-accent">{notice}</p>}
    {loading ? <LoadingState>Loading properties…</LoadingState> : error ? <div className="space-y-3"><p role="alert" className="text-sm text-muted">{error}</p><Button variant="secondary" onClick={() => setReload((value) => value + 1)}>Try again</Button></div> : edit ?
      edit === 'new' || selected ? <PropertyEditor key={edit} property={selected} onSaved={saved} onCancel={closeEditor} /> : <div className="space-y-3"><p role="alert">Property not found.</p><Button variant="secondary" onClick={closeEditor}>Back to properties</Button></div>
      : <><div className="mb-5"><Button onClick={() => { setNotice(''); setParams({ edit: 'new' }) }}>Add property <Icon name="arrow" className="size-4" /></Button></div>
        {properties.length ? <div className="grid gap-4 md:grid-cols-2">{properties.map((property) => <article key={property.id} className={panel}>
          <h2 className="text-lg font-semibold text-ink">{property.name}</h2>
          <p className="mt-1 text-sm text-muted">{label(property.propertyType)} · {property.town}, {label(property.district)}</p>
          <p className="mt-2 text-sm text-muted">{property.address}</p>
          <Link className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent" to={`?edit=${property.id}`} onClick={() => setNotice('')}><Icon name="pencil" className="size-4" /> Edit property</Link>
        </article>)}</div> : <EmptyState title="No properties yet">Add a property to save its details in your Host account.</EmptyState>}</>}
  </TravelerPage>
}
