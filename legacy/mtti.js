// ── 여행 유형 테스트 (MTTI) — 유형 데이터 + 공용 변환 ──
//
// ⚠️ **20문항(QUESTIONS)과 채점 함수는 `lib/mttiQuiz.js`에 있다.** 여기에 되돌리지 말 것 —
//    이 파일은 엔트리(App.jsx)가 getType 때문에 끌어오므로, 문항을 여기 두면
//    테스트를 안 하는 방문자에게도 20문항이 내려간다(그 이유는 mttiQuiz.js 상단 참조).
// UI(TypeTestStep)는 App.jsx에 있고, 여기는 데이터와 순수 함수만.
// MTTI 16유형 마스코트 — 유형당 1장(정적 이미지, AI 호출 없음)
import MASCOT_AVLD from "../assets/mtti/AVLD.webp";
import MASCOT_AVLS from "../assets/mtti/AVLS.webp";
import MASCOT_AVED from "../assets/mtti/AVED.webp";
import MASCOT_AVES from "../assets/mtti/AVES.webp";
import MASCOT_ACLD from "../assets/mtti/ACLD.webp";
import MASCOT_ACLS from "../assets/mtti/ACLS.webp";
import MASCOT_ACED from "../assets/mtti/ACED.webp";
import MASCOT_ACES from "../assets/mtti/ACES.webp";
import MASCOT_RVLD from "../assets/mtti/RVLD.webp";
import MASCOT_RVLS from "../assets/mtti/RVLS.webp";
import MASCOT_RVED from "../assets/mtti/RVED.webp";
import MASCOT_RVES from "../assets/mtti/RVES.webp";
import MASCOT_RCLD from "../assets/mtti/RCLD.webp";
import MASCOT_RCLS from "../assets/mtti/RCLS.webp";
import MASCOT_RCED from "../assets/mtti/RCED.webp";
import MASCOT_RCES from "../assets/mtti/RCES.webp";
export const MASCOTS = { AVLD: MASCOT_AVLD, AVLS: MASCOT_AVLS, AVED: MASCOT_AVED, AVES: MASCOT_AVES, ACLD: MASCOT_ACLD, ACLS: MASCOT_ACLS, ACED: MASCOT_ACED, ACES: MASCOT_ACES, RVLD: MASCOT_RVLD, RVLS: MASCOT_RVLS, RVED: MASCOT_RVED, RVES: MASCOT_RVES, RCLD: MASCOT_RCLD, RCLS: MASCOT_RCLS, RCED: MASCOT_RCED, RCES: MASCOT_RCES };

