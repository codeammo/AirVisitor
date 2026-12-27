import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { PageHeading, textLink } from './auth-pages'
import { Icon } from './ui'

export const panel = 'min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6'
export const primaryLink = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-on-accent underline-offset-4 hover:no-underline hover:brightness-95'
export const actions = 'flex flex-wrap items-center gap-2'
export const detailText = 'text-sm leading-relaxed text-muted'
export const sectionTitle = 'text-lg font-bold tracking-tight sm:text-xl'
export const timestamp = (value: number) => new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(value)
export function MessageTime({ value, outgoing = false }: { value: number; outgoing?: boolean }) {
  const date = new Date(value)
  const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(date)
  return <time dateTime={date.toISOString()} className={`mt-1 block text-[11px] leading-tight font-normal opacity-75 ${outgoing ? 'text-right' : 'text-left'}`}>{day}, {time}</time>
}
export const formValue = (form: FormData, name: string) => String(form.get(name) ?? '').trim()

export function TravelerPage({ title, description, eyebrow = 'Traveler workspace', back, headerActions, children }: { title: string; description: string; eyebrow?: string; back?: { to: string; label: string }; headerActions?: ReactNode; children?: ReactNode }) {
  return <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 py-6 sm:px-9 lg:px-12 lg:py-10">
    {back && <Link className={`${textLink} mb-3 gap-2`} to={back.to}><Icon name="back" className="size-4" /> {back.label}</Link>}
    <div className="flex flex-wrap items-start justify-between gap-x-4"><PageHeading title={title} eyebrow={eyebrow}>{description}</PageHeading>{headerActions}</div>
    {children}
  </main>
}

export function TextArea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea rows={4} maxLength={1000} className={`block w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm placeholder:text-muted ${className}`} {...props} />
}
