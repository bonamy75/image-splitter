import {
  useRef, useEffect, useCallback, useState,
  type MouseEvent, type TouchEvent,
} from 'react'
import type { SplitLines } from '../types'
import { clampLine } from '../utils/imageSplit'
import './ImagePreviewCanvas.css'

interface Props {
  image: HTMLImageElement
  lines: SplitLines
  onLinesChange: (lines: SplitLines) => void
  showGuides: boolean
  isManual: boolean
}

const GUIDE_COLOR = 'rgba(79, 70, 229, 0.85)'  // --primary
const HANDLE_R = 6   // 드래그 핸들 반지름(px, 화면 기준)
const HIT_AREA = 12  // 클릭 감지 범위(px, 화면 기준)

export default function ImagePreviewCanvas({
  image, lines, onLinesChange, showGuides, isManual,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // displaySize: 현재 캔버스 CSS 픽셀 크기
  const displaySize = useRef({ w: 0, h: 0 })

  /**
   * 화면 좌표 → 원본 이미지 픽셀 좌표 변환
   * displaySize와 image.naturalWidth/Height의 비율로 스케일합니다.
   */
  const toOrigX = useCallback((dx: number) =>
    (dx / displaySize.current.w) * image.naturalWidth, [image])
  const toOrigY = useCallback((dy: number) =>
    (dy / displaySize.current.h) * image.naturalHeight, [image])

  /**
   * 원본 이미지 픽셀 좌표 → 화면 좌표 변환
   */
  const toDispX = useCallback((ox: number) =>
    (ox / image.naturalWidth) * displaySize.current.w, [image])
  const toDispY = useCallback((oy: number) =>
    (oy / image.naturalHeight) * displaySize.current.h, [image])

  // ── 렌더링 ──────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { w, h } = displaySize.current

    // canvas 내부 해상도를 devicePixelRatio에 맞춤 (선명하게)
    const dpr = window.devicePixelRatio || 1
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    // 이미지 렌더링
    ctx.drawImage(image, 0, 0, w, h)

    if (!showGuides) return

    ctx.strokeStyle = GUIDE_COLOR
    ctx.lineWidth = 1.5
    ctx.setLineDash([6, 3])

    // 세로 분할선 (X축 위치)
    for (const ox of lines.xLines) {
      const dx = toDispX(ox)
      ctx.beginPath()
      ctx.moveTo(dx, 0)
      ctx.lineTo(dx, h)
      ctx.stroke()
    }
    // 가로 분할선 (Y축 위치)
    for (const oy of lines.yLines) {
      const dy = toDispY(oy)
      ctx.beginPath()
      ctx.moveTo(0, dy)
      ctx.lineTo(w, dy)
      ctx.stroke()
    }

    if (!isManual) return

    // 수동 모드: 드래그 핸들 원 표시
    ctx.setLineDash([])
    ctx.fillStyle = GUIDE_COLOR

    for (const ox of lines.xLines) {
      const dx = toDispX(ox)
      ctx.beginPath()
      ctx.arc(dx, h / 2, HANDLE_R, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const oy of lines.yLines) {
      const dy = toDispY(oy)
      ctx.beginPath()
      ctx.arc(w / 2, dy, HANDLE_R, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [image, lines, showGuides, isManual, toDispX, toDispY])

  // canvas 크기를 컨테이너에 맞게 조정 후 draw
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const parent = canvas.parentElement!
    const maxW = parent.clientWidth
    const ratio = image.naturalHeight / image.naturalWidth
    displaySize.current = { w: maxW, h: maxW * ratio }
    canvas.style.width = `${maxW}px`
    canvas.style.height = `${maxW * ratio}px`
    draw()
  }, [image, draw])

  useEffect(() => { draw() }, [draw])

  // ResizeObserver로 컨테이너 너비 변경 대응
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ro = new ResizeObserver(() => {
      const parent = canvas.parentElement!
      const maxW = parent.clientWidth
      const ratio = image.naturalHeight / image.naturalWidth
      displaySize.current = { w: maxW, h: maxW * ratio }
      canvas.style.width = `${maxW}px`
      canvas.style.height = `${maxW * ratio}px`
      draw()
    })
    ro.observe(canvas.parentElement!)
    return () => ro.disconnect()
  }, [image, draw])

  // ── 드래그 상태 ─────────────────────────────────────────────
  const dragging = useRef<{ axis: 'x' | 'y'; index: number } | null>(null)

  /** 캔버스 내 좌표(CSS px)를 반환 */
  const getCanvasPos = (e: MouseEvent | TouchEvent): { cx: number; cy: number } => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    if ('touches' in e) {
      const t = e.touches[0] ?? e.changedTouches[0]
      return { cx: t.clientX - rect.left, cy: t.clientY - rect.top }
    }
    return { cx: (e as MouseEvent).clientX - rect.left, cy: (e as MouseEvent).clientY - rect.top }
  }

  /** 클릭 위치와 가장 가까운 분할선을 찾아 드래그 시작 */
  const startDrag = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isManual) return
    const { cx, cy } = getCanvasPos(e)

    let bestDist = HIT_AREA
    let found: { axis: 'x' | 'y'; index: number } | null = null

    lines.xLines.forEach((ox, i) => {
      const dist = Math.abs(toDispX(ox) - cx)
      if (dist < bestDist) { bestDist = dist; found = { axis: 'x', index: i } }
    })
    lines.yLines.forEach((oy, i) => {
      const dist = Math.abs(toDispY(oy) - cy)
      if (dist < bestDist) { bestDist = dist; found = { axis: 'y', index: i } }
    })

    if (found) {
      dragging.current = found
      e.preventDefault()
    }
  }, [isManual, lines, toDispX, toDispY])

  const moveDrag = useCallback((e: MouseEvent | TouchEvent) => {
    if (!dragging.current) return
    e.preventDefault()
    const { cx, cy } = getCanvasPos(e)
    const { axis, index } = dragging.current

    if (axis === 'x') {
      const newOrig = toOrigX(cx)
      const clamped = clampLine(lines.xLines, index, newOrig, image.naturalWidth)
      onLinesChange({
        ...lines,
        xLines: lines.xLines.map((v, i) => (i === index ? clamped : v)),
      })
    } else {
      const newOrig = toOrigY(cy)
      const clamped = clampLine(lines.yLines, index, newOrig, image.naturalHeight)
      onLinesChange({
        ...lines,
        yLines: lines.yLines.map((v, i) => (i === index ? clamped : v)),
      })
    }
  }, [lines, onLinesChange, image, toOrigX, toOrigY])

  const endDrag = useCallback(() => { dragging.current = null }, [])

  // cursor 스타일: 분할선 위 hover 감지
  const [cursor, setCursor] = useState<string>('default')
  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!isManual) { setCursor('default'); return }
    if (dragging.current) { moveDrag(e); return }
    const { cx, cy } = getCanvasPos(e)
    let found = false
    for (const ox of lines.xLines) {
      if (Math.abs(toDispX(ox) - cx) < HIT_AREA) { setCursor('ew-resize'); found = true; break }
    }
    if (!found) {
      for (const oy of lines.yLines) {
        if (Math.abs(toDispY(oy) - cy) < HIT_AREA) { setCursor('ns-resize'); found = true; break }
      }
    }
    if (!found) setCursor('default')
  }, [isManual, lines, moveDrag, toDispX, toDispY])

  return (
    <div className="canvas-wrap">
      <canvas
        ref={canvasRef}
        style={{ cursor, display: 'block' }}
        onMouseDown={startDrag}
        onMouseMove={onMouseMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        onTouchStart={startDrag}
        onTouchMove={moveDrag}
        onTouchEnd={endDrag}
      />
    </div>
  )
}
