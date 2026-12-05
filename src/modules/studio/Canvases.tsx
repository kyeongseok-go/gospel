// 이미지로 뽑히는 원본 캔버스(폭 1080px). 색은 studio.css 의 --std-* 로 고정해 다크 모드와 무관하게 같은 그림이 나온다.
import { forwardRef, type ReactNode } from 'react'
import type { StudioData } from './data'
import { buildPoster } from './poster'
import { toDistrictRows, toOptionGroups } from '../forms/summary'
import { findTemplate } from './templates'
import { balanceColumns } from './columns'
import { formatDateLabel } from '../attendance/texts'

interface FrameProps {
  kicker: string
  title: string
  stamp: string
  children: ReactNode
}

function Frame({ kicker, title, stamp, children }: FrameProps) {
  return (
    <>
      <header className="std-head">
        <p className="std-kicker">{kicker}</p>
        <h2 className="std-title">{title}</h2>
      </header>
      <div className="std-body">{children}</div>
      <footer className="std-foot">
        <span>{stamp}</span>
        <span>가스펠</span>
      </footer>
    </>
  )
}

const COLUMN_COUNT = 2

function Columns<T>({ items, weight, children }: { items: readonly T[]; weight: (item: T) => number; children: (item: T) => ReactNode }) {
  return (
    <div className="std-columns">
      {balanceColumns(items, COLUMN_COUNT, weight).map((column, i) => (
        <div key={i} className="std-column">
          {column.map(children)}
        </div>
      ))}
    </div>
  )
}

