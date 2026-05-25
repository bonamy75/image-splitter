import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import type { SplitResult } from '../types'

/** dataURL → Uint8Array 변환 (base64 디코딩) */
function dataUrlToUint8Array(dataUrl: string): Uint8Array<ArrayBuffer> {
  const base64 = dataUrl.split(',')[1]
  const binary = atob(base64)
  const buffer = new ArrayBuffer(binary.length)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

/** 단일 이미지 다운로드 */
export function downloadSingle(result: SplitResult): void {
  const link = document.createElement('a')
  link.href = result.dataUrl
  link.download = result.filename
  link.click()
}

/** 전체 이미지를 ZIP으로 묶어 다운로드 */
export async function downloadZip(results: SplitResult[]): Promise<void> {
  const zip = new JSZip()
  for (const r of results) {
    zip.file(r.filename, dataUrlToUint8Array(r.dataUrl))
  }
  const blob = await zip.generateAsync({ type: 'blob' })
  saveAs(blob, 'split_images.zip')
}

/**
 * File System Access API를 이용해 사용자가 지정한 폴더에 저장합니다.
 * 미지원 브라우저에서는 false를 반환하고, 호출자가 ZIP으로 대체합니다.
 *
 * 브라우저 보안 정책상 window.showDirectoryPicker()는
 * 사용자 제스처(클릭 등) 이벤트 핸들러 안에서만 호출 가능합니다.
 */
export async function downloadToFolder(results: SplitResult[]): Promise<boolean> {
  // File System Access API 지원 여부 확인
  if (!('showDirectoryPicker' in window)) return false

  try {
    // 타입 단언: TypeScript lib에 미포함된 API
    const dirHandle = await (window as Window & typeof globalThis & {
      showDirectoryPicker: () => Promise<FileSystemDirectoryHandle>
    }).showDirectoryPicker()

    for (const r of results) {
      const fileHandle = await dirHandle.getFileHandle(r.filename, { create: true })
      const writable = await fileHandle.createWritable()
      const bytes = dataUrlToUint8Array(r.dataUrl)
      await writable.write(bytes)
      await writable.close()
    }
    return true
  } catch (err) {
    // 사용자가 폴더 선택을 취소했거나 권한 거부
    if ((err as DOMException).name === 'AbortError') return false
    throw err
  }
}

/** File System Access API 지원 여부 */
export function supportsFolderSave(): boolean {
  return 'showDirectoryPicker' in window
}
