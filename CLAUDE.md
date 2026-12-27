# 무스 테스트 등급표 (car-handling-grades)

휠베이스 6단계 × 지상고 4단계, 24개 등급별로 KM77 무스 테스트(maniobra de esquiva) 1위 차량을 보여주는 정적 웹페이지. Vercel에 `public/`을 배포한다.

## 규칙 (사용자가 정한 것)
- 순위 기준: KM77 무스 테스트 통과 속도. **최저 속도 기준 없음**: 속도와 상관없이 칸마다 KM77 1위를 보여 준다(사용자 지시 2026-12-10, 그 전에는 77km/h 이하 제외 `MIN_KMH = 78`). 칸 표와 칸 상세 모두 **칸 1위 1대만** 보여 준다(사용자 지시 2026-12-10). 같은 속도면 오토뷰 1위와 같은 순서: 구동 방식 후륜 > 전륜 > 4륜(`data/km77_drive.json`, 바디코드 규칙은 아래 오토뷰와 같음, 모르면 맨 뒤) → 짧은 휠베이스 → 가벼운 공차중량(KM77 `weight_kg`, 모르면 맨 뒤) (`grade.mjs` `byRank`). 갱신 때 칸 1위가 같은 속도로 여러 대면 그 차들의 `drive`를 `km77_drive.json`에 채운다.
- 칸 상세의 KM77 차에는 KM77이 그 시험에 쓴 타이어(모델·규격)와 공차중량을 표시한다. 타이어는 `scripts/fetch_tires.mjs`가 차량별 시험 페이지(`…/mediciones-propias`)의 "Neumáticos" 줄에서 읽어 `data/km77_tires.json`에 넣는다(읽은 페이지는 건너뜀, update.mjs가 호출, 나누는 규칙을 고치면 `--resplit`, 사용자 지시 2026-11-28).
- 보기 전환(사용자 지시 2026-11-29): 표 위 버튼으로 **안정성**(KM77 무스, 기본)과 **민첩성**을 바꾼다(마지막 선택은 브라우저 `localStorage` `moose-view`). 민첩성 보기는 칸 대표 = 오토뷰 핸들링 1위 1대(최저 등급 기준 없음 — 2026-12-10 사용자 지시로 '좋음 이상' 조건을 없앴고, 그래서 `autoview_compare.mjs`는 등급을 넣은 차를 모두 칸에 넣는다. `report/template.html` `bestAv`: 핸들링이 같으면 기본 안정성은 보지 않고 바로 구동 방식 → 휠베이스 → 공차중량 순, 사용자 지시 2026-12-10), 칸 색 = 핸들링 등급(나쁨~훌륭함), 그 아래 칩 = Quattroruote 마른 노면 선회 중 차선 변경 102km/h 이상 중 칸 1위(동률 모두, `build_page.mjs` 칸의 `qa`). 오토뷰 등급과 4R 속도를 섞어 순위를 매기지 않는다. 상세에는 참고로 KM77 무스 1위를 적는다.
- 등급 경계: 아래 값 포함. 휠베이스 <2600 / 2600–2699 / … / ≥3000, 지상고 <150 / 150–174 / 175–199 / ≥200 (공식 자료가 적어 5단계에서 4단계로 줄였다: ~149와 200~은 유지하고 그 사이 3칸을 2칸으로 합침, 2026-11-01).
- 보라색: Quattroruote · 오토뷰가 그 등급 1위와 비교해 "비슷하다 / 더 좋다"고 한 차 → `data/peer_mentions.json`. 직접 인용 금지, 검색 결과 요약만. 방향이 반대(1위가 더 좋음)거나 세대가 다르거나 출처가 두 사이트가 아니면 넣지 않는다. Consumer Reports는 객관적인 측정 기록이 없어서 표시 자료(보라색 포함)에는 쓰지 않고, 휠베이스·지상고 등 제원을 찾는 용도로만 쓴다(사용자 지시 2026-11-15).
- 호박색: KM77 값은 없지만 Quattroruote 공개 YouTube 안정성 시험(재생목록 "Prove di stabilità")에서 평가가 좋아 비슷하거나 나을 것으로 예상한 차 → `data/qr_expected.json` (차 자신의 제원 등급 칸, `confidence` 필수). 같은 세대를 KM77이 77km/h 이하로 측정했으면 KM77 값을 우선해 넣지 않는다. 기준점: Opel Astra L = Quattroruote 젖은 노면 88km/h·4성 ↔ KM77 76km/h.
- 호박색 실선(측정값): Quattroruote 영상 결과 화면의 **통과 속도만**(마른 노면 선회 중 차선 변경 / 젖은 노면 이중 차선 변경, 별점은 넣지 않음 — 사용자 지시). 속도는 사용자가 입력 페이지 `/quattroruote`(사이트, 관리자 키)에서 넣거나(아래 "Quattroruote 입력"), 사용자가 지정한 영상만 Claude가 Chrome으로 읽는다(77개 전부 하지 않음, 2026-11-15). 속도 `data/qr_ratings.json`(영상 ID별, `by: user|claude`) + 제원 `data/qr_cars.json`(Claude가 채움: `car`, `short`, `wb`, `gc`, `gc_label`(공식 값 없을 때 범위 표시), `gc_source`, `km77`(같은 세대 KM77 값 문구), `extra`) → `scripts/qr_lib.mjs`가 합쳐 두 속도와 제원이 다 있는 차만 차 자신의 제원 칸에 칩 `4R 이름 마른/젖은`과 칸 상세 목록으로 표시. 순위·색에는 쓰지 않고, KM77 값이 77km/h 이하여도 측정값은 보여준다. 마른 노면 102km/h 이상 **또는** 젖은 노면 78km/h 이상인 차만 표시하고(둘 중 하나만 넘어도 표시, 사용자 지시 2026-11-22, 이전 기준 96·72 둘 다), **안정성 보기**에는 젖은 노면 78km/h 이상 중 칸마다 **젖은 노면 1위 1대**(칩 `4R 이름 젖은 NN`, 칸의 `qm`), **민첩성 보기**에는 마른 노면 102km/h 이상 중 **마른 노면 1위 1대**(칸의 `qa`)만 표시한다(사용자 지시 2026-12-10, 그 전에는 두 1위를 함께·동점 모두). 같은 속도면 오토뷰 1위와 같은 순서(구동 방식 → 휠베이스 → 무게, `build_page.mjs` `tieOrder`, `qr_cars.json`에 `drive`·`kg`). Claude가 영상을 읽을 때: canvas로 프레임을 모아 한 장으로 보기(유튜브 `/watch` 영상 화면만, 자막 아님). 2025년 이후 영상은 결과 카드 "Stabilità su asciutto/sul bagnato", 그 전은 화면 왼쪽 아래 `NN km/h` 또는 큰 숫자 `NN km/h VOTO`. 새 형식의 '마른 노면 직선 이중 차선 변경'은 `extra`에 적는다.
- 파란색: 오토뷰 YouTube 로드테스트의 핸들링·기본 안정성(긴급 회피) 등급(나쁨 < 부족 < 보통 < 좋음 < 훌륭함, 사이 값 포함 9단계)으로 비교. 등급은 화면에만 나와서 사용자가 사이트의 입력 페이지 `/autoview`에 입력한다 (아래 "오토뷰 입력"). 판정은 `scripts/autoview_compare.mjs`: 기준차(오토뷰도 평가했고 KM77도 측정한 같은 모델·세대, `data/autoview_cars.json`의 `anchor: true`) 중 **대상 차와 같은 칸(휠베이스×지상고 등급)에 속한 차만** 기준차가 되고(2026-11-01 사용자 지시), 그중 KM77 속도가 그 칸 1위 이상인 차가 있고, 대상 차의 두 등급이 그 기준차 이상이면 파란색. 같은 세대 KM77 기록이 있는 차(`km77` 지정)는 KM77 값을 우선해 비교하지 않는다. **안정성 보기**의 오토뷰 칩(`AV 이름 안정성 등급`)과 칸 상세는 **기본 안정성(긴급 회피)이 가장 높은 차 1대**만(기본 안정성 좋음 이상, `stabAv`: 같으면 구동 방식 → 휠베이스 → 공차중량 → 최근 영상, 사용자 지시 2026-12-10, 그 전에는 파란색 판정 차 전부를 칩으로 보였다). 파란색 판정 문구는 그 1대의 칸 상세에만 남는다. 칸 상세 화면(`report/template.html`)은 KM77 1위 1대만(2026-12-10부터, 그 전에는 1km/h 아래 단계까지), 오토뷰는(민첩성 보기) 핸들링이 좋음 이상인 차 중 핸들링 최고 차, 같으면(2026-12-10부터 기본 안정성은 비교하지 않음) **구동 방식**(후륜 > 전륜 > 4륜, 모르면 맨 뒤 · `autoview_cars.json`의 `drive`: `R`/`F`/`A`, 사용자 지시 2026-11-22), 그다음 휠베이스가 짧은 차, 그다음 공차중량이 가벼운 차(그래도 같으면 최근 영상) 순으로 **1대만** 보여준다(사용자 지시 2026-11-15). 새 오토뷰 차의 `drive`는 갱신 때 클아가 채운다. 시험한 트림이 아니라 **같은 바디코드**로 분류한다: 그 바디코드에 2륜 버전이 있으면 그 2륜 방식(R/F, 어느 시장이든), 2륜 버전이 없을 때만 4륜 `A`(예: RAV4 하이브리드 AWD → F, 911 터보 S → R, 사용자 지시 2026-11-22). 공차중량은 KM77 값, 없으면 `autoview_cars.json`의 `kg`(`kg_src`). 오토뷰 기록은 2024-05-18(2024 혼다 어코드 하이브리드 영상)부터만 쓰고 그 이전은 지운다(`autoview_list.mjs`의 `MIN_DATE`). 표시 차량의 제원 등급은 KM77 제원 또는 제조사 값(`wb`/`gc`/`src`)으로 정한다. 영상 목록: `scripts/autoview_list.mjs` → `data/autoview_videos.json`.
- 오토뷰 영상 제목에 `&`가 있으면 차 두 대로 나눈다 (`scripts/autoview_lib.mjs` `splitTitle`): 뒤 차에 연식이 없으면 앞 차 연식, 브랜드가 없으면 앞 차 브랜드를 붙인다 (`2025 마세라티 그란투리스모 & 그란카브리오` → `2025 마세라티 그란카브리오`). `vs`는 뒤가 브랜드로 시작할 때만 나눈다. 타이어 비교 영상은 뺀다. 나뉜 차의 입력 키는 `<영상id>.1`, `<영상id>.2`.
- 지상고: KM77 제원 값 우선, 없으면 `data/gc_manual.json`(출처 표기). 제조사 제원표 기준인 **빈 차(무적재) 지상고**를 쓴다. 출처가 적재 값과 빈 차 값을 함께 주면 빈 차 값을 쓴다(사용자 지시 2026-11-15). Mercedes(-AMG)는 총중량(최대 적재) 기준 값만 공개하므로 그 값을 빈 차 값으로 쓰지 않고, CarExpert·CarsGuide의 "unladen" 값을 쓴다. KM77 값이 빈 차 기준이 아니라고 확인되면 `gc_manual.json` 항목에 `"override": true`를 넣어 KM77 값 대신 쓴다(`grade.mjs`). 등급 경계 ±10mm 안의 추정치는 웹 검색으로 검증하고 `gc_source`를 `verified (...)`로.
- 올리브색(사용자 지시 2026-11-29): auto motor und sport 측정값. 사용자가 GrabTxt로 받아 `data/raw/refs/auto-motor-und-sport.de/`에 둔 기사에서 **18m 슬라럼과 이중 차선 변경(둘 다 ESP 켬) 통과 속도**만 뽑아 `data/ams_tests.json`에 넣는다(사실·출처 URL만, 본문 인용 금지). 제원 칸은 차 자신의 제원으로 정한다(KM77 제원 우선, 없으면 제조사 빈 차 값 · CarExpert·CarsGuide unladen, 경계 ±10mm는 검색으로 검증, AMS 표의 Bodenfreiheit는 쓰지 않음). 성격대로 나눈다(사용자 지시 2026-12-10): **안정성 보기**에는 최저 기준 없이 칸마다 **이중 차선 변경 1위 1대**(칩 `AMS 이름 차선변경 NN.N`, 칸의 `am`), **민첩성 보기**에는 **18m 슬라럼 1위 1대**(칩 `AMS 이름 슬라럼 NN.N`, 칸의 `as`)와 칸 상세. 같은 속도면 오토뷰 1위와 같은 순서(구동 방식 → 휠베이스 → 무게, `tieOrder`, `ams_tests.json`의 `drive`·`kg`). 그 전(2026-11-29)에는 안정성 보기에 슬라럼 1위와 차선 변경 1위를 함께·동률 모두 보였다. 순위·색에는 쓰지 않는다. 새 기사가 들어오면 `node scripts/ams_extract.mjs`가 아직 안 넣은 표 값을 보여 준다(GrabTxt 저장 형식 `.txt`·`.md` 둘 다 읽음, 본문에만 있는 값은 직접 읽는다).
- 템플릿의 `<!--PRIVATE-->…<!--/PRIVATE-->` 구간(어떻게 뽑았나 · 읽을 때 주의할 점 · 7개 사이트 활용 범위)은 사용자만 보는 내용이라 공개 페이지(public/)에서는 빌드 때 빠진다. 방법·출처 설명을 새로 쓸 땐 이 구간 안에 넣는다.
- 칸 상세 정보의 출처 링크와 `추정`·`검증` 지상고 표시는 공개 페이지에도 남긴다 (사용자 결정).
- 답변은 한국어. 사용자는 Claude를 "클아"라고 부른다.

