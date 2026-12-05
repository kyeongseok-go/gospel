import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { errorMessage } from '../forms/api'
import { choiceQuestions } from './group'
import { loadStudioData } from './api'
import { Canvas } from './Canvases'
import { toCsv } from './csv'
import { labelOf, sheetsOf, type StudioData } from './data'
import { downloadBlob, downloadUrl } from './download'
import { buildFileName, formatStamp } from './format'
import { ScaledPreview, CANVAS_WIDTH } from './ScaledPreview'
import { StudioGate } from './StudioGate'
import { buildStudioPath, findTemplate } from './templates'
import { buildWorkbookBytes } from './workbook'

interface Loaded {
  data: StudioData
  stamp: string
}

/** 글꼴이 다 올라온 뒤 요소를 원본 크기(1080px) PNG 로 뽑는다. */
async function renderPng(node: HTMLElement): Promise<string> {
  await document.fonts.ready
  const { toPng } = await import('html-to-image')
  return toPng(node, { pixelRatio: 1, width: CANVAS_WIDTH, backgroundColor: '#fbfaf6' })
}

function PreviewBody({ unit }: { unit: string }) {
  const { template: templateId } = useParams()
  const template = findTemplate(templateId)
  const [params, setParams] = useSearchParams()
  const event = params.get('event') ?? undefined
  const sunday = params.get('sunday') ?? undefined
  const question = params.get('question') ?? undefined
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [nonce, setNonce] = useState(0)
  const canvasRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!template) return
    let alive = true
    loadStudioData(template.id, { unit, event, sunday, question })
      .then((data) => {
        if (!alive) return
        setLoaded({ data, stamp: formatStamp(new Date()) })
        setError(null)
      })
      .catch((err: unknown) => alive && setError(errorMessage(err)))
    return () => {
      alive = false
    }
  }, [template, unit, event, sunday, question, nonce])

  const fileName = useCallback(
    (ext: 'png' | 'xlsx' | 'csv') =>
      buildFileName({ template: template?.name ?? '', label: loaded ? labelOf(loaded.data) : '', now: new Date(), ext }),
    [template, loaded],
  )

  const run = useCallback(async (job: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await job()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }, [])

  if (!template) {
    return (
      <main className="page">
        <p role="alert" className="error">
          없는 템플릿이에요.
        </p>
        <Link className="btn" to={buildStudioPath(null, { unit })}>
          템플릿 고르기
        </Link>
      </main>
    )
  }

  const sheets = loaded ? sheetsOf(loaded.data, loaded.stamp) : []
  const savePng = () =>
    run(async () => {
      if (!canvasRef.current) return
      downloadUrl(await renderPng(canvasRef.current), fileName('png'))
    })
  const saveXlsx = () =>
    run(async () => {
      const bytes = await buildWorkbookBytes(sheets)
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileName('xlsx'))
    })
  const saveCsv = () =>
    run(async () => {
      downloadBlob(new Blob([toCsv(sheets)], { type: 'text/csv;charset=utf-8' }), fileName('csv'))
    })

  const questions = loaded?.data.kind === 'boarding' ? choiceQuestions(loaded.data.questions) : []
  const pickedQuestion = loaded?.data.kind === 'boarding' ? loaded.data.question?.id : undefined
  const ready = loaded !== null && !busy

  return (
    <main className="page std-page">
      <div className="page-head">
        <h1>{template.name}</h1>
        <Link to={buildStudioPath(null, { unit, event, sunday })}>템플릿 고르기</Link>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {questions.length > 1 && (
        <div className="field">
          <label htmlFor="std-question">기준 질문</label>
          <select
            id="std-question"
            value={pickedQuestion}
            onChange={(e) => setParams((prev) => new URLSearchParams({ ...Object.fromEntries(prev), question: e.target.value }), { replace: true })}
          >
            {questions.map((q) => (
              <option key={q.id} value={q.id}>
                {q.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="std-actions">
        <button type="button" className="btn btn-primary" onClick={savePng} disabled={!ready}>
          PNG 저장
        </button>
        <button type="button" className="btn" onClick={() => setNonce((n) => n + 1)} disabled={busy}>
          다시 뽑기
        </button>
        {template.isTable && (
          <>
            <button type="button" className="btn" onClick={saveXlsx} disabled={!ready || sheets.length === 0}>
              엑셀
            </button>
            <button type="button" className="btn" onClick={saveCsv} disabled={!ready || sheets.length === 0}>
              CSV
            </button>
          </>
        )}
      </div>
      {!loaded && !error && (
        <p className="muted" role="status">
          불러오는 중…
        </p>
      )}
      {loaded && <p className="muted std-stamp">{loaded.stamp}</p>}
      <ScaledPreview canvasRef={canvasRef} watch={loaded}>
        {loaded && <Canvas ref={canvasRef} data={loaded.data} stamp={loaded.stamp} />}
      </ScaledPreview>
    </main>
  )
}

/** /studio/:template?unit=&event=&sunday= — 미리보기, PNG·엑셀·CSV 저장. */
export function PreviewPage() {
  return <StudioGate>{(unit) => <PreviewBody unit={unit} />}</StudioGate>
}
