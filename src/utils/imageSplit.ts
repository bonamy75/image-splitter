import type { SplitLines, SplitResult } from '../types'

/**
 * 원본 이미지 크기 기준 균등 분할선 좌표를 계산합니다.
 * @param imgWidth  원본 이미지 픽셀 너비
 * @param imgHeight 원본 이미지 픽셀 높이
 * @param columns   가로 분할 개수
 * @param rows      세로 분할 개수
 */
export function calcEvenSplitLines(
  imgWidth: number,
  imgHeight: number,
  columns: number,
  rows: number,
): SplitLines {
  const xLines: number[] = []
  for (let c = 1; c < columns; c++) {
    // 원본 픽셀 기준 균등 분할 — 부동소수점을 그대로 유지해야
    // canvas.drawImage의 sx/sw 인자로 정확하게 전달됩니다.
    xLines.push((imgWidth / columns) * c)
  }

  const yLines: number[] = []
  for (let r = 1; r < rows; r++) {
    yLines.push((imgHeight / rows) * r)
  }

  return { xLines, yLines }
}

/**
 * HTMLImageElement를 분할하여 SplitResult 배열을 반환합니다.
 *
 * 핵심 좌표 변환 원칙:
 *   - SplitLines의 좌표는 항상 "원본 이미지 픽셀 좌표"입니다.
 *   - canvas.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh) 에서
 *     sx/sy/sw/sh는 원본 픽셀 기준이므로 별도 스케일 변환이 필요 없습니다.
 *   - 화면 표시 좌표(displayToOriginal 변환)는 ImagePreviewCanvas 컴포넌트에서만 사용합니다.
 */
export function splitImage(
  img: HTMLImageElement,
  lines: SplitLines,
  columns: number,
  rows: number,
): SplitResult[] {
  const { naturalWidth: imgW, naturalHeight: imgH } = img

  // 분할 경계 X 좌표 배열: [0, x1, x2, ..., imgW]
  const xBounds = [0, ...lines.xLines, imgW]
  // 분할 경계 Y 좌표 배열: [0, y1, y2, ..., imgH]
  const yBounds = [0, ...lines.yLines, imgH]

  const results: SplitResult[] = []

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      // 이 조각의 원본 픽셀 영역
      const sx = Math.round(xBounds[c])
      const sy = Math.round(yBounds[r])
      const sw = Math.round(xBounds[c + 1]) - sx
      const sh = Math.round(yBounds[r + 1]) - sy

      if (sw <= 0 || sh <= 0) continue

      // 각 조각을 별도 canvas에 그림
      const canvas = document.createElement('canvas')
      canvas.width = sw
      canvas.height = sh
      const ctx = canvas.getContext('2d')!

      // drawImage(image, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)
      // sx~sw/sh는 원본 이미지 픽셀 기준, dx~dWidth/dHeight는 canvas 기준
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)

      results.push({
        row: r,
        col: c,
        // 파일명: 1-based 인덱스 (split_r1_c1.png 형식)
        filename: `split_r${r + 1}_c${c + 1}.png`,
        dataUrl: canvas.toDataURL('image/png'),
        width: sw,
        height: sh,
      })
    }
  }

  return results
}

/**
 * 분할선 배열에서 최소 간격(px)을 보장하면서 드래그 이동을 적용합니다.
 * @param lines     현재 분할선 배열 (원본 픽셀 좌표)
 * @param index     이동할 분할선 인덱스
 * @param newValue  이동 후 값 (원본 픽셀)
 * @param max       이미지의 최댓값 (imgWidth 또는 imgHeight)
 * @param minGap    인접 분할선과의 최소 간격(px) — 기본 10px
 */
export function clampLine(
  lines: number[],
  index: number,
  newValue: number,
  max: number,
  minGap = 10,
): number {
  const prevBound = index === 0 ? 0 : lines[index - 1]
  const nextBound = index === lines.length - 1 ? max : lines[index + 1]

  return Math.min(
    Math.max(newValue, prevBound + minGap),
    nextBound - minGap,
  )
}