## "등급표 갱신해줘" 절차
1. `node scripts/update.mjs` — `data/state.json`의 `lastUpdated` 이후에 생긴 것만 수집:
   KM77 매거진 새 글(링크된 차량 페이지), 최근 연식 새 세대 페이지(이미 확인한 404는 `state.km77.probed`로 건너뜀), Quattroruote 재생목록의 새 영상(`state.qr.seenVideoIds`에 없는 것).
   세대 페이지는 시험한 버전 하나만 보여 주므로, 비교표(detalle)의 버전 ID를 따라 다른 시험 버전도 읽는다(`crawl_versions.mjs` → `merge_versions.mjs`, 읽은 비교표는 `data/km77_detalle_done.json`에 기록돼 다음엔 건너뜀).
   KM77 데이터 표에 없고 기사·영상에만 있는 기록은 `data/extra_cars.json`에 수동 추가(출처 필수). `scripts/find_article_moose.mjs`로 시승기 본문에서 찾을 수 있다.
   `--recheck`를 붙이면 최근 3년 페이지 중 무스 값이 비어 있던 것도 다시 읽는다.
   Quattroruote 새 시험 영상은 `scripts/qr_list.mjs`(update.mjs가 호출)가 재생목록 + 채널 검색 페이지(`/@QuattroruoteIt/search`, robots.txt 허용) + 최신 업로드에서 찾는다. **Claude는 여기에 더해 웹 검색으로 최근 Quattroruote 안정성 시험("Quattroruote prova di stabilità", "test strumentali stabilità" + 최근 차 이름)을 찾아**, 목록에 없는 영상이 있으면 `node scripts/yt_meta.mjs <id> >> data/qr_stab_meta.jsonl`로 넣고(state.qr.seenVideoIds에도 추가) 사용자에게 새 시험 영상 목록을 알려 입력 페이지에서 속도를 넣게 한다 (사용자 지시, 2026-11-15).
   `data/raw/refs/auto-motor-und-sport.de/`에 새 기사가 있으면 `node scripts/ams_extract.mjs`로 새 측정값을 확인해 `data/ams_tests.json`에 넣는다. 그리고 웹 검색으로 새 AMS 비교 시험을 찾아 `data/ams_wanted.json`에 넣고, 빌드 뒤 사용자에게 `/ams`에서 받을 기사 수를 알린다(아래 "auto motor und sport 받을 기사").
   그다음 `node scripts/autoview_list.mjs`(새 오토뷰 영상), `node scripts/autoview_sync.mjs`(사이트에 입력한 등급 ↔ `data/autoview_ratings.json`), `node scripts/input_sync.mjs`(사이트에 입력한 Quattroruote·Teknikens 속도 ↔ `data/qr_ratings.json`·`data/tv_ratings.json`)를 돌린다. 클아가 로컬 파일에 값을 넣었으면 빌드 전에 `input_sync.mjs`로 사이트에도 올린다.
