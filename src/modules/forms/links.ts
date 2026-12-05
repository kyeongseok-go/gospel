// HashRouter 주소는 늘 `<출처><경로>#/…` 이다. 하위 경로(GitHub Pages)에 올려도 그대로 맞다.
export interface LocationLike {
  origin: string
  pathname: string
}

export interface EventLinks {
  register: string
  summary: string
}

function base(loc: LocationLike): string {
  return `${loc.origin}${loc.pathname}`
}

export function buildEventLinks(loc: LocationLike, eventId: string): EventLinks {
  return { register: `${base(loc)}#/e/${eventId}`, summary: `${base(loc)}#/s/${eventId}` }
}

export function buildEditUrl(loc: LocationLike, token: string): string {
  return `${base(loc)}#/r/${token}`
}

export function buildAdminUrl(loc: LocationLike, eventId: string, unitId: string): string {
  return `${base(loc)}#/admin/events/${eventId}?unit=${unitId}`
}
