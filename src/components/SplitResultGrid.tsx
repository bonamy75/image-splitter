import { useState } from 'react'
import type { SplitResult } from '../types'
import { downloadSingle, downloadZip, downloadToFolder, supportsFolderSave } from '../utils/download'
import './SplitResultGrid.css'

interface Props {
  results: SplitResult[]
}

export default function SplitResultGrid({ results }: Props) {
  const [zipping, setZipping] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  if (results.length === 0) return null

  const handleZip = async () => {
    setZipping(true)
    try {
      await downloadZip(results)
    } finally {
      setZipping(false)
    }
  }

  const handleFolder = async () => {
    setSaveError(null)
    setSaving(true)
    try {
      const ok = await downloadToFolder(results)
      if (!ok) {
        // 미지원 브라우저 또는 사용자가 취소 → ZIP으로 대체
        await downloadZip(results)
      }
    } catch {
      setSaveError('저장 중 오류가 발생했습니다. ZIP 다운로드를 이용해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="result-section">
      <div className="result-header">
        <h2>분할 결과 — {results.length}개</h2>
        <div className="result-actions">
          <button
            className="btn-secondary"
            onClick={handleZip}
            disabled={zipping}
          >
            {zipping ? '압축 중...' : '전체 ZIP 다운로드'}
          </button>
          {supportsFolderSave() && (
            <button
              className="btn-secondary"
              onClick={handleFolder}
              disabled={saving}
              title="File System Access API — 선택한 폴더에 직접 저장"
            >
              {saving ? '저장 중...' : '폴더에 저장'}
            </button>
          )}
        </div>
      </div>

      {saveError && <p className="result-error">{saveError}</p>}

      {!supportsFolderSave() && (
        <p className="result-hint">
          이 브라우저는 폴더 직접 저장을 지원하지 않습니다. ZIP 다운로드를 이용해 주세요.
        </p>
      )}

      <div className="result-grid">
        {results.map(r => (
          <div key={r.filename} className="result-card">
            <img src={r.dataUrl} alt={r.filename} />
            <div className="result-info">
              <span className="result-name">{r.filename}</span>
              <span className="result-size">{r.width}×{r.height}px</span>
            </div>
            <button
              className="btn-download"
              onClick={() => downloadSingle(r)}
            >
              다운로드
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