// ── 여행 유형 테스트 (MTTI) — 4축 16유형 ──
// 축: A/R(알찬·여유) · V/C(탐험·안정) · L/E(탐구·감성) · D/S(계획·즉흥) — 20문항(축당 5)
//
// 문항 작성 규칙 (2026-08-14 전면 개편 — "AI가 쓴 것 같다"의 원인 제거):
//  ① **전부 상황형**. "여행지 도착 첫 날, 나는?" 같은 자기보고는 실제 행동이 아니라
//     '되고 싶은 나'를 고르게 만든다. 장소·시각·남은 시간 같은 조건을 주고 선택하게 한다.
//  ② **양쪽 다 고를 만하게**. 한쪽에만 "이게 진짜 여행이지" 같은 미화를 붙이면 고르는 게
//     아니라 정답 맞히기가 되고, 결과의 신뢰도까지 같이 떨어진다. 감탄·미화는 양쪽 모두 뺀다.
//  ③ **축을 섞어서 낸다**(AR→VC→LE→DS 순환). 한 화면 한 문항이라 같은 축이 연달아 나오면
//     "아까 물어본 걸 또 묻네"로 읽힌다.
//  ④ 각 선택지에 `short`(6~12자)를 둔다 — 결과 화면이 "당신이 고른 답"을 인용할 때 쓴다.
//     label을 그대로 인용하면 길어서 안 읽힌다.
export const TYPES_16 = [
  { code: "AVLD", emoji: "🧭", name: "전략적 탐험가",
    tagline: "계획은 촘촘하게, 목적지는 남들이 안 가는 곳으로",
    bullets: [
      "가기 전에 다 찾아본다. 대신 찾는 대상이 다르다 — 후기 많은 곳보다 정보가 적은 곳.",
      "하루에 네 곳도 넣는다. 동선만 맞으면 무리가 아니라고 본다.",
      "다녀오면 그 장소가 왜 그렇게 됐는지까지 알고 온다.",
    ],
    avoid: "정해진 시간에 모이는 단체 투어, 유명한 곳만 한 바퀴 도는 코스" },

  { code: "AVLS", emoji: "⚡", name: "직관의 개척자",
    tagline: "일단 가서, 거기서 정한다",
    bullets: [
      "일정표는 목록까지만. 순서는 그날 아침에 정한다.",
      "정보가 적은 곳일수록 끌린다. 가서 보는 게 빠르다고 생각한다.",
      "많이 돌아다니지만, 마음에 걸린 곳은 앉아서 찾아본다.",
    ],
    avoid: "분 단위로 짜인 일정, 예약이 많아 바꿀 수 없는 코스" },

  { code: "AVED", emoji: "🌹", name: "낭만 수집가",
    tagline: "예쁜 장면을 미리 찾아두고, 하루에 다 담는다",
    bullets: [
      "카페·골목·노을 포인트를 저장해두고 동선으로 엮는다.",
      "하루에 여러 곳을 도는데 사진첩엔 장소보다 빛과 분위기가 남는다.",
      "이미 알려진 곳보다 아직 덜 알려진 곳을 먼저 찾아본다.",
    ],
    avoid: "볼거리만 채운 일정, 사진 찍을 틈 없이 이동하는 코스" },

  { code: "AVES", emoji: "🔥", name: "야생의 모험가",
    tagline: "끌리는 쪽으로, 대신 계속 움직인다",
    bullets: [
      "계획보다 그날 기분이 먼저다. 대신 아침부터 밤까지 움직인다.",
      "검색해도 안 나오는 곳에 오히려 들어가 본다.",
      "기억에 남는 건 장소 이름이 아니라 그때 공기다.",
    ],
    avoid: "예약 시간에 묶인 일정, 실내 위주로 짜인 코스" },

  { code: "ACLD", emoji: "🗺️", name: "믿음직한 가이드",
    tagline: "갈 곳은 확실한 곳으로, 대신 하나도 안 놓친다",
    bullets: [
      "왜 유명한지, 몇 시에 가야 좋은지까지 알고 간다.",
      "하루에 여러 곳을 도는데 순서가 꼬이는 일이 없다.",
      "같이 가는 사람이 있으면 자연스럽게 안내를 맡게 된다.",
    ],
    avoid: "정보 없이 즉흥으로 움직이는 코스, 하루 한 곳만 보는 일정" },

  { code: "ACLS", emoji: "🚀", name: "거침없는 탐방가",
    tagline: "검증된 곳들 중에서, 순서는 그날 마음대로",
    bullets: [
      "갈 만한 곳은 추려두되 순서는 안 정한다.",
      "고를 땐 후기를 보지만, 몇 시에 갈지는 그날 정한다.",
      "걷다가 궁금해지면 그 자리에서 찾아본다.",
    ],
    avoid: "시간표처럼 짜인 일정, 정보가 전혀 없는 곳" },

  { code: "ACED", emoji: "🎉", name: "활기찬 낭만가",
    tagline: "분위기 좋은 곳만 골라서, 알차게",
    bullets: [
      "사진과 후기를 보고 마음에 드는 곳만 추려 동선을 짠다.",
      "실패는 싫어서 검증된 곳 위주지만, 기준은 정보보다 분위기다.",
      "하루에 여러 곳을 도는 편이고 그중 하나는 꼭 카페다.",
    ],
    avoid: "정보 없는 즉흥 탐험, 이동 시간이 대부분인 코스" },

  { code: "ACES", emoji: "🎭", name: "자유로운 감성가",
    tagline: "좋아 보이는 곳으로, 그때그때",
    bullets: [
      "저장해둔 곳은 많은데 순서는 안 정한다.",
      "아는 곳이라 마음이 편하고, 그래서 더 많이 돌아다닌다.",
      "설명보다 그 자리의 공기를 본다.",
    ],
    avoid: "예약이 촘촘한 일정, 하루 한 곳만 보고 끝나는 코스" },

  { code: "RVLD", emoji: "📖", name: "고독한 탐구자",
    tagline: "한 곳을 정해서, 끝까지 들여다본다",
    bullets: [
      "하루에 한두 곳. 대신 오래 머문다.",
      "남들이 잘 안 가는 곳을 고르고, 가기 전에 배경을 읽어둔다.",
      "사람 몰리는 시간대를 피해서 일정을 짠다.",
    ],
    avoid: "하루 다섯 곳을 도는 일정, 유명 관광지만 순회하는 코스" },

  { code: "RVLS", emoji: "🎒", name: "철학적 방랑자",
    tagline: "정해두지 않고, 천천히 걷는다",
    bullets: [
      "목적지 없이 걷다가 마음에 드는 곳에서 멈춘다.",
      "관광객이 없는 골목 쪽으로 방향을 잡는다.",
      "멈춘 곳에서는 오래 앉아 그곳 이야기를 찾아본다.",
    ],
    avoid: "시간 맞춰 움직여야 하는 일정, 인증샷 위주 코스" },

  { code: "RVED", emoji: "🌙", name: "낭만 설계자",
    tagline: "좋은 순간 하나를 위해, 미리 준비한다",
    bullets: [
      "노을 시간, 앉을 자리, 가는 길까지 미리 확인해 둔다.",
      "대신 하루에 그런 곳 한두 곳이면 충분하다.",
      "사람 많은 명소보다 조용한 곳을 고른다.",
    ],
    avoid: "이동이 빡빡한 일정, 사람 몰리는 시간대의 명소" },

  { code: "RVES", emoji: "🍃", name: "유유자적 풍류가",
    tagline: "흘러가는 대로, 좋은 곳에 오래",
    bullets: [
      "계획은 숙소 정하는 정도까지만.",
      "마음에 드는 곳을 만나면 그날 일정이 거기서 끝난다.",
      "유명한 곳인지 아닌지는 별로 안 따진다.",
    ],
    avoid: "분 단위 일정, 이동이 많은 코스" },

  { code: "RCLD", emoji: "🍵", name: "느긋한 문화 여행가",
    tagline: "확실한 곳 몇 개를, 제대로",
    bullets: [
      "갈 곳은 미리 정하고 관람 순서까지 확인한다.",
      "하루 두세 곳. 대신 설명을 다 읽고 나온다.",
      "유명한 곳에는 그만한 이유가 있다고 본다.",
    ],
    avoid: "즉흥으로 바뀌는 일정, 정보가 없는 곳" },

  { code: "RCLS", emoji: "🧐", name: "안목 있는 유랑가",
    tagline: "고를 땐 신중하게, 다닐 땐 느긋하게",
    bullets: [
      "후보는 검증된 곳으로 좁혀두고 그날 하나를 고른다.",
      "고른 곳에서는 오래 머물며 배경을 찾아본다.",
      "서두르는 일정에는 잘 안 끌린다.",
    ],
    avoid: "하루에 여러 곳을 도는 일정, 예약에 묶인 코스" },

  { code: "RCED", emoji: "☕", name: "감성 힐링러",
    tagline: "쉬러 가는 여행. 대신 어디서 쉴지는 정해둔다",
    bullets: [
      "분위기 좋은 카페와 숙소를 미리 찾아 예약해 둔다.",
      "하루 일정은 두 곳 정도, 나머지는 쉬는 시간으로 둔다.",
      "실패하고 싶지 않아서 후기를 꼼꼼히 본다.",
    ],
    avoid: "이동이 긴 일정, 정보 없는 곳을 찾아다니는 코스" },

  { code: "RCES", emoji: "🏝️", name: "여유로운 휴양객",
    tagline: "좋은 데 자리 잡고, 그날 기분대로",
    bullets: [
      "숙소와 그 근처만 정해두고 나머지는 그때 정한다.",
      "하루에 한 곳이면 충분하다.",
      "아는 곳, 편한 곳에서 쉬는 쪽을 고른다.",
    ],
    avoid: "여러 도시를 옮겨 다니는 일정, 이른 아침 출발" },
];

