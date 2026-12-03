/* =========================================
   태양계 3D — 천체 데이터
   - radius, distance: 화면에서 보기 좋게 줄인 크기·거리 (실제 비율 아님)
   - orbitDays: 실제 공전 주기(일) → 행성끼리의 빠르기 비율은 실제와 같음
   - rotationHours: 실제 자전 주기(시간), 음수는 거꾸로 돎
   - tilt: 실제 자전축 기울기(도)
   - facts: 정보 창에 보여 줄 실제 값
   ========================================= */

export const SUN = {
  id: "sun",
  name: "태양",
  nameEn: "Sun",
  kind: "항성",
  radius: 6,
  rotationHours: 609, // 적도 기준 약 25일
  facts: [
    ["지름", "약 139만 km (지구의 약 109배)"],
    ["표면 온도", "약 5,500℃"],
    ["나이", "약 46억 년"],
    ["질량", "태양계 전체 질량의 약 99.8%"]
  ],
  desc: "태양계의 중심에 있는 별(항성)입니다. 스스로 빛과 열을 내며, 그 빛을 받아 행성들이 밝게 보입니다."
};

export const PLANETS = [
  {
    id: "mercury", name: "수성", nameEn: "Mercury", kind: "지구형 행성",
    radius: 0.5, distance: 11, orbitDays: 88, rotationHours: 1407.6, tilt: 0.03,
    texture: { style: "rocky", colors: ["#5d5a57", "#8c8580", "#b5aea6"], seed: 11 },
    facts: [
      ["지름", "4,879 km"],
      ["태양과의 거리", "0.39 AU"],
      ["공전 주기", "약 88일"],
      ["자전 주기", "약 59일"]
    ],
    desc: "태양에 가장 가깝고 가장 작은 행성입니다. 대기가 거의 없어 낮과 밤의 온도 차가 매우 큽니다."
  },
  {
    id: "venus", name: "금성", nameEn: "Venus", kind: "지구형 행성",
    radius: 0.95, distance: 15, orbitDays: 224.7, rotationHours: -5832.5, tilt: 177.4,
    texture: { style: "venus", colors: ["#a8743a", "#d9b170", "#f3dfae"], seed: 22 },
    atmosphere: "#ffd9a0",
    facts: [
      ["지름", "12,104 km"],
      ["태양과의 거리", "0.72 AU"],
      ["공전 주기", "약 225일"],
      ["자전 주기", "약 243일 (거꾸로 돎)"]
    ],
    desc: "두꺼운 이산화 탄소 대기의 온실 효과 때문에 태양계에서 가장 뜨거운 행성입니다. (약 460℃)"
  },
  {
    id: "earth", name: "지구", nameEn: "Earth", kind: "지구형 행성",
    radius: 1, distance: 20, orbitDays: 365.25, rotationHours: 23.93, tilt: 23.4,
    texture: { style: "earth", seed: 33 },
    clouds: true,
    atmosphere: "#6fb6ff",
    moon: { name: "달", radius: 0.27, distance: 2.2, orbitDays: 27.3 },
    facts: [
      ["지름", "12,756 km"],
      ["태양과의 거리", "1.00 AU"],
      ["공전 주기", "약 365일"],
      ["자전 주기", "약 24시간"]
    ],
    desc: "표면에 액체 상태의 물이 있고, 지금까지 생명체가 확인된 유일한 행성입니다. 위성은 달 1개입니다."
  },
  {
    id: "mars", name: "화성", nameEn: "Mars", kind: "지구형 행성",
    radius: 0.7, distance: 26, orbitDays: 687, rotationHours: 24.6, tilt: 25.2,
    texture: { style: "rocky", colors: ["#6e2a14", "#b4532a", "#d9884e"], seed: 44, polar: true },
    atmosphere: "#ff9a6b",
    facts: [
      ["지름", "6,792 km"],
      ["태양과의 거리", "1.52 AU"],
      ["공전 주기", "약 687일"],
      ["자전 주기", "약 24시간 37분"]
    ],
    desc: "표면의 산화 철 때문에 붉게 보입니다. 태양계에서 가장 높은 화산인 올림푸스 산이 있습니다."
  },
  {
    id: "jupiter", name: "목성", nameEn: "Jupiter", kind: "목성형 행성",
    radius: 3.2, distance: 40, orbitDays: 4333, rotationHours: 9.93, tilt: 3.1,
    texture: {
      style: "gas", seed: 55, bands: 9, turbulence: 0.9, spot: true,
      colors: ["#c9a27a", "#e8d6b8", "#a8754d", "#f1e7d3", "#8f5f3e"]
    },
    facts: [
      ["지름", "142,984 km (지구의 약 11배)"],
      ["태양과의 거리", "5.20 AU"],
      ["공전 주기", "약 12년"],
      ["자전 주기", "약 10시간"]
    ],
    desc: "태양계에서 가장 큰 행성입니다. 표면의 붉은 점(대적점)은 지구보다 큰 거대한 폭풍입니다."
  },
  {
    id: "saturn", name: "토성", nameEn: "Saturn", kind: "목성형 행성",
    radius: 2.7, distance: 56, orbitDays: 10759, rotationHours: 10.6, tilt: 26.7,
    texture: {
      style: "gas", seed: 66, bands: 7, turbulence: 0.35,
      colors: ["#d8c08f", "#efe0b8", "#c4a76e", "#f5ead0", "#b8975e"]
    },
    ring: { inner: 3.4, outer: 6.2, colors: ["#bfa77a", "#e6d4ad", "#8f7b58"], opacity: 0.9 },
    facts: [
      ["지름", "120,536 km"],
      ["태양과의 거리", "9.58 AU"],
      ["공전 주기", "약 29년"],
      ["자전 주기", "약 10시간 30분"]
    ],
    desc: "얼음과 암석 조각으로 된 뚜렷한 고리가 있습니다. 밀도가 물보다 작습니다."
  },
  {
    id: "uranus", name: "천왕성", nameEn: "Uranus", kind: "목성형 행성",
    radius: 1.8, distance: 72, orbitDays: 30687, rotationHours: -17.2, tilt: 97.8,
    texture: { style: "ice", seed: 77, colors: ["#8fd3dc", "#a9e3e8", "#7cc4cf"] },
    atmosphere: "#9be8f0",
    ring: { inner: 2.5, outer: 3.1, colors: ["#6f8a92", "#9fb6bc", "#55686e"], opacity: 0.35 },
    facts: [
      ["지름", "51,118 km"],
      ["태양과의 거리", "19.2 AU"],
      ["공전 주기", "약 84년"],
      ["자전 주기", "약 17시간 (거꾸로 돎)"]
    ],
    desc: "자전축이 거의 옆으로 누워 있어, 굴러가듯 태양 주위를 돕니다. 대기의 메테인 때문에 청록색으로 보입니다."
  },
  {
    id: "neptune", name: "해왕성", nameEn: "Neptune", kind: "목성형 행성",
    radius: 1.75, distance: 86, orbitDays: 60190, rotationHours: 16.1, tilt: 28.3,
    texture: { style: "ice", seed: 88, colors: ["#2f5fd0", "#4a7ff0", "#2a4fae"], storms: true },
    atmosphere: "#5b8cff",
    facts: [
      ["지름", "49,528 km"],
      ["태양과의 거리", "30.1 AU"],
      ["공전 주기", "약 165년"],
      ["자전 주기", "약 16시간"]
    ],
    desc: "태양에서 가장 먼 행성입니다. 푸른색을 띠며, 태양계에서 가장 강한 바람이 붑니다."
  }
];

// 소행성대 (화성과 목성 사이)
export const ASTEROID_BELT = { inner: 30, outer: 35, count: 1800, orbitDays: 1700 };
