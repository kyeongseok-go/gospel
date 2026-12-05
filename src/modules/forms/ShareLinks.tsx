import { CopyButton } from './CopyButton'
import { buildAdminUrl, buildEventLinks } from './links'

interface ShareLinksProps {
  eventId: string
  unitId: string
}

export function ShareLinks({ eventId, unitId }: ShareLinksProps) {
  const links = buildEventLinks(window.location, eventId)
  const entries = [
    { id: 'share-register', label: '신청 링크 (단톡방에 올리세요)', url: links.register },
    { id: 'share-summary', label: '현황판 링크 (이름 없이 인원만 보여요)', url: links.summary },
    { id: 'share-admin', label: '관리 링크 (운영진만)', url: buildAdminUrl(window.location, eventId, unitId) },
  ]
  return (
    <section aria-labelledby="share-heading">
      <h2 id="share-heading" className="section-title">
        공유 링크
      </h2>
      {entries.map((entry) => (
        <div className="field" key={entry.id}>
          <label htmlFor={entry.id}>{entry.label}</label>
          <input id={entry.id} readOnly value={entry.url} onFocus={(e) => e.currentTarget.select()} />
          <div className="inline-actions">
            <CopyButton text={entry.url} />
          </div>
        </div>
      ))}
    </section>
  )
}
