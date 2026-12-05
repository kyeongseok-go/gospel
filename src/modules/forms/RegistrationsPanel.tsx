import { useMemo, useState } from 'react'
import { adminUpdateRegistration, errorMessage, reissueEditLink } from './api'
import { ExportButtons } from './ExportButtons'
import { buildEditUrl } from './links'
import { bulkTargets, DEFAULT_FILTER, filterRegistrations, toggleId, type BulkAction, type RegistrationFilter } from './registrationFilter'
import { BulkBar, RegistrationFilters } from './RegistrationFilters'
import { RegistrationsTable, type RowManage } from './RegistrationsTable'
import type { Answers, District, EventRow, RegistrationRow, RegistrationStatus } from './types'

interface RegistrationsPanelProps {
  event: EventRow
  rows: readonly RegistrationRow[]
  districts: readonly Pick<District, 'id' | 'name'>[]
  canManage: boolean
  /** 저장 뒤 표를 다시 불러온다. */
  onChanged: () => Promise<void>
}

const BULK_PATCH: Record<BulkAction, { paid?: boolean; status?: RegistrationStatus }> = {
  markPaid: { paid: true },
  cancel: { status: 'cancelled' },
}
const BULK_DONE_TEXT: Record<BulkAction, string> = { markPaid: '회비 냈음으로 바꿨어요', cancel: '신청을 취소했어요' }

/** 신청 표 + 필터 + 일괄 처리 + 행 수정 + 수정 링크 재발급 + 내보내기. */
export function RegistrationsPanel({ event, rows, districts, canManage, onChanged }: RegistrationsPanelProps) {
  const [filter, setFilter] = useState<RegistrationFilter>(DEFAULT_FILTER)
  const [selected, setSelected] = useState<string[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [openEditId, setOpenEditId] = useState<string | null>(null)
  const [openLinkId, setOpenLinkId] = useState<string | null>(null)
  const [links, setLinks] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const visible = useMemo(() => filterRegistrations(rows, filter), [rows, filter])

  async function patchOne(row: RegistrationRow, patch: Parameters<typeof adminUpdateRegistration>[1], done?: () => void) {
    setBusyId(row.id)
    setError(null)
    setNotice(null)
    try {
      await adminUpdateRegistration(row.id, patch)
      done?.()
      await onChanged()
    } catch (err) {
      setError(`${row.name}: ${errorMessage(err)}`)
    } finally {
      setBusyId(null)
    }
  }

  async function reissue(row: RegistrationRow) {
    setBusyId(row.id)
    setError(null)
    setNotice(null)
    try {
      const token = await reissueEditLink(row.id)
      setLinks((prev) => ({ ...prev, [row.id]: buildEditUrl(window.location, token) }))
    } catch (err) {
      setError(`${row.name}: ${errorMessage(err)}`)
    } finally {
      setBusyId(null)
    }
  }

  async function runBulk(action: BulkAction) {
    const ids = bulkTargets(rows, selected, action)
    if (ids.length === 0) {
      setNotice('바꿀 신청이 없어요. 이미 처리된 행이에요')
      return
    }
    setBulkBusy(true)
    setError(null)
    setNotice(null)
    const failed: string[] = []
    for (const id of ids) {
      try {
        await adminUpdateRegistration(id, BULK_PATCH[action])
      } catch (err) {
        failed.push(`${rows.find((r) => r.id === id)?.name ?? id}(${errorMessage(err)})`)
      }
    }
    setBulkBusy(false)
    setSelected([])
    if (failed.length > 0) setError(`일부는 못 바꿨어요: ${failed.join(', ')}`)
    else setNotice(`${ids.length}명 ${BULK_DONE_TEXT[action]}`)
    await onChanged()
  }

  const manage: RowManage | undefined = canManage
    ? {
        selected,
        busyId,
        openEditId,
        openLinkId,
        links,
        onToggle: (id) => setSelected((prev) => toggleId(prev, id)),
        onToggleAll: () => {
          const ids = visible.map((r) => r.id)
          setSelected((prev) => (ids.every((id) => prev.includes(id)) ? prev.filter((id) => !ids.includes(id)) : [...new Set([...prev, ...ids])]))
        },
        onStatus: (row, status) => void patchOne(row, { status }),
        onPaid: (row, paid) => void patchOne(row, { paid }),
        onSaveAnswers: (row: RegistrationRow, answers: Answers) => void patchOne(row, { answers }, () => setOpenEditId(null)),
        onOpenEdit: setOpenEditId,
        onOpenLink: setOpenLinkId,
        onLinkPerson: (row, personId) => void patchOne(row, { personId }, () => setOpenLinkId(null)),
        onReissue: (row) => void reissue(row),
        onDismissLink: (id) => setLinks(({ [id]: _gone, ...rest }) => rest),
      }
    : undefined

  return (
    <section aria-labelledby="registrations-heading">
      <h2 id="registrations-heading" className="section-title">
        신청자
      </h2>
      {rows.length === 0 ? (
        <p className="muted">아직 신청한 사람이 없어요.</p>
      ) : (
        <>
          <RegistrationFilters filter={filter} districts={districts} onChange={setFilter} />
          <p className="muted">
            {visible.length}명 보이는 중 (전체 {rows.length}명)
          </p>
          {canManage && <BulkBar selectedCount={selected.length} busy={bulkBusy} onRun={(action) => void runBulk(action)} />}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="ok-text">
              {notice}
            </p>
          )}
          <RegistrationsTable rows={visible} questions={event.questions} manage={manage} />
          <ExportButtons event={event} rows={visible} />
        </>
      )}
    </section>
  )
}
