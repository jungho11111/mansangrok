# 만상록 萬商錄 — Phaser 3 정석 엔진 v1 (2008 클래식 구 거상 톤)

> "PC게임 같은 모바일게임" · 2008년 클래식 구 거상처럼 담백한 쿼터뷰 타일맵 RPG.
> 이 폴더(`/workspace/mansangrok-phaser/`)는 기존 `mansangrok-repo/`(v0.7)와 분리된 **Phaser 3 정석 엔진 v1**이며,
> `jungho11111/mansangrok` `main`(GitHub Pages)에 배포된다 → https://jungho11111.github.io/mansangrok/

## 실행

```bash
cd /workspace/mansangrok-phaser
python3 -m http.server 8080
# 브라우저: http://127.0.0.1:8080/index.html
```
- 진짜 **Phaser 3.86.0** — `vendor/phaser.min.js` 로컬 번들(CDN fallback 없음).
- 네이티브 `<select>` 0개 · 첫 터치 무음(`AudioContext` 는 [소리 켬]을 누를 때만 생성, Phaser 오디오 `noAudio`) · 가로 전용(세로 390×844 → 회전 안내 오버레이).

## 진입 흐름 (타이틀 → 서버 → 3슬롯 → 생성 → 들판)

| 단계 | 화면 (`js/boot.js`, `css/boot.css`, HTML 오버레이) |
|---|---|
| 1 | **타이틀 + 서버 선택** — `萬商錄` 로고, `1. 한양(운영중·추천)` / `2. 북경·3. 오사카·4. 고아(준비중)`, **[게임 시작]**(첫 클릭에 `requestFullscreen()` 안전 자동 시도, 실패해도 정상 진입) + **[전체화면]** |
| 2 | **3슬롯 캐릭터 선택** — 빈 슬롯 클릭 → 캐릭터 생성, 기존 슬롯 선택 → **[입장]**, **[캐릭터 삭제]**(확인 모달), **[돌아가기]** · `localStorage` `ms_v02_<서버>_slot<n>` / `ms_v02_meta` |
| 3 | **캐릭터 생성** — 4개국(조선·명·일본·인도) × 남/녀 8인 초상화, 상호/닉네임(2~8자 한글·영문·숫자), 힘/민첩/생명/지력 보너스 8pt 배분 → **[캐릭터 생성]** 시 슬롯 저장 후 **바로 들판(TownScene) 진입** |

- **전체화면**: 우상단 HUD(`도감 | 소리 끔 | 전체화면`)와 타이틀 **[전체화면]** 버튼 — `requestFullscreen()`/`exitFullscreen()` 안전 가드, 상태에 따라 `전체화면 ↔ 창 모드`.
- **PWA**: `manifest.json`(`display: fullscreen`, `orientation: landscape`, 192/512 아이콘) + `viewport-fit=cover`, `100dvh`.
- 검증: `tools/verify_boot.py` (진입 흐름 27항목 · 전체화면 · 모바일 844×390 · 새로고침 유지/삭제) + `tools/verify.py` (기존 들판·전투 회귀 59항목) + `tools/verify_live.py` (라이브).

## 조작

| 씬 | 조작 |
|---|---|
| 한양 들판 (Town) | 바닥 탭/클릭 = A* 자동 도보 · 좌하단 조이스틱 · WASD/방향키 · NPC/몬스터 무리 클릭 · 좌상단 **[수행원에게 이동]** 자동 도보(현재 퀘스트 목표로) · 우상단 **[도감]** |
| 전투 (Battle) | 바닥 클릭 = 선택 부대 이동 · 적 클릭 = 집중 공격 · `1/2/3/4` 부대 지정(전체는 부대 탭) · 하단 초상화 슬롯 클릭 = 유닛 선택(우상단 상세 카드 갱신) · 우하단 2×4 명령 바: 공격·이동·정지·집결·**주박청음**(마법 저항↓)·**허영갑주**(타격 저항↓)·**예약연사**(각궁수 3연사)·**AUTO** · Space = AUTO |

## 핵심 4대 뼈대

1. **퀘스트 (2008 클래식 초반 4단 사다리)** — `js/data.js` `QUESTS`
   Q1 초보자 군영(수행원) → Q2 산적/늑대 6마리 처치 → Q3 전리품 상재(상재 노인) → Q4 첫 용병 고용/전직(용병소 주인).
   `[수행원에게 이동]`은 현재 목표 NPC(또는 가장 가까운 몬스터 무리)까지 **A* 경로로 자동 도보**하고 도착하면 대화가 열린다.