function Registrants({ data, stamp }: { data: Extract<StudioData, { kind: 'registrants' }>; stamp: string }) {
  const registered = data.groups.reduce((n, g) => n + g.registered, 0)
  const waitlist = data.groups.reduce((n, g) => n + g.waitlist, 0)
  return (
    <Frame kicker="신청자 명단" title={data.event.title} stamp={stamp}>
      <p className="std-lead">
        신청 <strong>{registered}</strong>명{waitlist > 0 && <> · 대기 {waitlist}명</>}
      </p>
      {data.groups.length === 0 && <p className="std-empty">아직 신청한 사람이 없어요.</p>}
      <Columns items={data.groups} weight={(g) => g.members.length + 3}>
        {(group) => (
          <section key={group.districtId} className="std-block">
            <h3>
              {group.name} <span>{group.registered + group.waitlist}명</span>
            </h3>
            <ul>
              {group.members.map((m, i) => (
                <li key={`${m.name}-${i}`} className={m.status === 'waitlist' ? 'std-wait' : undefined}>
                  {m.name}
                  {m.status === 'waitlist' && <em>대기</em>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </Columns>
    </Frame>
  )
}

// 표는 table 요소 대신 격자 div 로 그린다. 이미지로 뽑을 때 표 셀 높이가 어긋나 줄이 겹치는 일이 있었다.
function Row({ cols, kind, children }: { cols: string; kind?: 'head' | 'foot'; children: ReactNode }) {
  return (
    <div role="row" className={`std-row${kind ? ` std-row-${kind}` : ''}`} style={{ gridTemplateColumns: cols }}>
      {children}
    </div>
  )
}

const Cell = ({ num, children, span }: { num?: boolean; children?: ReactNode; span?: number }) => (
  <div role="cell" className={num ? 'std-cell num' : 'std-cell'} style={span ? { gridColumn: `span ${span}` } : undefined}>
    {children}
  </div>
)

const BOARD_COLS = '1fr 150px 150px 1.1fr'
const OPTION_COLS = '1fr 170px'

function Board({ data, stamp }: { data: Extract<StudioData, { kind: 'board' }>; stamp: string }) {
  const table = toDistrictRows(data.summary)
  const groups = toOptionGroups(data.summary.byOption, data.event.questions)
  const max = Math.max(1, ...table.rows.map((r) => r.registered + r.waitlist))
  return (
    <Frame kicker="신청 현황판" title={data.summary.title} stamp={stamp}>
      <p className="std-lead">
        신청 <strong>{table.totalRegistered}</strong>명
        {table.totalWaitlist > 0 && <> · 대기 {table.totalWaitlist}명</>}
        {data.summary.capacity !== null && <> · 정원 {data.summary.capacity}명</>}
        {table.seatsLeft !== null && <> · 남은 자리 {table.seatsLeft}명</>}
      </p>
      <div role="table" aria-label="교구별 인원" className="std-grid">
        <p className="std-caption">교구별 인원</p>
        <Row cols={BOARD_COLS} kind="head">
          <Cell>교구</Cell>
          <Cell num>신청</Cell>
          <Cell num>대기</Cell>
          <Cell />
        </Row>
        {table.rows.map((row) => (
          <Row key={row.districtId} cols={BOARD_COLS}>
            <Cell>{row.name}</Cell>
            <Cell num>{row.registered}</Cell>
            <Cell num>{row.waitlist}</Cell>
            <Cell>
              <span className="std-bar" style={{ width: `${((row.registered + row.waitlist) / max) * 100}%` }} />
            </Cell>
          </Row>
        ))}
      </div>
      {groups.map((group) => (
        <div key={group.questionId} role="table" aria-label={group.label} className="std-grid std-grid-sub">
          <p className="std-caption">{group.label}</p>
          {group.rows.map((r) => (
            <Row key={r.option} cols={OPTION_COLS}>
              <Cell>{r.option}</Cell>
              <Cell num>{r.count}명</Cell>
            </Row>
          ))}
        </div>
      ))}
    </Frame>
  )
}

function Week({ data, stamp }: { data: Extract<StudioData, { kind: 'week' }>; stamp: string }) {
  const { table } = data
  const groups = [...table.services.map((s) => ({ id: s.id, name: s.name })), { id: 'total', name: '합계' }]
  const cols = `1.3fr ${groups.map(() => '1fr 1fr').join(' ')}`
  return (
    <Frame kicker="주간 출석 보고" title={`${formatDateLabel(data.sunday)} 주`} stamp={stamp}>
      {table.rows.length === 0 ? (
        <p className="std-empty">이 주에는 집계된 출석이 없어요.</p>
      ) : (
        <div role="table" aria-label="교구별 주간 출석" className="std-grid std-week">
          <Row cols={cols} kind="head">
            <Cell />
            {groups.map((g) => (
              <Cell key={g.id} num span={2}>
                {g.name}
              </Cell>
            ))}
          </Row>
          <Row cols={cols} kind="head">
            <Cell>교구</Cell>
            {groups.map((g) => (
              <Heads key={g.id} />
            ))}
          </Row>
          {table.rows.map((row) => (
            <Row key={row.districtId} cols={cols}>
              <Cell>{row.districtName}</Cell>
              {table.services.map((s) => (
                <Pair key={s.id} onsite={row.cells[s.id].onsite} online={row.cells[s.id].online} />
              ))}
              <Pair onsite={row.total.onsite} online={row.total.online} />
            </Row>
          ))}
          <Row cols={cols} kind="foot">
            <Cell>합계</Cell>
            {table.services.map((s) => (
              <Pair key={s.id} onsite={table.columnTotals[s.id].onsite} online={table.columnTotals[s.id].online} />
            ))}
            <Pair onsite={table.grandTotal.onsite} online={table.grandTotal.online} />
          </Row>
        </div>
      )}
    </Frame>
  )
}

const Heads = () => (
  <>
    <Cell num>현장</Cell>
    <Cell num>온라인</Cell>
  </>
)

const Pair = ({ onsite, online }: { onsite: number; online: number }) => (
  <>
    <Cell num>{onsite}</Cell>
    <Cell num>{online}</Cell>
  </>
)

function Boarding({ data, stamp }: { data: Extract<StudioData, { kind: 'boarding' }>; stamp: string }) {
  return (
    <Frame kicker={`호차·조 배정표${data.assignedLabel ?? data.question?.label ? ` · ${data.assignedLabel ?? data.question?.label}` : ''}`} title={data.event.title} stamp={stamp}>
      {!data.question && !data.assignedLabel && <p className="std-empty">이 행사에는 고를 수 있는 질문이 없어요.</p>}
      <Columns items={data.groups} weight={(g) => g.members.length + 3}>
        {(group) => (
          <section key={group.option} className="std-block">
            <h3>
              {group.option} <span>{group.members.length}명</span>
            </h3>
            {group.members.length === 0 ? (
              <p className="std-none">없음</p>
            ) : (
              <ul>
                {group.members.map((m, i) => (
                  <li key={`${m.name}-${i}`} className={m.status === 'waitlist' ? 'std-wait' : undefined}>
                    {m.name}
                    <small>{m.districtName}</small>
                    {m.status === 'waitlist' && <em>대기</em>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </Columns>
    </Frame>
  )
}

function Poster({ data, stamp }: { data: Extract<StudioData, { kind: 'poster' }>; stamp: string }) {
  const poster = buildPoster(data.event, data.link, stamp)
  return (
    <Frame kicker="일정 안내" title={poster.title} stamp={stamp}>
      <div className="std-poster">
        {poster.paragraphs.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
        <p className="std-deadline">
          {poster.deadline}
          {poster.capacityText && <span> · {poster.capacityText}</span>}
        </p>
        <p className="std-link-label">신청 링크</p>
        <p className="std-link">{poster.link}</p>
      </div>
    </Frame>
  )
}

interface CanvasProps {
  data: StudioData
  stamp: string
}

/** 템플릿별 캔버스. ref 는 PNG 로 뽑을 요소를 가리킨다. */
export const Canvas = forwardRef<HTMLDivElement, CanvasProps>(function Canvas({ data, stamp }, ref) {
  return (
    <div ref={ref} className={`std-canvas std-${data.kind}`} data-template={findTemplate(data.kind)?.name}>
      {data.kind === 'registrants' && <Registrants data={data} stamp={stamp} />}
      {data.kind === 'board' && <Board data={data} stamp={stamp} />}
      {data.kind === 'week' && <Week data={data} stamp={stamp} />}
      {data.kind === 'boarding' && <Boarding data={data} stamp={stamp} />}
      {data.kind === 'poster' && <Poster data={data} stamp={stamp} />}
    </div>
  )
})