2. `data/pending_review.md`를 읽고 처리:
   - 새 차 중 지상고가 없는 차(속도 기준 없음, 칸 1위가 될 수 있는 차부터) → `data/gc_manual.json`에 값 추가(경계값이면 검색으로 검증).
   - 새 Quattroruote 영상 → 사용자에게 알려 `/quattroruote`에서 속도 입력. 설명이 뚜렷하면 `data/qr_expected.json`(호박색 점선 예상) 후보로도 검토하되, 측정값이 들어오면 예상보다 측정값을 우선(같은 영상에 측정값이 있으면 예상 항목은 화면에 표시하지 않음, `build_page.mjs`, 사용자 지시 2026-11-15).
   - 빌드 출력 `quattroruote: no specs …`(또는 pending의 "제원이 없는 차")에 나온 영상은 `data/qr_cars.json`에 제원을 넣는다(KM77 제원 우선, 경계 ±10mm는 검색으로 검증).
   - 새 1위가 생긴 등급 → 오토뷰 / Quattroruote 비교 평가를 검색해 `data/peer_mentions.json` 갱신.
   - 오토뷰: 빌드 출력의 `autoview: no specs …`에 나온 차는 `data/autoview_cars.json`에 `km77`(같은 세대 KM77 차 이름) 또는 `wb`/`gc`/`src`를 넣는다. 같은 모델·세대를 KM77이 측정했으면 `anchor: true`로 기준차가 된다.
   - 새 차 이름이 칸에 길게 나오면 `scripts/build_page.mjs`의 `SHORT` 목록에 짧은 이름 추가.