2. **용병·스킬** — 주인공 + 11기 = 최대 12인 편성(`ROSTER`). 창잡이(지상 타격)·각궁수(지상/공중 원거리)·승려(치유)·도술사(마법, 주박청음)·짐꾼(보조) + 4국 도감 12종(`MERCS`, 전직 트리 포함).
3. **전투 (Phaser 3 WebGL, 원조 거상 구도)** — 밭고랑 들판.
   - **진형**: `우측/우상단 = 아군 3열 대각선`(전열 창잡이 → 중열 상단주·각궁수 → 후열 각궁수·승려·도술사·짐꾼) ↔ `좌측/좌하단 = 적 무리 3열 대각선`. (`data.js ROSTER`, `battle.js ENEMY_SLOTS`)
   - **좌상단**: 전투 타이머(`00:00`) · 활성 버프 아이콘(AUTO·예약연사·주박청음·허영갑주 남은 초) · 드랍 로그 `[상단주]님이 [아이템] 1개를 획득하였습니다` · 무리 이름/처치 수.
   - **상단 중앙**: 처치 순간 황동 프레임 드랍 팝업(`◆ [아이템] 1개 ◆`).
   - **우상단**: 선택된 유닛 상세 카드 — 작은 초상화 + 이름/Lv + HP/MP 바 + 공격력/방어력.
   - **하단 3단 클래식 바**: 좌 마름모 미니맵 · 중앙 정사각 초상화 12슬롯(얼굴 중앙 크롭) · 우 2×4 명령 아이콘 바, 그 위 부대 탭.
   - 유닛 머리 위 **딱 `Lv.N`** 만, 노란 세로 데미지 숫자(`-14`, `-22`…), 날렵한 나무 화살(깃털·작은 쇠촉, 64×12, 비행 각도 회전·반투명), 흙먼지, 지상/공중 속성 구분, AUTO, 부대 지정.
   - **겹침 방지**: 지상 유닛 최소 간격(분리 반경 58px) + 같은 적을 치는 근접 유닛은 둘레(링)에 자리를 나눠 선다. 인간형은 전원 키 100px(`TARGET_H`)로 통일 — 주인공 8방향 셀(0.85×160≈100px)과 같은 등신.
4. **도감 (3단 백과)** — 몬스터 도감(저항·출현 위치·드롭) / 용병·장수 도감(국적·계열·주력 스탯·전직 트리) / 장비 도감(착용 레벨·계열·효과).

## 주인공 8방향 스프라이트 (Blender 3D→2D 베이크)

`assets/sprites8/`에 Blender 4.5로 구운 8방향 시트 3종이 들어 있다 (Quaternius CC0 + 절차 생성 조선 갓·장창):

| 시트 | 프레임 | 방향 | fps | 앵커 `anchor_px` | 월드 배율 보정 |
|---|---|---|---|---|---|
| `hero_walk.png/.json` | 8프레임 × 8방향 (1280×1280) | S,SW,W,NW,N,NE,E,SE | 10 | `[80, 124.89]` | 1.0 |
| `hero_idle.png/.json` | 4프레임 × 8방향 (640×1280) | 〃 | 6 | `[80, 124.89]` | 1.0 |
| `hero_attack.png/.json` | 6프레임 × 8방향 (960×1280) | 〃 | 10 (1회) | `[80, 116.7]` | **1.223** |

- 셀 160×160, row-major(행 = 방향, 열 = 프레임). `anchor_px` = 발 접지점(월드 원점)의 셀 픽셀 좌표.
- `MSR8.apply(sprite, key, anim, dir, baseScale, curAnim)` 가 **텍스처 전환 · origin(발 앵커) · `baseScale × world_scale_correction` · 애니메이션 재생**을 한 번에 처리한다.
  → 걷기↔대기↔공격 전환 시 발이 뜨지 않고(앵커가 발 접지점), 공격 시트만 카메라 ortho 3.4로 구워 작게 나오므로 ×1.223 로 되돌려 **크기가 튀지 않는다**.
- `assets/sprites8/manifest.json`:
  ```json
  { "sheets": [
    { "key": "hero", "anim": "walk",   "png": "assets/sprites8/hero_walk.png",   "json": "assets/sprites8/hero_walk.json" },
    { "key": "hero", "anim": "idle",   "png": "assets/sprites8/hero_idle.png",   "json": "assets/sprites8/hero_idle.json" },
    { "key": "hero", "anim": "attack", "png": "assets/sprites8/hero_attack.png", "json": "assets/sprites8/hero_attack.json" } ] }
  ```
  `BootScene.preload()` 첫 줄의 `MSR8.initFromManifest(this)` 가 자동 큐잉 → `create()` 의 `MSR8.attachQueued(this)` 가 프레임(`d{DIR}_{f}`)과 애니메이션(`hero_walk_{DIR}` 등)을 등록.
