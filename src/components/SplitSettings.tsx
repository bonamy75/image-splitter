import type { SplitConfig, SplitMode } from '../types'
import './SplitSettings.css'

interface Props {
  config: SplitConfig
  onChange: (config: SplitConfig) => void
  onSplit: () => void
  hasImage: boolean
  error: string | null
}

const MIN = 1
const MAX = 20

export default function SplitSettings({ config, onChange, onSplit, hasImage, error }: Props) {
  const set = (partial: Partial<SplitConfig>) => onChange({ ...config, ...partial })

  const parseCount = (raw: string, fallback: number): number => {
    const n = parseInt(raw, 10)
    if (isNaN(n)) return fallback
    return Math.min(MAX, Math.max(MIN, n))
  }

  return (
    <div className="settings-panel">
      <h2>설정</h2>

      {/* 분할 모드 */}
      <div className="field-group">
        <label>분할 모드</label>
        <div className="radio-group">
          {(['auto', 'manual'] as SplitMode[]).map(m => (
            <label key={m} className="radio-label">
              <input
                type="radio"
                name="splitMode"
                value={m}
                checked={config.mode === m}
                onChange={() => set({ mode: m })}
              />
              {m === 'auto' ? '자동 정분할' : '수동 분할'}
            </label>
          ))}
        </div>
        {config.mode === 'manual' && (
          <p className="hint">분할선을 마우스로 드래그하여 위치를 조정하세요.</p>
        )}
      </div>

      {/* 분할 개수 */}
      <div className="field-row">
        <div className="field-group">
          <label htmlFor="cols">가로 분할 (열)</label>
          <input
            id="cols"
            type="number"
            min={MIN}
            max={MAX}
            value={config.columns}
            onChange={e => set({ columns: parseCount(e.target.value, config.columns) })}
          />
        </div>
        <div className="field-group">
          <label htmlFor="rows">세로 분할 (행)</label>
          <input
            id="rows"
            type="number"
            min={MIN}
            max={MAX}
            value={config.rows}
            onChange={e => set({ rows: parseCount(e.target.value, config.rows) })}
          />
        </div>
      </div>

      {/* 가이드라인 */}
      <div className="field-group">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={config.showGuides}
            onChange={e => set({ showGuides: e.target.checked })}
          />
          분할선 가이드라인 표시
        </label>
      </div>

      {error && <p className="settings-error">{error}</p>}

      <button
        className="btn-primary btn-split"
        onClick={onSplit}
        disabled={!hasImage}
      >
        분할하기
      </button>
    </div>
  )
}
