export const districts = ['Galle', 'Matara', 'Hambantota'] as const
export const mapAnchors = [
  { id: 'galle-fort', district: 'Galle', x: 142, y: 321, label: 'Galle Fort' },
  { id: 'unawatuna', district: 'Galle', x: 174, y: 354, label: 'Unawatuna' },
  { id: 'hikkaduwa', district: 'Galle', x: 115, y: 280, label: 'Hikkaduwa' },
  { id: 'weligama', district: 'Matara', x: 275, y: 418, label: 'Weligama' },
  { id: 'mirissa', district: 'Matara', x: 332, y: 423, label: 'Mirissa' },
  { id: 'matara', district: 'Matara', x: 410, y: 430, label: 'Matara' },
  { id: 'tangalle', district: 'Hambantota', x: 598, y: 384, label: 'Tangalle' },
  { id: 'hambantota', district: 'Hambantota', x: 755, y: 298, label: 'Hambantota' },
  { id: 'bundala', district: 'Hambantota', x: 820, y: 278, label: 'Bundala' },
]

// The illustrated map uses the same outline for display and local validation.
// Geographic coordinates and authoritative district boundaries are needed on the server.
const outline = [
  [74,162],[105,107],[169,73],[221,89],[270,53],[327,73],[381,63],[424,113],[466,93],[521,122],[554,96],[596,123],[639,87],[680,106],[733,70],[779,83],[817,54],[883,87],[923,149],[955,161],[926,238],[878,270],[847,293],[812,307],[772,309],[731,345],[692,350],[651,365],[610,412],[565,393],[530,416],[478,414],[437,440],[395,448],[357,458],[324,459],[305,438],[255,434],[239,410],[208,399],[184,365],[155,361],[130,315],[92,285],[87,249],[62,212],
]
export const provincePath = 'M' + outline.map(([x, y]) => `${x} ${y}`).join(' ') + 'Z'

export function inMappedProvince(x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false
  let inside = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, yi] = outline[i], [xj, yj] = outline[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function nearestDistrict(x: number, y: number) {
  return [...mapAnchors].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]?.district
}
export const allowedDistrict = (district: string): district is (typeof districts)[number] => districts.some((entry) => entry === district)
