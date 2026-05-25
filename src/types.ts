export type SplitMode = 'auto' | 'manual'

export interface SplitConfig {
  mode: SplitMode
  columns: number
  rows: number
  showGuides: boolean
}

/** 원본 이미지 픽셀 기준 분할 경계선 */
export interface SplitLines {
  /** 세로 분할선 X 좌표 배열 (픽셀). length = columns - 1 */
  xLines: number[]
  /** 가로 분할선 Y 좌표 배열 (픽셀). length = rows - 1 */
  yLines: number[]
}

export interface SplitResult {
  /** 행 인덱스 (0-based) */
  row: number
  /** 열 인덱스 (0-based) */
  col: number
  /** 파일명 */
  filename: string
  /** canvas.toDataURL('image/png') 결과 */
  dataUrl: string
  width: number
  height: number
}