3. `node scripts/build_all.mjs` — 중복 제거 → 등급 계산 → `public/index.html` 생성, `data/changelog.json`에 변경 기록, `lastUpdated`를 오늘로. (`--dry`는 기록 없이 빌드만)
4. 사용자에게 변경 내용(추가/제외 차량, 새 표시)을 보여주고 배포 확인을 받은 뒤 배포 (아래).
5. `git add -A && git commit` (커밋 메시지 영어) 후 `git push` (주간 배치가 GitHub에서 돌므로 push까지 해야 한다).

## 주간 자동 갱신 (GitHub Actions, 사용자 지시 2026-12-10)
- 사용자가 입력 페이지(`/quattroruote`, `/teknikens`, `/autoview`)에 넣은 값은 **매주 월요일 09:00(KST)** GitHub Actions `.github/workflows/weekly-sync.yml`이 반영한다. 사용자 PC에서 돌리지 않는다(사용자 지시). Actions 탭 "Run workflow"로 바로 돌릴 수도 있다.
- 새 영상 목록(2026-12-28 고침): `list_new.mjs`가 오토뷰·Quattroruote·Teknikens Värld 새 영상을 찾아 입력 페이지에 넣고, 입력할 자료 목록을 실행 요약에 적는다. GitHub 서버에서는 YouTube 웹 페이지가 불완전하게 와서 새 영상을 놓쳤기 때문에 YouTube Data API(`yt_api.mjs`, Secret `YOUTUBE_API_KEY`)를 쓴다. 키가 없거나 목록을 못 읽으면 반영·배포는 그대로 하고 마지막에 실행을 실패로 표시한다. 로컬은 키 없이 예전 방식. AMS 받을 기사는 배치가 찾지 않는다(자동 수집 금지, 클아가 갱신 때 검색).
- 순서: `list_new.mjs`(실패해도 계속) → `autoview_sync.mjs` → `input_sync.mjs` → `build_all.mjs --batch` → `vercel deploy --prod`(매번) → main에 커밋·push(`weekly-sync[bot]`).
- `autoview_list.mjs`는 YouTube가 제목을 주지 않으면 저장된 제목을 그대로 쓴다(GitHub 서버에서 첫 실행 때 영상 40개가 빠졌던 일, 2026-12-10). 목록이 줄면 먼저 의심한다.
- `--batch`는 변경 기록을 남기고 `state.lastSynced`만 오늘로 바꾼다. `lastUpdated`는 그대로 둔다(update.mjs가 그 날짜 이후 KM77 등을 모으므로). 페이지의 "마지막 갱신"은 둘 중 늦은 날짜.
- GitHub에는 `data/raw/refs/`(GrabTxt, gitignore)가 없어서 배치는 `public/ams.html`을 다시 만들지 않는다(커밋된 페이지 유지).
- 제원이 없는 새 차(`qr_cars.json`·`tv_cars.json`·`autoview_cars.json`)는 배치가 채우지 못하고 실행 요약에 "NEEDS SPECS"로 남긴다. 다음 "등급표 갱신해줘" 때 클아가 `gh run list --workflow weekly-sync` / `gh run view <id>`로 확인해 채운다.
- 저장소 Secrets: `BLOB_READ_WRITE_TOKEN`, `ADMIN_KEY`(`.env.local`과 같은 값), `VERCEL_TOKEN`(사용자가 Vercel에서 만든 토큰), `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`(`.vercel/project.json`), `YOUTUBE_API_KEY`(사용자가 Google Cloud에서 만든 YouTube Data API v3 키).
- **작업 시작 전 `git --git-dir=C:/Users/esmar/.gitdirs/car-handling-grades pull`** — 배치가 main에 커밋하므로 NAS 작업 폴더가 뒤처질 수 있다.

