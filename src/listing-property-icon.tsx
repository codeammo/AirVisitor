const drawings: Record<string, React.ReactNode> = {
  Villa: <><path d="m4 23 12-10 12 10M7 21v17h19V21M12 38V27h7v11M27 18l8-7 9 8M29 18v20h12V20M33 25h5v6h-5z" /><path d="M3 40h42" /></>,
  Cottage: <><path d="m4 23 20-14 20 14M9 21v18h30V21M19 39V27h9v12M32 15V9h5v10M12 26h5v6h-5z" /><path d="M4 40h40" /></>,
  Apartment: <><path d="M10 40V8h27v32M5 40h38M16 14h5v5h-5zM26 14h5v5h-5zM16 24h5v5h-5zM26 24h5v5h-5zM21 40v-7h6v7" /></>,
  Guesthouse: <><path d="m4 22 20-14 20 14M9 20v20h30V20M17 40V28h8v12M29 24h6v7h-6zM13 22h7v4h-7zM4 41h40" /></>,
  House: <><path d="m4 23 20-16 20 16M9 20v20h30V20M19 40V27h10v13M12 23h5v5h-5zM32 23h5v5h-5zM4 41h40" /></>,
  Lodge: <><path d="m4 24 20-17 20 17M10 21v19h28V21M10 27h28M10 33h28M20 40V27h8v13M4 41h40" /></>,
  Other: <><rect x="7" y="9" width="14" height="14" rx="3" /><rect x="27" y="9" width="14" height="14" rx="3" /><rect x="7" y="28" width="14" height="14" rx="3" /><rect x="27" y="28" width="14" height="14" rx="3" /></>,
}

export default function ListingPropertyIcon({ type }: { type: string }) {
  return <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-12">{drawings[type] ?? drawings.Other}</svg>
}
