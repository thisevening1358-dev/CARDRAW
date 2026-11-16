---
type: quickstart
title: 빠른 시작
description: 카드로우(CARDRAW)는 한국 시장용 TCG 도감 사이트로, index.html 한 파일로 되어 있다. 여는 방법과, 하려는 작업별로 어느 위키 문서와 코드 구역을 봐야 하는지 안내한다.
tags: [quickstart, overview, routing, cardraw]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-14T09:57:01.534Z
sources:
  - id: openwiki-source-09d2dee1b92f0482a4c9d250
    resource: repo://%EC%82%AC%EC%9D%B4%ED%8A%B8-%EC%97%B4%EA%B8%B0.bat
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
generated: { by: "claude-code", at: "2026-11-14T09:57:01.534Z" }
---

# 빠른 시작

카드로우(CARDRAW)는 TCG 카드 도감 사이트다. 포켓몬, 원피스, 디지몬, 바이스 슈발츠, 니벨 아레나 다섯 게임을 다루도록 짜여 있고, 실제 카드 목록은 지금 포켓몬 한국판에만 있다.

화면은 두 부분이다.

- **히어로**: 크롬 카드 12장이 스스로 섞이는 3D 덱. 뒤집으면 방문자의 위시리스트 카드가 나온다.
- **도감**: TCG를 고르고, 확장팩을 열어, 등급별 카드 목록을 보고, 갖고 싶은 카드를 하트로 담는다.

서버도 빌드도 없다. `index.html` 한 파일과 이미지 폴더가 전부다.

## 여는 방법

`사이트-열기.bat`을 실행하면 로컬 서버가 뜨고 브라우저가 `http://localhost:5178/index.html`을 연다. `index.html`을 직접 더블클릭하면 히어로의 카드 이미지가 나오지 않는다. 이유와 폴더 구조는 [실행과 에셋](operations/running-and-assets.md)에 있다.

## 하려는 일별 안내

| 하려는 일 | 읽을 문서 | 코드에서 찾을 것 |
|---|---|---|
| 파일 전체 구성 파악 | [단일 파일 구조](architecture/page-structure.md) | 구역 주석 `/* ---------- ... ---------- */` |
| 새 확장팩이나 카드 추가 | [카드·세트 데이터 모델](dex/card-data.md) | `GAMES[0].sets`, `addPrintedSet` |
| 등급 순서나 이름 변경 | [카드·세트 데이터 모델](dex/card-data.md) | `GRADES` |
| 팩 레일, 시리즈 탭, 검색, 자세히 보기 수정 | [도감 탐색 흐름](dex/browsing.md) | `renderSets`, `renderTabs`, `renderDex`, `fillPeek` |
| 특정 카드에 후광·오라 넣거나 빼기 | [카드 이펙트](dex/card-effects.md) | `auraHTML`, `startSparks` |
| 포일(홀로) 느낌 조정 | [카드 이펙트](dex/card-effects.md), [히어로 크롬 덱](hero/chrome-deck.md) | `.foil-*` CSS, `faceMaterial` |
| 히어로 셔플, 호버, 뒤집기 수정 | [히어로 크롬 덱](hero/chrome-deck.md) | `shuffle`, `render` |
| 위시리스트 저장이나 히어로 연동 | [위시리스트](concepts/wishlist.md) | `toggleWish`, `dealWishlist` |
| 변경이 깨지지 않았는지 확인 | [실행과 에셋](operations/running-and-assets.md) | `node --check`, 브라우저 콘솔 |

## 먼저 알아둘 것

- **줄 번호는 믿지 않는다.** 파일이 약 3,800줄이고 자주 바뀐다. 함수 이름이나 구역 주석으로 찾는다.
- **스크립트가 둘이다.** 히어로는 모듈 스크립트, 도감은 일반 스크립트이며 서로 변수를 공유하지 않는다. 둘 사이의 연결은 위시리스트뿐이다.
- **카드 번호만으로는 카드를 특정할 수 없다.** 세트끼리 번호가 겹치므로 항상 세트 번호와 함께 본다.
- **이미지는 저장소에 없다.** `assets/`와 `ref/`는 Git에서 빠져 있다.
- **자동 테스트가 없다.** 문법 검사와 브라우저 확인이 전부다.
- **모션 줄이기를 지원한다.** 대부분의 연출에 `prefers-reduced-motion` 분기가 있으니 새 연출에도 넣는다.
