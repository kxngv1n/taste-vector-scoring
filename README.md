<div align="center">

# taste-vector-scoring

**취향 벡터로 후보 장소를 평가해 LLM에 전달할 후보를 선별하는 모듈**

[![CI](https://github.com/kxngv1n/taste-vector-scoring/actions/workflows/ci.yml/badge.svg)](https://github.com/kxngv1n/taste-vector-scoring/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-%E2%89%A522.18-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/analysis-Python%20%2B%20Jupyter-3776AB?logo=python&logoColor=white)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

</div>

<p align="center"><img src="docs/img/persona_overlap.png" alt="성향별 선별 결과의 자카드 유사도" width="100%"></p>
<p align="center"><sub>[그림 1] 성향 8개와 기준선(성향 정보 미사용)이 선별한 30곳의 자카드 유사도. 300회 무작위 추출의 평균이다.</sub></p>

## 초록

LLM으로 여행 일정을 생성할 때 후보 장소 전체와 문장형 취향 설명을 함께 전달하면 입력 토큰이 늘고, 취향이 반영되는 정도가 실행마다 달라진다. 이 저장소는 여행자의 취향과 장소의 특성을 같은 6개 축(사진, 로컬, 자연, 음식, 고급, 활동)으로 표현하고, 두 벡터의 내적에 상황 보정항을 더한 점수로 후보를 선별한다. 선별할 때 범주별 최소 개수를 먼저 배정하고, 사용자가 제외한 장소는 후보에서 제거한다. 이 과정에는 LLM 호출이 없다.

OpenStreetMap 장소 2,054곳(도쿄 1,098곳, 서울 956곳)에서 후보 64곳을 300회 무작위 추출해 평가했다. 점수순으로만 30곳을 선별하면 목록의 94%에서 하나 이상의 범주가 최소 개수에 미달했다. 5일 이상의 일정에서 사용자가 제외한 장소가 다시 나타나는 비율은 감점 방식에서 100%, 제거 방식에서 0%였다. LLM에 전달하는 후보 데이터의 크기는 평균 54% 줄었다.

<details>
<summary><b>Abstract (English)</b></summary>

Passing every candidate place and a textual description of a traveler's taste to an LLM inflates the prompt and makes personalization vary between runs. This repository represents both the traveler's taste and each place on the same six axes (photo, local, nature, food, luxury, activity) and ranks candidates by the inner product of the two vectors plus contextual adjustments. The selection step first fills a minimum number of places per category and removes places the user has excluded, without any LLM call. It was evaluated on 2,054 OpenStreetMap places in Tokyo and Seoul with 300 random pools of 64 candidates per city. Selecting the top 30 by score alone left at least one category below its minimum in 94% of the lists. For trips of five or more days, excluded places reappeared in 100% of cases under a score penalty and in none under removal. The candidate data sent to the LLM shrank by 54% on average.

</details>

### 주요 결과

| 지표 | 도쿄 | 서울 |
|---|---:|---:|
| 점수순 선별에서 범주별 최소 개수에 미달한 목록 | 94.4% | 94.5% |
| 제외한 장소의 재등장 비율(5–7일 일정), 감점 → 제거 | 100% → 0% | 100% → 0% |
| 성향 간 목록 유사도(자카드 평균 / 최소) | 0.80 / 0.65 | 0.75 / 0.58 |
| LLM에 전달하는 후보 데이터 감소율 | 55% | 54% |

## 1. 배경과 문제 정의

일정 생성 엔진은 수집한 후보 중에서 LLM이 방문 장소를 고르게 한다. 후보 목록은 세 조건을 만족해야 한다.

| 조건 | 내용 |
|:-:|---|
| R1 | 여행자의 취향이 순위에 일관되게 반영된다. 같은 입력에서는 항상 같은 목록이 나온다 |
| R2 | 일정 구성에 필요한 범주(식사, 관광, 자연, 쇼핑, 힐링, 액티비티)가 부족해지지 않는다 |
| R3 | 사용자가 제외한 장소가 다시 추천되지 않는다 |

## 2. 방법

### 2.1 점수 함수

여행자의 취향 벡터 $t \in [0,100]^6$ 과 장소의 특성 벡터 $f \in [0,1]^6$ 에 대해 점수를 다음과 같이 정의한다.

```math
s = \sum_{k=1}^{6} \frac{t_k}{100}\, f_k \;+\; b
```

보정항 $b$ 는 아래 항목의 합이다.

| 보정 항목 | 값 | 적용 조건 |
|---|---:|---|
| 한국인 여행자 인기도 | 0.25 × 인기도 | 장소 라벨이 있는 경우 |
| 가족 동반 적합성 | +0.15 / −0.10 | 아동 동반에 적합 / 부적합 또는 야간 중심 장소 |
| 해외의 한식당 | −0.50 | 해외 여행인 경우 |
| 이전에 저장한 장소 | +0.30 | 사용자 이력이 있는 경우 |
| 별점 | 0 – 0.50 | 별점 3.5–5.0을 선형 변환. 리뷰 10개 이상 |

장소의 특성 벡터는 장소별 라벨(`tags.axes`)이 있으면 그 값을 사용하고, 없으면 장소 종류, 가격대, 리뷰 수로 추정한다. 실서비스에서는 장소마다 라벨을 한 번만 생성해 저장했으므로, 같은 도시의 일정을 다시 생성할 때 추가 비용이 발생하지 않았다.

### 2.2 선별 절차

1. 사용자가 제외한 장소를 후보에서 제거한다([0002](docs/decisions/0002-filter-removed-places.md)).
2. 범주별 최소 개수를 점수순으로 먼저 배정한다. 식사 8곳, 나머지 범주는 각 3곳이다([0003](docs/decisions/0003-category-floors.md)).
3. 남은 자리를 전체 후보의 점수순으로 채운다.
4. 최종 목록을 점수순으로 정렬해 LLM에 전달한다([0001](docs/decisions/0001-shortlist-before-the-llm.md)).

### 2.3 취향 벡터

취향 벡터는 여행 성향 검사 [mtti-travel-type](https://github.com/kxngv1n/mtti-travel-type)의 축 점수에서 계산한다. 변환식은 [0004](docs/decisions/0004-test-to-taste.md)에 정리했다.

## 3. 평가

### 3.1 실험 설계

| 항목 | 설정 |
|---|---|
| 데이터 | OpenStreetMap 장소 2,054곳(도쿄 1,098, 서울 956) |
| 추출 | 도시마다 후보 64곳을 300회 무작위 추출(시드 고정) |
| 성향 | 세 축(AR, VC, LE)을 각각 ±60으로 둔 8개 조합 |
| 선별 개수 | 30곳. 제외 장소 실험에서는 max(30, 14 × 여행 일수) |

OpenStreetMap에는 별점, 리뷰 수, 가격대가 없으므로 별점 보정과 리뷰 수 기반 로컬 판정은 실험에 반영되지 않는다. 결과 CSV는 `npm run experiments`로 재생성하며, CI가 매 실행마다 저장된 결과와 일치하는지 확인한다. 분석은 [analysis/evaluation.ipynb](analysis/evaluation.ipynb)에 있다.

### 3.2 성향에 따른 선별 결과의 차이

성향 간 평균 유사도는 도쿄 0.80, 서울 0.75였다. 30곳 목록으로 환산하면 평균 3–4곳, 차이가 가장 큰 두 성향은 6–8곳이 다르다. 성향 정보를 사용하지 않은 기준선과의 유사도는 두 도시 모두 0.47로, 30곳 중 약 11곳이 달랐다. 무작위로 두 번 추출한 목록의 기대 유사도는 약 0.31이다.

### 3.3 범주별 최소 개수

점수순으로만 30곳을 선별하면 도쿄 94.4%, 서울 94.5%의 목록에서 하나 이상의 범주가 최소 개수에 미달했다. 최소 개수를 먼저 배정하면 미달은 발생하지 않는다. 이는 알고리즘이 보장하는 성질이며, 이 실험은 점수순 선별에서 미달이 발생하는 빈도를 측정한 것이다.

### 3.4 제외한 장소의 처리

감점은 순위만 바꾼다. 5일 이상의 일정에서는 선별 개수(70곳 이상)가 후보 수(64곳)를 넘어 탈락하는 장소가 없으므로, 감점 방식에서는 제외한 장소가 모두 다시 나타났다. 제거 방식의 재등장 비율은 모든 일수에서 0%였다.

<p align="center">
<img src="docs/img/category_floor.png" alt="범주별 최소 개수 미달 비율" width="48%">
<img src="docs/img/removed_places.png" alt="처리 방식별 제외 장소의 재등장 비율" width="48%">
</p>
<p align="center"><sub>[그림 2] 범주별 최소 개수에 미달한 목록의 비율(왼쪽)과 처리 방식별 제외 장소의 재등장 비율(오른쪽)</sub></p>

### 3.5 후보 데이터의 크기

후보 64곳의 JSON은 평균 5,995바이트, 선별한 30곳은 평균 2,742바이트로 54% 감소했다.

## 4. 사용 방법

Node.js 22.18 이상이 필요하며 런타임 의존성은 없다. 분석 노트북에는 Python 3.9 이상이 필요하다.

```bash
git clone https://github.com/kxngv1n/taste-vector-scoring && cd taste-vector-scoring
npm install                 # 개발 의존성: typescript, @types/node
npm test                    # 단위 테스트 12개
npm run experiments         # results/*.csv 재생성

pip install -r analysis/requirements.txt jupyter
jupyter notebook analysis/evaluation.ipynb
```

```ts
import { scoreAndSelect, PERSONAS, tasteHints } from "taste-vector-scoring";

const shortlist = scoreAndSelect(candidates, PERSONAS.RVE, 30, {
  overseas: true,
  signals: { avoidNames: ["사용자가 제외한 장소"] },
});
tasteHints(PERSONAS.RVE); // ["자연·공원·해변·산책 슬롯 최소 1개 포함.", ...]
```

## 5. 한계와 향후 과제

- **축 점수의 해상도.** 장소 종류만으로 추정한 축 점수는 세분되지 않는다. 도쿄에서 RVL과 RVE 성향은 300회 모두 같은 목록을 얻었다. 장소별 라벨을 사용하면 구분될 것으로 예상된다.
- **수동으로 정한 계수.** 보정항의 계수(0.25, 0.15, 0.50, 0.30)는 수동으로 정했다. 일정에서 장소를 바꾸거나 제외한 기록을 학습 자료로 사용하면 순위 학습 [1]으로 계수를 추정할 수 있다.
- **목록의 유사성.** 성향 간 유사도가 0.75–0.80으로 높다. 범주별 최소 개수와 공통으로 점수가 높은 장소가 모든 목록에 포함되기 때문이다. 다양성이 더 필요하면 이미 선별한 장소와 유사한 후보를 감점하는 MMR [2]을 적용할 수 있다.

## 6. 문서

| 설계 결정 기록 | 내용 |
|:-:|---|
| [0001](docs/decisions/0001-shortlist-before-the-llm.md) | LLM에는 점수로 선별한 후보만 전달한다 |
| [0002](docs/decisions/0002-filter-removed-places.md) | 사용자가 제외한 장소는 감점하지 않고 후보에서 제거한다 |
| [0003](docs/decisions/0003-category-floors.md) | 범주별 최소 개수를 먼저 배정한다 |
| [0004](docs/decisions/0004-test-to-taste.md) | 여행 성향 검사의 축 점수를 취향 벡터로 변환한다 |

원본은 2026년 6–8월에 비공개 코드베이스에서 직접 작성했으며, 원본 소스(`scoring.ts`, `mtti.js`)는 수정 없이 [legacy/](legacy)에 보관한다. 이 저장소는 해당 기능을 독립 모듈로 재구성하고 테스트, 실험, 분석 노트북을 추가한 것이며, 재구성 과정에는 AI 코딩 도구(Claude Code)를 함께 사용했다. 이력과 원본 대비 변경 사항은 [개발 이력](docs/HISTORY.md)에 정리했다.

**관련 저장소** · [travel-route-repair](https://github.com/kxngv1n/travel-route-repair) (동선 보정) · [geo-zone-clustering](https://github.com/kxngv1n/geo-zone-clustering) (권역 생성) · [mtti-travel-type](https://github.com/kxngv1n/mtti-travel-type) (여행 성향 검사)

## 참고문헌

1. T.-Y. Liu, "Learning to Rank for Information Retrieval," *Foundations and Trends in Information Retrieval*, vol. 3, no. 3, pp. 225–331, 2009.
2. J. Carbonell and J. Goldstein, "The Use of MMR, Diversity-Based Reranking for Reordering Documents and Producing Summaries," in *Proc. 21st Annual International ACM SIGIR Conference*, pp. 335–336, 1998.

---

<sub>코드: MIT License · 데이터: © OpenStreetMap contributors, ODbL 1.0 · © 2026 김강빈 (Kangbin Kim) · 인하대학교 산업경영공학과</sub>