export const MTTI_AXES = { AR: ["A", "R"], VC: ["V", "C"], LE: ["L", "E"], DS: ["D", "S"] };

// 문항당 ±20점 합산 → 축별 원점수 (-100~+100)
export function getType(code) {
  return TYPES_16.find((t) => t.code === code) ?? TYPES_16[0];
}

// ── 축별 응답 집계 — "5문항 중 4번" ────────────────────────────────────
//
// ⚠️ 예전에는 AXIS_PCT라는 하드코딩 표([96,76,62,61,78,94])에서 퍼센트를 꺼내 "탐험형 93%"로
// 보여줬다. 그 93은 계산된 값이 아니라 A 선택 개수를 인덱스로 쓴 상수였고, 무엇 대비 93%인지
// 정의도 없었다. **숫자가 가짜로 들키면 그 옆의 문장까지 전부 가짜로 읽힌다** — 이게 "AI가 쓴 것
// 같다"의 큰 축이었다. 그래서 세는 법이 그대로 보이는 수(5문항 중 n번)만 쓴다.
//
// near = 3:2로 갈린 축. 이때는 단정하지 않고 "거의 반반"이라고 말한다(과장하지 않는 게 신뢰를 만든다).
export function effectsFromCode(code) {
  const [ar, vc, le, ds] = code.split("");
  const dna = dnaFromMTTI(code);
  return [
    { icon: "📍", axis: "AR", tag: `pace ${dna.pace}`,
      title: ar === "A" ? "하루에 5곳까지 넣어요" : "하루 3곳, 사이에 쉬는 시간",
      sub: "일정 밀도" },
    { icon: "🍜", axis: "VC", tag: `route ${dna.route}`,
      title: vc === "V" ? "유명한 곳보다 골목 가게 먼저" : "후기 많은 곳부터 채워요",
      sub: "장소를 고르는 기준" },
    { icon: "🍽️", axis: "LE", tag: `food ${dna.food}`,
      title: le === "E" ? "밥은 분위기 좋은 곳으로" : "밥은 동선에서 가까운 곳으로",
      sub: "식사 자리 기준" },
    { icon: "🎟️", axis: "DS", tag: `flex ${dna.flex}`,
      title: ds === "D" ? "틀어질 때를 대비해 대안을 넣어요" : "여백을 남겨 그때 정하게 해요",
      sub: "계획이 어긋났을 때" },
  ];
}

