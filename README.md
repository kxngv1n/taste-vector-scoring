<div align="center">

# taste-vector-scoring

여행자 취향 벡터로 후보 장소를 점수 매겨, LLM에 넘길 후보를 고르는 모듈

[![CI](https://github.com/kxngv1n/taste-vector-scoring/actions/workflows/ci.yml/badge.svg)](https://github.com/kxngv1n/taste-vector-scoring/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-%E2%89%A522.18-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/analysis-Python%20%2B%20Jupyter-3776AB?logo=python&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

</div>

<p align="center"><img src="docs/img/persona_overlap.png" alt="성향별 후보 목록 유사도" width="100%"></p>

## Summary

LLM으로 여행 일정을 만들 때 후보를 전부 프롬프트에 넣고 취향을 문장으로 설명하면, 토큰이 많이 들고 취향 반영도 회차마다 달라진다. 이 모듈은 여행자 취향을 6개 축(사진, 로컬, 자연, 음식, 고급, 활동) 점수로 두고, 장소마다 같은 6개 축 점수를 매겨 곱해 더한다. 그 점수로 후보를 줄 세워 상위 30곳만 LLM에 넘긴다. 이 단계에는 LLM 호출이 없다.

목록을 자를 때 두 가지를 지킨다. 카테고리 하한(식사 8곳, 나머지 3곳)을 먼저 채우고, 사용자가 뺀 장소는 점수를 깎는 대신 목록에서 거른다.

OpenStreetMap 장소 2,054곳(도쿄, 서울)으로 실험했다. 여행 성향 테스트(MTTI)에서 나온 8개 성향의 목록은 평균 3–4곳, 가장 다른 두 성향 사이에서는 6–8곳이 달랐다. 성향 없이 고른 목록과는 30곳 중 약 11곳이 달랐다. 점수 순으로만 자르면 94%의 목록에서 카테고리가 하한 아래로 떨어졌고, 하한을 먼저 채우면 0%였다. 예전 감점 방식에서는 5일 이상 여행에서 뺀 장소가 100% 다시 나왔고, 필터로 바꾼 뒤 0%가 됐다. LLM에 넘기는 후보 데이터는 54% 줄었다.

## 결과

분석은 [analysis/evaluation.ipynb](analysis/evaluation.ipynb)에 있다. 도시마다 후보 64곳을 무작위로 300번 뽑고, 성향 8개로 각각 30곳을 골랐다. OSM에는 별점과 리뷰 수가 없어서 품질 가산과 리뷰 수 기반 로컬 판정은 실험에서 작동하지 않는다.

| 실험 | 도쿄 | 서울 |
|---|---|---|
| 성향끼리 목록 유사도 (자카드 평균 / 최소) | 0.80 / 0.65 | 0.75 / 0.58 |
| 성향 없이 고른 목록과의 유사도 | 0.47 | 0.47 |
| 하한 미달 카테고리가 있는 목록 (점수 순 / 하한 적용) | 94.4% / 0% | 94.5% / 0% |
| 5–7일 여행에서 뺀 장소가 다시 나온 비율 (감점 / 필터) | 100% / 0% | 100% / 0% |
| LLM에 넘기는 후보 JSON 크기 | 5,995 → 2,742 bytes (−54%) | 같음 |

<p align="center">
<img src="docs/img/category_floor.png" alt="카테고리 하한 적용 전후" width="49%">
<img src="docs/img/removed_places.png" alt="뺀 장소 재등장 비율" width="49%">
</p>

결과 CSV는 `npm run experiments`로 다시 만들 수 있고, CI가 매번 다시 돌려 커밋된 CSV와 같은지 확인한다.

## 점수 계산

```
score = Σ (취향_축 / 100) × 장소_축          6개 축
      + 0.25 × 한국인 여행자 인기도         라벨이 있을 때
      + 가족 동반 보정 (+0.15 / −0.1)
      − 0.5  해외에서 한식당
      + 0.3  전에 저장한 장소
      + 별점 가산 (3.5–5.0점 → 0–0.5, 리뷰 10개 이상)
```

장소의 축 점수는 장소별 라벨(`tags.axes`)이 있으면 그것을 쓰고, 없으면 장소 종류(공원, 전망대, 박물관 등 26종), 가격대, 리뷰 수로 추정한다. 실서비스에서는 장소마다 한 번 라벨을 만들어 저장했기 때문에 같은 도시를 다시 생성할 때 추가 비용이 없었다.

취향 벡터는 여행 성향 테스트의 세 축 점수에서 계산한다. 계산식과 근거는 [0004](docs/decisions/0004-test-to-taste.md)에 있다.

## 실행

```bash
git clone https://github.com/kxngv1n/taste-vector-scoring && cd taste-vector-scoring
npm install                 # 개발용 typescript, @types/node
npm test                    # 테스트 12개
npm run experiments         # results/*.csv 다시 만들기

# 분석 노트북 (Python 3.9+)
pip install -r analysis/requirements.txt jupyter
jupyter notebook analysis/evaluation.ipynb
```

```ts
import { scoreAndSelect, PERSONAS, tasteHints } from "taste-vector-scoring";

const shortlist = scoreAndSelect(candidates, PERSONAS.RVE, 30, {
  overseas: true,
  signals: { avoidNames: ["사용자가 뺀 장소"] },
});
tasteHints(PERSONAS.RVE); // ["자연·공원·해변·산책 슬롯 최소 1개 포함.", ...]
```

## 설계 기록

| # | 결정 |
|---|---|
| [0001](docs/decisions/0001-shortlist-before-the-llm.md) | LLM에는 점수로 고른 후보만 넘긴다 |
| [0002](docs/decisions/0002-filter-removed-places.md) | 사용자가 뺀 장소는 점수를 깎지 않고 목록에서 거른다 |
| [0003](docs/decisions/0003-category-floors.md) | 카테고리 하한을 먼저 채우고 나머지를 점수로 고른다 |
| [0004](docs/decisions/0004-test-to-taste.md) | 여행 성향 테스트 결과를 그대로 취향 벡터로 바꾼다 |

## 코드 리뷰 노트

[legacy/](legacy)의 원본 코드를 독립 모듈로 옮기면서 바꾼 점이다.

| 원래 코드 | 이 저장소 | 이유 |
|---|---|---|
| 뺀 장소에 점수 −1.2와 필터가 둘 다 있음 | 점수 함수에서 감점을 없애고 필터만 남김 | 같은 일을 두 곳에서 하면 한쪽만 고쳐질 때 어긋난다 |
| 점수 함수, 장소 종류 표, 선택 로직이 한 파일 | `affinity` / `score` / `select` / `hints`로 분리 | 휴리스틱 표만 바꾸거나 선택 규칙만 테스트할 수 있게 |
| 성향 테스트의 취향 변환식이 프론트엔드 JS에 있음 | `personas.ts`로 옮기고 8개 꼭짓점을 상수로 | 엔진 쪽 실험에서 같은 식을 그대로 쓰려고 |
| 효과를 실서비스 로그로만 확인 | 공개 데이터 실험, 결과 CSV, 분석 노트북, CI 재현 확인 | 누구나 같은 숫자를 다시 계산할 수 있게 |

## 한계와 다음 단계

장소 종류만으로 매긴 축 점수는 거칠다. 도쿄에서 RVL과 RVE 성향은 300번 모두 같은 목록을 받았는데, 두 성향은 사진·음식 축만 다르고 그 차이가 순위를 바꿀 만큼 장소 점수가 세밀하지 않았다. 장소별 라벨이 있으면 갈라진다.

계수(0.25, 0.15, 0.5, 0.3)는 사람이 정했다. 사용자가 일정에서 장소를 바꾸거나 뺀 기록을 학습 데이터로 쓰면, 저장과 삭제를 맞히는 순위 학습(learning to rank)으로 계수를 추정할 수 있다.

성향끼리 목록 유사도가 0.75–0.80으로 높다. 카테고리 하한과 인기 장소를 모두가 받기 때문인데, 다양성을 더 원하면 MMR처럼 이미 고른 장소와 비슷한 후보를 깎는 방식을 넣을 수 있다.

## 개발 기록

원래 코드는 2026년 6–8월에 직접 작성했다. 관련 원본 커밋 9개는 [docs/HISTORY.md](docs/HISTORY.md)에 날짜와 당시 메시지 그대로 옮겼고, 원본 소스(scoring.ts, mtti.js)는 [legacy/](legacy)에 수정 없이 두었다. 이 저장소는 그 코드를 독립 모듈로 옮기면서 테스트, 실험, 분석 노트북을 붙인 것이다. 정리 과정에는 AI 코딩 도구(Claude Code)를 함께 썼다.

## 배경

LLM 기반 여행 일정 생성을 연구하면서 만든 모듈이다. 일정 전체는 "LLM은 후보 안에서 고르기만 하고, 이동·시간·예산처럼 틀리면 안 되는 제약은 코드가 검증한다"는 구조로 설계했고, 2026년 웹·iOS·Android 서비스에 적용해 검증했다. 이 저장소는 그중 개인화 부분이다.

같은 연구의 다른 모듈: [travel-route-repair](https://github.com/kxngv1n/travel-route-repair) (동선 수리), [geo-zone-clustering](https://github.com/kxngv1n/geo-zone-clustering) (권역 생성), 여행 성향 테스트, LLM 일정 검증기 (순차 공개)

---

<sub>Code: MIT License · Data: © OpenStreetMap contributors, ODbL 1.0 · © 2026 Kangbin Kim (김강빈) · 인하대학교 산업경영공학과</sub>
