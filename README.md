# 🛠️ HANGAR · 건프라 조립실 | Gunpla Build Room

> 설명서를 나열하는 대신, **조립하는 시간 자체를 기록하는** 격납고  
> A build-log app for Gunpla: step checklists, work timer, runner tracker, progress photos and a showcase.

[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen?style=flat-square)](https://metasongi.github.io/gunpla-build-room/) ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square) ![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat-square)

🌐 **Live:** https://metasongi.github.io/gunpla-build-room/

![격납고 화면](docs/hangar.png)

---

## 왜 새로 만들었나

이전 "건프라 조립실"은 **도면 · 조립 방법 · 등급 종류만 나열**돼 있어서, 정보는 있지만 만드는 재미가 느껴지지 않았습니다.
HANGAR는 "설명서 뷰어"가 아니라 **조립대 옆에 세워 두는 작업 파트너**를 목표로 합니다.

| 이전 | HANGAR |
|---|---|
| 등급·도면 목록 | 내 키트가 들어오는 **격납고(BAY-01, 02…)** |
| 읽기 전용 설명 | 단계별 **체크리스트** + 진행률 링 |
| 시간 개념 없음 | **작업 타이머**, 누적 시간, **연속 출격일**, 남은 시간 예측 |
| 원본 설명서·스캔 이미지 게시 | 공식 설명서는 **링크로만** 연결 (저작권 안전) |
| JS 꺼지면 빈 화면, `#/` 라우팅 | JS 없이도 소개가 보이는 HTML, 일반 URL(`?view=`), OG 미리보기 |

## ✨ 주요 기능

- 🏗️ **키트 입고** — 이름 + 등급(EG/SD/HG/30MM/RG/MG/PG)만 넣으면 등급에 맞는 조립 단계 자동 생성 (RG·MG·PG는 내부 프레임 단계 추가)
- ✅ **조립 베이** — 큰 체크박스, 단계 레일, 하단 고정 `이전 / 단계 완료 / 다음` 독, 키보드 ←/→
- ⏱️ **작업 타이머** — 헤더에 라이브 표시, 새로고침해도 유지, 세션별 기록
- 📐 **조립 도면** — 블루프린트 스타일 오리지널 도면에서 지금 조립할 부위(헤드·몸통·팔·다리·백팩·무장·프레임)가 빛나요
- 📖 **한국어 조립 가이드** — 단계·부위마다 실수하기 쉬운 포인트 안내, 설명서 페이지(예: p.6~8) 메모
- 🔗 **반다이 공식 WEB 설명서 연결** — [manual.bandai-hobby.net](https://manual.bandai-hobby.net/)의 키트 주소를 넣으면 조립 중 바로 열기
- 📷 **내 설명서 사진** — 내가 가진 설명서 페이지를 단계별로 찍어 두고 크게 확대해서 보기 (이 기기에만 저장)
- 🔤 **러너 트래커** — A, B, C… 칩으로 다 쓴 러너 표시
- 📸 **진행 사진** — 단계마다 사진 첨부 (기기 안 IndexedDB에 자동 축소 저장)
- ☀️ **화면 유지** — 조립 중 휴대폰 화면이 꺼지지 않게 (Wake Lock API)
- 🏆 **MISSION COMPLETE** — 완성 연출 + 만족도 별점 → **쇼케이스**에 전시
- 🧰 **공구함** — 공구 체크리스트, 조립 팁, 등급 가이드
- 💾 백업 내보내기/불러오기(JSON), 📱 PWA 오프라인 지원

![조립 도면과 가이드](docs/guide.png)

## 🎨 디자인 컨셉

- **격납고 / HUD**: 다크 건메탈 배경 + 블루프린트 그리드, 카드 모서리 HUD 브래킷
- **트리콜로르 포인트**: 시그널 옐로 `#ffd23f` · 레드 `#ff4d3d` · 블루 `#3d7bff`
- **등급별 컬러 코드**: 카드·진행률·체크 색이 등급마다 달라짐
- 경고 스트라이프 섹션 구분, `Chakra Petch` HUD 숫자 + `Pretendard` 본문
- 히어로의 러너 일러스트는 **특정 기체가 아닌 오리지널 범용 부품 형태**

## 🚀 실행 방법

빌드 도구 없이 정적 파일로 동작합니다.

```bash
git clone https://github.com/MetaSonGi/gunpla-build-room.git
cd gunpla-build-room
python3 -m http.server 8000   # → http://localhost:8000
```

> ES 모듈을 쓰기 때문에 `index.html`을 파일로 직접 열면 동작하지 않습니다. 로컬 서버로 열어 주세요.

## 🧪 테스트

```bash
node --test tests/logic.test.mjs
```

`main`에 push하면 GitHub Actions가 테스트 후 GitHub Pages로 자동 배포합니다 (`.github/workflows/pages.yml`).

## 📁 구조

```
index.html            # 화면 뼈대 + OG 메타 + JS 없을 때 소개
style.css             # 격납고/HUD 디자인 시스템
js/logic.js           # 순수 로직 (단계 템플릿, 진행률, 타이머, 연속일) — 테스트 대상
js/store.js           # localStorage(기록) + IndexedDB(사진) + 백업
js/app.js             # 화면 렌더링, 이벤트, 라우팅(?view=)
sw.js                 # 오프라인 캐시
tests/logic.test.mjs  # node:test 단위 테스트
```

## ⚠️ 알아두기

- 데이터는 **이 기기 브라우저에만** 저장됩니다. 기기를 바꿀 땐 백업 내보내기를 써 주세요. 사진은 백업 파일에 포함되지 않습니다.
- 팬이 만든 비공식 도구입니다. 건프라 및 관련 상표의 권리는 각 권리자에게 있으며, 이 저장소는 공식 설명서 이미지나 스캔본을 포함하지 않습니다.