## 배포
- **NAS 점검**: 세션 시작 때, 그리고 쓰기·git·배포가 이상하게 실패하면 먼저 `powershell -NoProfile -ExecutionPolicy Bypass -File W:\개발\tools\nas-check.ps1 -Path W:\개발\car-handling-grades`를 실행한다(0 = 정상, 1 = 쓰기 실패, 2 = NAS 연결 안 됨, 끊겼으면 다시 연결해 준다). `Z:`(ipDISK Drive)는 덮어쓰기를 잃어버리므로 쓰지 않는다(상위 `개발/CLAUDE.md` "NAS 작업 폴더").
- **작업 폴더 예외**: 이 앱은 상위 규칙의 `C:\dev\<앱>` 예비 방식을 쓰지 않고 NAS 폴더 `W:\개발\car-handling-grades`(2026-11-29부터 `Z:` 대신, `core.worktree`도 `W:/개발/car-handling-grades`로 바꿈)에서 바로 빌드·git 커밋·push·배포한다. `C:\dev\car-handling-grades`는 만들지 않는다(사용자 지시 2026-11-22). 이 NAS는 있는 파일 위로 이름 바꾸기(rename 덮어쓰기)를 막아서 `.git`을 NAS에 두면 git이 config·index·객체를 못 쓴다(`File exists`, `insufficient permission`). 그래서 git 데이터는 로컬 `C:/Users/esmar/.gitdirs/car-handling-grades`에 두고(`core.worktree` = 이 NAS 폴더, `core.autocrlf=input`), git 명령은 항상 `git --git-dir=C:/Users/esmar/.gitdirs/car-handling-grades <명령>`으로 NAS 폴더에서 실행한다(2026-11-22). NAS 폴더의 빈 `.git` 폴더는 지워지지 않아 남아 있을 뿐이고 쓰지 않는다. 같은 이유로 NAS에서 `sed -i`도 실패하므로 파일 수정은 Edit 도구나 node로 하고, 쓴 뒤 내용을 다시 확인한다.
- Vercel 프로젝트는 `public/`을 정적 파일로 서빙한다 (`vercel.json`).
- 방식: Vercel CLI 직접 배포 (GitHub 연동 없음). 계정 itinerary-git, 프로젝트 moose-grade, 주소 https://moose-grade.vercel.app, 사용자 도메인 https://steer.leebotong.com (2026-11-29 연결: Vercel 프로젝트 도메인 + 가비아 DNS `A steer 76.76.21.21`, util과 같은 방식)
- 명령: `npx vercel deploy --prod --yes` (프로젝트 폴더에서). `.vercelignore`가 public/, api/, package*.json, scripts/autoview_lib.mjs만 올린다.
- 배포 후 `curl -s https://moose-grade.vercel.app/ | grep 마지막`으로 갱신일 반영 확인.

