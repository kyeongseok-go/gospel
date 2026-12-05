import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

export const CANVAS_WIDTH = 1080

interface ScaledPreviewProps {
  /** 이미지로 뽑을 원본 캔버스에 걸 ref */
  canvasRef: RefObject<HTMLDivElement | null>
  /** 캔버스가 새로 그려질 때 바뀌는 값. 크기를 다시 잰다. */
  watch: unknown
  children: ReactNode
}

/** 1080px 원본을 화면 폭에 맞게 줄여 보여 준다. 줄이는 것은 바깥 래퍼이고, 캔버스 자체는 그대로다. */
export function ScaledPreview({ canvasRef, watch, children }: ScaledPreviewProps) {
  const frameRef = useRef<HTMLElement>(null)
  const [scale, setScale] = useState(1)
  const [height, setHeight] = useState(0)

  useEffect(() => {
    const frame = frameRef.current
    const canvas = canvasRef.current
    if (!frame || !canvas) return
    const measure = () => {
      setScale(Math.min(1, frame.clientWidth / CANVAS_WIDTH))
      setHeight(canvas.offsetHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [canvasRef, watch])

  return (
    <section ref={frameRef} className="std-frame" aria-label="미리보기" style={{ height: height * scale || undefined }}>
      <div className="std-scaler" style={{ width: CANVAS_WIDTH, transform: `scale(${scale})` }}>
        {children}
      </div>
    </section>
  )
}