// MTTI 4축 UI 정의 (테스트 결과 + 내 정보 공용)
export const MTTI_AXIS_DEFS = [
  { axis: "AR", aLabel: "알찬", rLabel: "여유", color: "#0EA5E9", bg: "#EFF8FF" },
  { axis: "VC", aLabel: "탐험", rLabel: "안정", color: "#10B981", bg: "#ECFDF5" },
  { axis: "LE", aLabel: "탐구", rLabel: "감성", color: "#8B5CF6", bg: "#F5F3FF" },
  { axis: "DS", aLabel: "계획", rLabel: "즉흥", color: "#F97316", bg: "#FFF7ED" },
];

// MTTI 코드 → 엔진용 5축 DNA 파생 (엔진 프롬프트 불변, 입력 형태 유지)
export function dnaFromMTTI(code) {
  const [ar, vc, le, ds] = code.split("");
  return {
    pace:   ar === "A" ? "빽빽" : "느긋",
    rhythm: ar === "A" ? "아침형" : "저녁형",
    route:  vc === "V" ? "로컬" : "랜드마크",
    food:   le === "E" ? "미식" : "효율",
    flex:   ds === "D" ? "플랜B" : "강행",
  };
}

// ── V2 성향 벡터(taste vector) — 초개인화 엔진 입력 ──
// 설계문서 변환식(Eachus·Plog 기반). D/S는 벡터 미포함 — flex로만 직결.
// clamp(0,100). 같은 16유형이어도 벡터가 다르면 엔진 출력이 달라진다.
export function tasteFromAxes({ AR = 0, VC = 0, LE = 0 }) {
  const clamp = (x) => Math.round(Math.max(0, Math.min(100, x)));
  return {
    photo:    clamp(50 - LE * 0.35 - AR * 0.10),
    local:    clamp(50 + VC * 0.45),
    nature:   clamp(50 - AR * 0.25 + VC * 0.10),
    food:     clamp(50 - LE * 0.30 + AR * 0.15),
    luxury:   clamp(50 - VC * 0.40),
    activity: clamp(50 + AR * 0.40 + VC * 0.20),
  };
}
