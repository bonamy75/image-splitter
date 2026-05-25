import { useState, useCallback } from 'react'
import ImageUploader from './components/ImageUploader'
import SplitSettings from './components/SplitSettings'
import ImagePreviewCanvas from './components/ImagePreviewCanvas'
import SplitResultGrid from './components/SplitResultGrid'
import { calcEvenSplitLines, splitImage } from './utils/imageSplit'
import type { SplitConfig, SplitLines, SplitResult } from './types'
import './App.css'

const DEFAULT_CONFIG: SplitConfig = {
  mode: 'auto',
  columns: 3,
  rows: 3,
  showGuides: true,
}

export default function App() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [config, setConfig] = useState<SplitConfig>(DEFAULT_CONFIG)
  const [lines, setLines] = useState<SplitLines>({ xLines: [], yLines: [] })
  const [results, setResults] = useState<SplitResult[]>([])
  const [splitError, setSplitError] = useState<string | null>(null)

  /** 이미지가 로드되면 분할선을 초기화합니다. */
  const handleImageLoad = useCallback((img: HTMLImageElement) => {
    setImage(img)
    setResults([])
    setSplitError(null)
    setLines(calcEvenSplitLines(img.naturalWidth, img.naturalHeight, config.columns, config.rows))
  }, [config.columns, config.rows])

  /**
   * 설정이 바뀌면 자동 정분할 기준으로 분할선을 재계산합니다.
   * 수동 모드에서 행/열 개수가 바뀔 때도 초기 배치를 균등으로 리셋합니다.
   */
  const handleConfigChange = useCallback((next: SplitConfig) => {
    setConfig(next)
    if (image) {
      setLines(calcEvenSplitLines(image.naturalWidth, image.naturalHeight, next.columns, next.rows))
      setResults([])
    }
  }, [image])

  /** "분할하기" 실행 */
  const handleSplit = useCallback(() => {
    if (!image) return
    setSplitError(null)

    if (config.columns < 1 || config.columns > 20 || config.rows < 1 || config.rows > 20) {
      setSplitError('가로/세로 분할 개수는 1~20 사이여야 합니다.')
      return
    }

    try {
      const out = splitImage(image, lines, config.columns, config.rows)
      setResults(out)
    } catch (e) {
      setSplitError('이미지 분할 중 오류가 발생했습니다.')
      console.error(e)
    }
  }, [image, lines, config])

  return (
    <div className="app">
      <header className="app-header">
        <h1>Image Splitter</h1>
        <p className="app-subtitle">이미지를 원하는 개수로 분할하고 PNG로 저장하세요</p>
      </header>

      <main className="app-main">
        {/* 왼쪽: 업로드 + 설정 */}
        <aside className="app-sidebar">
          <ImageUploader onImageLoad={handleImageLoad} />
          <SplitSettings
            config={config}
            onChange={handleConfigChange}
            onSplit={handleSplit}
            hasImage={!!image}
            error={splitError}
          />
        </aside>

        {/* 오른쪽: 미리보기 + 결과 */}
        <div className="app-content">
          {image ? (
            <>
              <section className="preview-section">
                <h2>미리보기</h2>
                <ImagePreviewCanvas
                  image={image}
                  lines={lines}
                  onLinesChange={setLines}
                  showGuides={config.showGuides}
                  isManual={config.mode === 'manual'}
                />
              </section>
              <SplitResultGrid results={results} />
            </>
          ) : (
            <div className="empty-state">
              <p>왼쪽에서 이미지를 업로드하면 미리보기가 표시됩니다.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