## 오토뷰 입력 (사용자 전용)
- 페이지 `/autoview` (`report/autoview_template.html` → 빌드 때 `public/autoview.html`). 메인 페이지 하단 "오토뷰 등급 입력" 버튼은 localhost에서 열었거나, 그 브라우저에 관리자 키가 저장돼 있을 때만 보인다.
- 운영: `api/ratings.js`(Vercel 함수)가 비공개 Vercel Blob 스토어 `moose-grade-autoview`에 저장. 헤더 `x-admin-key` = 환경 변수 `ADMIN_KEY`(production, 값은 `.env.local`에도 있음). 키 저장 링크: `https://moose-grade.vercel.app/autoview#key=<ADMIN_KEY>` (한 번 열면 그 브라우저에 저장되고 주소에서 지워짐).
- 로컬: `node scripts/serve.mjs` → http://localhost:5177/autoview , 입력값은 `data/autoview_ratings.json`에 바로 저장(키 불필요).
- 두 저장소는 `node scripts/autoview_sync.mjs`로 맞춘다(나중에 고친 값이 이김). 예전 claude.ai 입력 페이지(artifact 2nAeipTFhLagQpdZTRMdtL)의 값 20건은 2026-10-06에 옮겼고 더 쓰지 않는다.

## Teknikens Värld 입력 (사용자 전용)
- 출처: 공개 YouTube 재생목록 `PLubnNYiL3c4A-eHxarmLZHfszMp7lXaxC`("Moose test videos", `state.tv.playlist`). 기록은 **콘을 쓰러뜨리지 않은 최고 속도** 하나(km/h). 2023년 이후 "Moose test of the week" 영상은 설명의 `Achieved max speed`를 그대로 쓰고(`by: claude`), 그 전 비교 영상은 속도가 말로만 나와 화면 프레임으로 읽을 수 없어서 사용자가 넣는다. Chrome으로 영상을 볼 때 광고가 나오면 건너뛰기 버튼이 뜰 때 누른다(사용자 지시).
- 입력 페이지 https://moose-grade.vercel.app/teknikens (오토뷰와 같은 방식, 사용자 지시 2026-11-15): `report/tv_input_template.html` → 빌드 때 `public/teknikens.html`. 관리자 키(오토뷰와 같은 `moose-admin-key`)가 저장된 브라우저에서만 열리고, 메인 페이지 하단 버튼도 그때만 보인다. 사이트 저장은 `api/tv.js`(Vercel Blob `tv/<key>/<ms>_<kmh>_<u|c>_<차 이름 base64url>.json`, 삭제는 `_del`), 로컬(`node scripts/serve.mjs` → http://localhost:5177/teknikens)은 `/api/tv` → `data/tv_ratings.json`. 두 저장소는 `node scripts/input_sync.mjs`로 맞춘다(나중 값이 이김). 로컬 파일 형식 `{ "<videoId>[.<n>]": { kmh, car?, by, updatedAt } }`. 비교 영상은 "차 추가"로 `<videoId>.2` 같은 키를 만든다.
- 제원 `data/tv_cars.json`(Claude가 채움, 형식은 `qr_cars.json`과 같고 키는 위 키) → `scripts/tv_lib.mjs` → `build_page.mjs`가 차 자신의 제원 칸에 넣고 **74km/h 이상인 차 중 칸마다 1위 1대만**(74km/h 기준은 사용자 지시 2026-11-22, 이전 73km/h; 2026-12-10부터 동률이면 오토뷰 1위와 같은 순서 구동 방식 → 휠베이스 → 무게, `tv_cars.json`의 `drive`·`kg`, 그 전에는 동률 모두) 분홍색 칩 `TV 이름 속도`와 칸 상세로 보여 준다(사용자 지시 2026-11-15: 한 등급에서 속도가 낮은 차는 무시). 순위·색에는 쓰지 않는다.
- 기록표(사용자 지시 2026-12-28): 사용자가 teknikensvarld.expressen.se의 무스 테스트 표를 받아 `data/raw/refs/teknikensvarld.expressen.se/lists/*.csv`에 두면, 그중 74km/h 이상이고 칸 1위가 될 수 있는 차만 제원을 찾아 `data/tv_list.json`에 넣는다(`row`·`year`·`kmh`는 표 그대로, 나머지는 `tv_cars.json`과 같음). `tv_lib.mjs`가 영상 값과 합쳐 같은 규칙으로 칸 1위를 고른다. 아직 안 넣은 줄은 `node scripts/tv_table.mjs`. 같은 시험이 영상에도 있으면 영상 쪽(`tv_cars.json`)만 쓴다. 표 전체는 커밋하지 않는다. 클아가 그 사이트를 직접 수집하지는 않는다.
- 새 영상: `scripts/tv_list.mjs`(update.mjs가 호출)가 재생목록에서 `state.tv.seenVideoIds`에 없는 영상을 `data/tv_meta.jsonl`에 넣고 pending_review.md에 적는다. 갱신 때 Claude가 설명의 속도를 넣고 제원을 채운다.

