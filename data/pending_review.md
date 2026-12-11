# 갱신 검토 목록 (2026-12-10 이후)

## KM77 새 무스 테스트 결과 (0대)

## 지상고를 채워야 하는 차 (78km/h 이상, KM77 제원에 없음: 0대)
`data/gc_manual.json`에 `{"<version>": {"ground_clearance_mm": N, "gc_source": "..."}}` 형식으로 추가.

## Quattroruote 새 안정성 시험 영상 (0개)
사용자에게 알려 입력 페이지 https://moose-grade.vercel.app/quattroruote 에서 두 통과 속도를 넣게 한다. 클아는 웹 검색("Quattroruote prova di stabilità" + 최근 차 이름)으로 목록에 없는 새 시험도 찾아 알려 준다.

## Quattroruote 속도는 입력됐지만 제원이 없는 차 (4대)
`data/qr_cars.json`에 `{"<videoId>": {"car", "wb", "gc", "gc_source", "km77"}}` 추가 (KM77 제원 우선, 경계값은 검색으로 검증).
- N4cL1Aayxxs Hyundai Staria (2023)
- UmoOXhayddk Subaru CROSSTREK (2024)
- a-VW8s-_g7g MG HS 2025
- zXc4V9ygoZE Ford Bronco (2023)
(속도 하나만 들어간 영상 3개: SmHk0zTPSX0, XpH2vLykdvI, oC8M429DUyg)

## Teknikens Värld 새 무스 테스트 영상 (0개)
설명에 "Achieved max speed"가 있으면 클아가 `data/tv_ratings.json`에 넣고(by: claude), 없으면 Chrome으로 영상을 확인하거나 사용자에게 알려 https://moose-grade.vercel.app/teknikens 에서 콘을 쓰러뜨리지 않은 최고 속도를 넣게 한다.

## Teknikens Värld 속도는 입력됐지만 제원이 없는 차 (0대)
`data/tv_cars.json`에 `{"<key>": {"car", "short", "wb", "gc", "gc_source", "km77"}}` 추가 (KM77 제원 우선, 경계값은 검색으로 검증).

## KM77 매거진 새 글 (0개, 참고)

## 오토뷰 · Quattroruote 비교 평가 (Consumer Reports는 제원 확인용으로만 씀)
자동 수집하지 않음. 새 1위 차량이 생기면 검색으로 확인해 `data/peer_mentions.json`에 추가.