- **들판(Town)**: 이동 벡터로 8방향 결정 → 걷기, 멈추면 마지막 방향의 대기. **전투(Battle)**: 주인공(`cls === 'hero'`)이 걷기/대기/공격(타겟 방향) 애니메이션을 재생. 다른 용병·적은 기존 2D 스프라이트.
- 시트가 없으면 절차형 2D 프리뷰로 자동 폴백한다.

## 맵 · 연출

- **선 없는 seamless 쿼터뷰 타일맵**: `tools/paint_maps.py` 가 64px 타일 그리드(충돌·A*용)를 의미 그리드로 받아 **하나의 회화 바닥 이미지**(`assets/maps/town_ground.jpg` 2432×1792, `battle_ground.jpg` 1792×1024)로 굽는다. 흙길·밭고랑 경계는 유기적 노이즈 마스크로 블렌딩 → **타일 격자선 0%**.
- **자연 곡선 시냇물**: `RIVER_PTS` 제어점을 코사인 보간한 완만한 S자 곡선(`river_cx(y)`), 폭도 `river_half(y)` 로 은은하게 변한다. 성벽 틈(y=384)·나무다리(y≈800) 구간은 중심을 1120에 두어 벽·다리와 정확히 맞물린다.
  - 물 타일(`w`)·물 타일스프라이트 마스크(`river.poly`)·충돌 그리드가 **같은 곡선 함수**에서 나와 물 위를 걷거나 다리가 뜨지 않는다. 다리 타일(`b`) 3줄 × 3칸, 동쪽 길은 물을 피해 A* 가 다리로만 건넌다.
  - 둑을 따라 **갈대 31포기**(바람 ±5.5° 스웨이, 통과 가능)와 **조약돌 12개**(`bank_rocks`, 통행 무관 장식), 바닥에 둑 돌 링을 그린다.
- **살아 움직이는 맵**: 흐르는 시냇물(TileSprite+폴리곤 마스크), 구름 그림자 6장, 바람에 흔들리는 갈대·나무.
- **Y-sorting**: 모든 오브젝트·캐릭터의 depth = 발 위치(`y`).
- **타일 충돌 & A***: `js/util.js` `findPath()` — 8방향 A*, 모서리 끼임 금지. 물(`w`)·장애물(`x`)은 막히고 다리 타일(`b`)로만 건넌다. 성문 통로(1타일)로 마을 안팎을 오간다.

## 폴더 구조

```
mansangrok-phaser/
├─ index.html            # HUD DOM + 스크립트 로드
├─ vendor/phaser.min.js  # Phaser 3.86.0 로컬 번들
├─ css/game.css          # 다크우드 클래식 HUD (데스크톱/844×390/세로 회전 안내)
├─ js/
│  ├─ data.js            # 몬스터·용병/장수·장비·퀘스트·편성 12인(아군 우측 대각선 진형 좌표)
│  ├─ util.js            # A* 길찾기, 좌표, 사운드(첫 터치 무음), 토스트
│  ├─ eightdir.js        # 8방향 시트 로더 훅 (manifest → preload → 프레임·애니메이션, 발앵커·배율 보정)
│  ├─ hud.js             # DOM HUD, 마름모 미니맵, 조이스틱, 대화, 전투 타이머·버프·드랍로그·팝업·유닛카드
│  ├─ codex.js           # 3단 도감 모달
│  ├─ town.js            # TownScene (들판 · 곡선 시냇물 · 8방향 주인공)
│  ├─ battle.js          # BattleScene (12인 전투 · 대각선 진형 · 8방향 주인공 공격)
│  └─ main.js            # BootScene, 전역 상태, Phaser 설정
├─ assets/
│  ├─ sprites/           # AI 생성 → 흰 배경 컷아웃한 스프라이트 26종 (+ wall/fence 이음 타일)
│  ├─ sprites8/          # 주인공 8방향 시트 3종 + manifest.json
│  ├─ portraits/         # 정사각 초상화 (머리 자동 검출 크롭 — 얼굴 중앙)
│  ├─ icons/             # 2×4 명령 아이콘 8종
│  ├─ fx/                # water, cloud, dust, arrow(64×12), slash, ring, ring_red, shadow
│  ├─ maps/              # *_ground.jpg + *_map.json (terrain · objects · reeds · bank_rocks · packs · river)
│  └─ raw/               # AI 원본 — 배포 제외
└─ tools/                # 생성·검증 스크립트 — 배포 제외
   ├─ gen_batch1.sh / gen_batch2.sh   # `images` 로 원본 아트 생성
   ├─ build_sprites.py                # 흰 배경 컷아웃·리사이즈·초상화(head-detected crop)·아이콘 분할
   ├─ paint_maps.py                   # 바닥 회화 타일맵·곡선 강둑·FX 텍스처·맵 JSON 생성
   ├─ verify.py                       # Playwright 전체 검증 + 산출물 캡처 (59항목)
   ├─ verify_quests.py                # Q3/Q4 대화 흐름 검증
   └─ contact_*.png / verify_results.json / shots/
```

