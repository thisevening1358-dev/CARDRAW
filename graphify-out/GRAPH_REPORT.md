# Graph Report - tcg-dex  (2026-11-11)

## Corpus Check
- Corpus is ~35,714 words - fits in a single context window. You may not need a graph.

## Summary
- 73 nodes · 46 edges · 29 communities (7 shown, 22 thin omitted)
- Extraction: 76% EXTRACTED · 24% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.85)
- Token cost: 198,029 input · 7,138 output

## Community Hubs (Navigation)
- SV 세트 로더
- 도감 렌더링·자세히 보기
- 히어로 크롬 카드 (v3)
- 팩 열기·위시리스트
- 페이지 구조
- 30주년 데이터 출처
- 하이클래스팩 등급 출처
- 자세히 보기 닫기
- 메가브레이브
- 메가심포니아
- 인페르노X
- 니힐제로
- 닌자스피너
- 어비스아이
- 스톰에메랄다
- 스크롤바 그리기
- 스크롤바 드래그
- 포일 효과
- 검색 열고 닫기
- BWR 안개·번개
- 로켓단의 영광
- 블랙볼트
- 화이트플레어
- 낙원드래고나
- 초전브레이커
- 배틀파트너즈
- 열풍의 아레나

## God Nodes (most connected - your core abstractions)
1. `addPrintedSet` - 17 edges
2. `fillPeek` - 4 edges
3. `renderDex` - 3 edges
4. `30th CELEBRATION (M6a)` - 2 edges
5. `PokeNinJapan` - 2 edges
6. `store` - 2 edges
7. `choose` - 2 edges
8. `renderSets` - 2 edges
9. `pikaBadge` - 2 edges
10. `makeVault` - 2 edges

## Surprising Connections (you probably didn't know these)
- `makeVault` --conceptually_related_to--> `RGB Glitch Text 'VISIT'`  [INFERRED]
  index.html → 스크린샷 2026-11-08 023635.png
- `fillPeek` --conceptually_related_to--> `RGB Glitch Text 'VISIT'`  [INFERRED]
  index.html → 스크린샷 2026-11-08 023635.png

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Evolution of Cardraw Hero Concepts** — index_v1_studio_html, index_v2_bitmap_html, index_v3_chrome_hero_html, index_html [INFERRED 0.85]
- **Advanced Web Rendering Techniques** — index_v3_chrome_hero_chrome_environment, index_v3_chrome_hero_render_contact_shadow, index_v3_chrome_hero_make_normal_map, index_html_vault_effect [INFERRED 0.80]
- **Pokemon TCG Card Sets** — index_m6a, index_m6, index_m5, index_m4, index_m3, index_m2a, index_m2, index_m1l, index_m1s, index_sv11b, index_sv11w, index_sv10, index_sv9a, index_sv9, index_sv8a, index_sv8, index_sv7a [INFERRED 0.90]
- **TCG Set Data Registry** — index_sv7, index_sv6a, index_sv6, index_sv5a, index_sv5k, index_sv5m, index_sv4a, index_sv4k, index_sv4m, index_sv3a, index_sv3, index_sv2a, index_sv2p, index_sv2d, index_sv1a, index_sv1s, index_sv1v [EXTRACTED 1.00]
- **Pack Selection and Opening Flow** — index_choose, index_rendersets, index_openpack [INFERRED 0.85]
- **RGB Vault System** — index_makevault, index_renderdex, screenshot_20261108_023635_png [EXTRACTED 0.90]
- **Card Detail (Peek) System** — index_fillpeek, index_openpeek, index_closepeek, index_steppeek, index_setfoil, index_glinttick [EXTRACTED 1.00]

## Communities (29 total, 22 thin omitted)

### Community 0 - "SV 세트 로더"
Cohesion: 0.11
Nodes (18): addPrintedSet, SV1A: Triplet Beat, SV1S: Scarlet ex, SV1V: Violet ex, SV2A: Pokemon Card 151, SV2D: Clay Burst, SV2P: Snow Hazard, SV3: Ruler of the Black Flame (+10 more)

### Community 1 - "도감 렌더링·자세히 보기"
Cohesion: 0.25
Nodes (9): fillPeek, glintTick, makeVault, openPeek, paintWish, pikaBadge, renderDex, stepPeek (+1 more)

### Community 2 - "히어로 크롬 카드 (v3)"
Cohesion: 0.22
Nodes (8): chromeEnvironment, Detail View, GSAP, makeNormalMap, renderContactShadow, Shuffle Logic, Three.js, Wishlist System

### Community 3 - "팩 열기·위시리스트"
Cohesion: 0.40
Nodes (5): choose, openPack, renderSets, store, toggleWish

### Community 4 - "페이지 구조"
Cohesion: 0.50
Nodes (3): Dex Grid, TCG Pick Section, RGB Vault Effect

### Community 5 - "30주년 데이터 출처"
Cohesion: 0.67
Nodes (3): dogam.app, 30th CELEBRATION (M6a), pokemoncard.co.kr

### Community 6 - "하이클래스팩 등급 출처"
Cohesion: 0.67
Nodes (3): MEGA Dream ex (M2a), Terastal Festa ex (SV8a), PokeNinJapan

## Knowledge Gaps
- **57 isolated node(s):** `Three.js`, `GSAP`, `chromeEnvironment`, `renderContactShadow`, `makeNormalMap` (+52 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 59 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What connects `Three.js`, `GSAP`, `chromeEnvironment` to the rest of the system?**
  _57 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `SV 세트 로더` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._