# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # 의존성 설치
npm run dev          # 개발 서버 (http://localhost:5173)
npm run build        # 프로덕션 빌드 (tsc + vite build)
npm run preview      # 빌드 결과 미리보기
```

## Architecture

React + TypeScript + Vite 기반 단일 페이지 앱. 외부 상태 관리 라이브러리 없이 `useState`/`useCallback`으로 구성.

### 데이터 흐름

```
App (state owner)
├── ImageUploader  → onImageLoad(img, file)
├── SplitSettings  → onChange(config), onSplit()
├── ImagePreviewCanvas  ← image, lines, showGuides, isManual
│                       → onLinesChange(lines)   [수동 드래그]
└── SplitResultGrid  ← results[]
```

**핵심 상태 (App.tsx)**
- `image: HTMLImageElement` — 원본 이미지 (naturalWidth/Height로 픽셀 좌표 기준)
- `config: SplitConfig` — 모드(auto/manual), 행·열 수, 가이드라인 표시 여부
- `lines: SplitLines` — 원본 픽셀 기준 세로/가로 분할선 좌표 배열
- `results: SplitResult[]` — 분할 후 생성된 조각들 (dataUrl 포함)

### 좌표 변환 원칙

`SplitLines`의 좌표는 **항상 원본 이미지 픽셀 좌표**입니다.

- `ImagePreviewCanvas` 내부에서만 화면 좌표 ↔ 원본 픽셀 좌표를 변환합니다.  
  - 화면→원본: `toOrigX = (displayX / displayW) * naturalWidth`  
  - 원본→화면: `toDispX = (origX / naturalWidth) * displayW`
- `imageSplit.ts`의 `splitImage()`는 원본 픽셀 좌표를 그대로 `canvas.drawImage(sx, sy, sw, sh)`에 전달합니다.

### 핵심 유틸리티

| 파일 | 역할 |
|------|------|
| `utils/imageSplit.ts` | 균등 분할선 계산(`calcEvenSplitLines`), canvas 기반 이미지 분할(`splitImage`), 드래그 클램핑(`clampLine`) |
| `utils/download.ts` | 단일 다운로드, JSZip 일괄 다운로드, File System Access API 폴더 저장 |

### 주요 의존성

- `jszip` + `file-saver` — ZIP 생성/다운로드
- File System Access API (`window.showDirectoryPicker`) — 지원 브라우저에서 폴더 직접 저장, 미지원 시 ZIP 대체