## 맵 데이터 (`assets/maps/town_map.json`)

```jsonc
{
  "tile": 64, "cols": 38, "rows": 28,
  "terrain": ["ggg..w..b..x..", ...],   // g 풀 r 흙길 f 밭고랑 b 나무다리 w 물 x 장애물
  "river": { "cx": 1120, "half": 96, "pts": [[y,x],...], "poly": [[x,y],...] },
  "spawn": { "x": 608, "y": 472 },
  "gate": { "x": 608, "y": 404 },
  "walls": [ { "x0": 0, "x1": 1024, "y": 384 }, ... ],
  "bridge": { "x": 1088, "y": 800, "w": 384, "h": 123, "depth": 706 },
  "objects": [ { "kind": "thatched_house", "x": 215, "y": 305, "w": 236, "h": 191 }, ... ],
  "reeds":   [ { "kind": "reeds", "x": 994.5, "y": 120, "s": 1.08, "flip": true }, ... ],
  "bank_rocks": [ { "x": 988.0, "y": 173.0, "s": 0.51, "flip": true }, ... ],
  "npcs":    [ { "id": "guide", "kind": "spearman", "name": "수행원", "x": 200, "y": 540 }, ... ],
  "packs":   [ { "id": "p2", "name": "산적과 늑대", "x": 1580, "y": 940, "members": ["bandit", ... 9기] }, ... ]
}
```
`terrain` 의 걸을 수 있는 문자: `g r f b`. 물(`w`)·장애물(`x`)은 A* 가 피한다.

## 검증 (`tools/verify.py`)

```bash
LD_LIBRARY_PATH=/workspace/.pwlibs/usr/lib/x86_64-linux-gnu python3 tools/verify.py
```
- 데스크톱 1280×720 · 모바일 가로 844×390 · 세로 390×844(회전 안내) 3환경.
- 결과: **59/59 PASS** (`tools/verify_results.json`), 콘솔/페이지/요청 에러 0, `<select>` 0, 첫 터치 전 `AudioContext` 0.
- 추가 확인: 8방향 시트 로드·방향/프레임 전환(걷기 N→W→대기), 전투 주인공 걷기·공격·대기 + 공격 전환 시 앵커(116.7)·×1.223 배율, 강둑 곡선 스팬 ≥ 250px·물 타일 열 이동·다리/길 물 침범 0, 아군 우측/적 좌측 대각선 진형, 유닛 등신 100px 통일, 최소 간격 ≥ 30px, 타이머·버프 아이콘·드랍 로그/팝업·유닛 카드.
- 산출물: `downloads/mansangrok_phaser_v1_town_field.png` · `_battle.png` · `_codex.png` · `_mobile.png`.
- 라이브: `tools/verify_live.py` → `downloads/mansangrok_phaser_live_town.png` · `_live_battle.png` · `_live_mobile.png`.
- 추가: `tools/verify_quests.py` — Q3 상재(전리품 판매)·Q4 용병 고용/전직 대화 흐름 PASS.

## 한계 · 다음 단계

- **8방향 시트는 주인공(상단주)만** — 다른 용병 11기·적은 기존 단일 2D 스프라이트(키 100px 통일). 같은 파이프라인(`work/sprite_bake_proto/`)으로 8방향 양산 후 `manifest.json` 에 `key` 만 추가하면 `MSR8` 로더가 그대로 받는다.
- 전투 맵은 1종(밭고랑 들판) 공용, 몬스터 무리 5종은 같은 맵에서 구성만 달라진다.
- 도감 12용병은 조선 중심 + 3개국 대표 3종(48종 전체 확장은 다음 단계).
- 사운드는 [소리 켬] 시 간단한 WebAudio 신스 효과음만 제공 (BGM 없음).
