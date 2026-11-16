---
type: operations
title: 실행과 에셋
description: 카드로우 사이트를 로컬 서버로 여는 방법과 이유, Git에 없는 이미지 폴더의 구조, 이전 시안과 보조 파일, 자동 테스트가 없는 상태에서 변경을 점검하는 방법을 설명한다.
tags: [operations, local-server, assets, testing, git]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-14T09:57:01.534Z
sources:
  - id: openwiki-source-ea70eb6c045047448e446296
    resource: repo://.gitignore
  - id: openwiki-source-09d2dee1b92f0482a4c9d250
    resource: repo://%EC%82%AC%EC%9D%B4%ED%8A%B8-%EC%97%B4%EA%B8%B0.bat
  - id: openwiki-source-46b6c9b2d5fd640285b8415f
    resource: repo://%EC%9D%B4%EC%96%B4%EC%84%9C-%EC%9E%91%EC%97%85.bat
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
generated: { by: "claude-code", at: "2026-11-14T09:57:01.534Z" }
---

# 실행과 에셋

## 사이트 열기

`사이트-열기.bat`을 실행한다. 이 파일은 자기 폴더에서 `python -m http.server 5178`을 띄우고 2초 뒤 브라우저로 `http://localhost:5178/index.html`을 연다. 창을 닫으면 서버가 멈춘다. Python이 없으면 안내를 띄우고 끝난다.

`index.html`을 더블클릭해 `file://`로 열면 안 되는 이유: 히어로가 카드 이미지를 WebGL 텍스처로 올리는데, 브라우저는 파일로 연 페이지에서 이를 막는다. 로컬 서버로 열면 이미지가 같은 출처가 되어 올라간다. 도감 쪽은 `file://`에서도 보이지만 히어로의 위시 카드 이미지는 나오지 않는다.

빌드 단계나 설치할 패키지는 없다. 외부 라이브러리는 CDN에서 오므로 인터넷 연결이 필요하다.

### 포트와 위시리스트

위시리스트는 브라우저 저장소에 주소별로 따로 저장된다. `localhost:5178`에서 담은 카드는 다른 포트로 띄운 서버에서는 보이지 않는다. 점검용으로 다른 포트를 쓰면 위시리스트가 비어 보이는 것이 정상이다.

## 폴더 구조

```
D:\tcg-dex
├─ index.html                 사이트 전체
├─ 사이트-열기.bat             로컬 서버 실행
├─ 이어서-작업.bat             작업하던 Claude Code 세션 다시 열기
├─ index-v1-studio.html       이전 시안
├─ index-v2-bitmap.html       이전 시안
├─ index-v3-chrome-hero.html  이전 시안
├─ assets/                    사이트가 쓰는 이미지 (Git 제외)
├─ ref/                       수집 원본과 참고 자료 (Git 제외)
├─ graphify-out/              코드 지식 그래프 산출물
└─ openwiki/                  이 위키
```

### assets (Git 제외)

사이트가 실제로 읽는 이미지다. `.gitignore`로 저장소에서 빠져 있으므로, 저장소만 받아서는 사이트가 그림 없이 뜬다.

| 경로 | 내용 |
|---|---|
| `assets/logo-cardraw.png` | 헤더 워드마크 |
| `assets/tcg/<게임 id>.png` | TCG 선택 버튼 로고 5종. 없으면 글자 모노그램이 대신 나온다 |
| `assets/sets/pokemon/<세트 id>.png` | 부스터팩 그림. 세트 id는 공식 제품 페이지 번호 |
| `assets/cards/pokemon/<폴더>/NNN.jpg` | 카드 이미지. 가로 400px JPG, 세트마다 폴더 하나 |

카드 이미지는 대부분 한국 공식 사이트의 것이고 워터마크가 있다. 파일 이름과 폴더 규칙은 [카드·세트 데이터 모델](../dex/card-data.md) 참고.

### ref (Git 제외)

카드 이미지 원본(`*-raw` 폴더), 수집한 카드 정보 JSON, 로고 원본 등 작업 재료다. 사이트는 이 폴더를 읽지 않는다. 용량이 가장 크다(약 1.4GB).

### 이전 시안

`index-v1-studio.html`, `index-v2-bitmap.html`, `index-v3-chrome-hero.html`은 히어로 디자인의 앞선 단계다. 현재 사이트와 연결되어 있지 않고 참고용으로 남아 있다.

### 그 밖

- `이어서-작업.bat`: 이 프로젝트를 만들던 Claude Code 세션을 `claude --resume`으로 다시 연다. 세션이 `C:\WINDOWS\system32`에서 시작됐기 때문에 그 폴더로 이동한 뒤 실행한다.
- `graphify-out/`: 코드 구조를 그래프로 뽑은 결과(`graph.html`, `GRAPH_REPORT.md`, `graph.json`). 사이트 동작과 무관하다.

## 테스트와 점검

자동 테스트, 린트, CI가 없다. 변경은 다음 순서로 손으로 확인한다.

1. **문법**: `index.html`에서 스크립트 본문만 잘라 `node --check`에 넣는다. 일반 스크립트는 마지막 `<script>` 블록, 히어로는 `<script type="module">` 블록이며 모듈은 `.mjs` 확장자로 저장해 검사한다.
2. **화면**: 로컬 서버로 열어 브라우저에서 본다. 콘솔에 오류가 없는지 함께 본다. 히어로 셰이더 오류는 문법 검사로 잡히지 않고 콘솔에만 나온다.
3. **이펙트**: 캔버스 이펙트는 해당 등급 카드가 있는 세트를 열어 봐야 보인다. 예: MUR은 스톰에메랄다, BWR은 블랙볼트와 화이트플레어, 금가루 띠는 VSTAR 유니버스의 UR.

미리보기용 주소 옵션:

- `?demo=wishlist`: 히어로에 예시 위시리스트 5장을 보여 준다.
- `?shuffle=riffle` (또는 `overhand`, `carousel`, `flourish`): 그 셔플 방식만 반복한다.

## 관련 문서

- [빠른 시작](../quickstart.md)
- [카드·세트 데이터 모델](../dex/card-data.md)