## auto motor und sport 받을 기사 (사용자 전용, 사용자 지시 2026-11-29)
- AMS는 클아가 직접 수집하지 않으므로, 갱신할 때 클아가 **받을 기사 주소를 찾아 `data/ams_wanted.json`에 넣고**(`url`·`title`·`cars`·`why`·`added`, 검색으로 확인한 주소가 아니면 `guess: true`, 이미 받은 기사를 다시 받아야 하면 `retry_after`) 사용자에게 알린다. 측정값은 기사 본문이 아니라 `…/technische-daten/` 페이지 표에 있으니 그 주소를 넣는다. 찾는 방법: 웹 검색(`allowed_domains: auto-motor-und-sport.de`)으로 최근 Vergleichstest·Supertest와 등급표 칸 1위급 차 이름. 사이트를 Chrome·스크립트로 열지 않는다.
- 페이지 https://moose-grade.vercel.app/ams (로컬 http://localhost:5177/ams): `report/ams_input_template.html` → 빌드 때 `public/ams.html`. 관리자 키가 저장된 브라우저에서만 열리고(키 확인은 `/api/tv` GET), 메인 페이지 하단 버튼도 그때만 보인다. 저장하는 값은 없다(읽기 전용).
- `scripts/ams_lib.mjs` `amsWantedRows()`: `ams_wanted.json` + 받은 시험 기사마다 `technische-daten/` 주소(자동, `guess`) + GrabTxt가 "본문이 짧음/유료 잠금"으로 받은 기사(다시 받기) + 이미 받은 기사. 상태는 `data/raw/refs/`의 GrabTxt 색인·머리말로 정한다: 받을 것 / 다시 받기 / 받음, `ams_tests.json`에 들어간 주소는 "측정값 반영됨". "GrabTxt 목록 복사"는 `- 제목 (URL)` 형식.

