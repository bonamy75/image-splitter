import { useRef, useState, useCallback, type DragEvent, type ChangeEvent } from 'react'
import './ImageUploader.css'

interface Props {
  onImageLoad: (img: HTMLImageElement, file: File) => void
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

export default function ImageUploader({ onImageLoad }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const processFile = useCallback((file: File) => {
    if (!ACCEPTED.includes(file.type)) {
      setError('JPG, PNG, WebP 형식만 지원합니다.')
      return
    }
    setError(null)
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      onImageLoad(img, file)
    }
    img.onerror = () => setError('이미지를 불러오는 데 실패했습니다.')
    img.src = url
  }, [onImageLoad])

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return
    processFile(files[0])
  }, [processFile])

  const onDragOver = (e: DragEvent) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }
  const onChange = (e: ChangeEvent<HTMLInputElement>) => handleFiles(e.target.files)

  return (
    <div className="uploader-wrap">
      <div
        className={`drop-zone ${dragging ? 'drag-over' : ''}`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
        aria-label="이미지 업로드 영역"
      >
        <div className="drop-icon">🖼️</div>
        <p className="drop-primary">이미지를 드래그하거나 클릭하여 업로드</p>
        <p className="drop-secondary">JPG · PNG · WebP</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={onChange}
        />
      </div>
      {error && <p className="upload-error">{error}</p>}
    </div>
  )
}