## Quattroruote 입력 (사용자 전용)
- 입력 페이지 https://moose-grade.vercel.app/quattroruote (오토뷰와 같은 방식, 사용자 지시 2026-11-15): `report/qr_input_template.html` → 빌드 때 `public/quattroruote.html`. 관리자 키가 저장된 브라우저에서만 열리고, 메인 페이지 하단 "Quattroruote 속도 입력" 버튼도 그때만 보인다. 사이트 저장은 `api/qr.js`(Vercel Blob `qr/<id>/<ms>_<마른>_<젖은>_<u|c>_<차 이름 base64url>.json`), 로컬(`node scripts/serve.mjs` → http://localhost:5177/quattroruote)은 `/api/qr` → `data/qr_ratings.json`. 두 저장소는 `node scripts/input_sync.mjs`로 맞춘다.
- 영상 목록은 `data/qr_stab_meta.jsonl` + 입력 페이지에서 주소로 추가한 영상(제목은 다음 갱신 때 `yt_meta.mjs`로 채움).
- 오토뷰 입력(사이트+로컬, Blob 동기화)은 사용자가 만족하고 있으므로 바꾸지 않는다.

## 수집 주의
- KM77: robots.txt가 막은 `/buscador/*`, `/coches/mediciones-propias/` 목록 경로는 쓰지 않는다. 차량별 페이지만, 요청 간 250–400ms 간격.
- KM77 슬라럼(eslalon)은 쓸 수 있는 수치가 없다(2026-12-10 확인): 차량별 `mediciones-propias` 페이지에는 회피 속도만 있고, 매거진의 "Maniobra de esquiva y eslalon" 글은 YouTube 영상만 걸고 슬라럼 결과를 수치로 적지 않는다. 민첩성 보기의 슬라럼은 AMS 18m 슬라럼만 쓴다.
- Git Bash에서 `/coches/...` 인자를 넘길 땐 `MSYS_NO_PATHCONV=1` (update.mjs가 알아서 설정).
- Teknikens Värld는 약관상 데이터 수집 금지로 적어 두었지만, 2026-11-15 사용자가 이를 알고도 예외로 YouTube 재생목록 "Moose test videos" 영상 결과를 등록하라고 지시했다(아래 "Teknikens Värld 입력"). teknikensvarld.se 사이트 자체는 여전히 수집하지 않는다. Consumer Reports / Quattroruote / 오토뷰 / MotorTrend 사이트는 AI 크롤러를 막으므로 직접 가져오지 않고 검색 결과 요약만 쓴다. auto motor und sport(auto-motor-und-sport.de)는 robots.txt에 자동 수집 금지·TDM 권리 유보(§44b UrhG)를 명시해서 Claude가 스크립트·Chrome으로 직접 수집하지 않는다(2026-11-28 확인). 예외(사용자 지시 2026-11-29): 사용자가 자기 로그인으로 Edge 확장 GrabTxt(`W:\개발\GrabTxt`)를 돌려 받은 기사 본문은 `data/raw/refs/`(gitignore·배포 제외, `index.json` + `auto-motor-und-sport.de/*.md`)에 두고 Claude가 참고 자료로 읽어도 된다. 거기서 얻은 측정값·제원 같은 사실만 출처 URL과 함께 데이터에 넣고, 원문은 공개 페이지·커밋에 옮기거나 직접 인용하지 않는다(보라색 등 다른 표시 규칙은 그대로). YouTube는 `/watch` 페이지 메타데이터(제목·설명)만, 자막(`/timedtext`)은 쓰지 않는다.

## 파일
- `data/km77_measurements.json` 수집 원본, `data/km77_cars.json` 제원 추가, `data/km77_dedup.json` 버전별 1건, `data/grades.json` 등급 계산 결과
- `data/km77_tires.json` KM77 시험 타이어(시험 페이지별 `raw`·`size`·`model`)
- `data/state.json` 증분 갱신 상태, `data/changelog.json` 갱신 기록, `data/published.json` 직전 공개 스냅샷
- `data/tv_meta.jsonl` Teknikens Värld 영상 메타, `data/tv_ratings.json` 속도, `data/tv_cars.json` 제원, `data/tv_list.json` 사용자가 받은 기록표에서 고른 값·제원, `scripts/tv_table.mjs` 기록표의 안 넣은 줄 보기, `scripts/tv_lib.mjs` 합치기, `scripts/tv_list.mjs` 새 영상 찾기
- `data/qr_stab_meta.jsonl` Quattroruote 시험 영상 메타, `data/qr_ratings.json` 입력한 속도, `data/qr_cars.json` 그 차 제원, `scripts/qr_lib.mjs` 합치기, `scripts/qr_list.mjs` 새 영상 찾기
- `data/ams_tests.json` auto motor und sport 측정값·제원, `scripts/ams_extract.mjs` refs 폴더 기사에서 새 값 찾기, `data/ams_wanted.json` 사용자가 받을 기사 주소, `scripts/ams_lib.mjs` 받을 기사 목록(`/ams`)
- `report/template.html` 페이지 템플릿 → `public/index.html`(Vercel), `report/index.html`(claude.ai Artifact용)
