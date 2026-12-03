/* =========================================
   태양계 3D — 행성 표면 그림 만들기
   이미지 파일 없이, 잡음(노이즈) 계산으로 행성 표면을 직접 그립니다.
   모든 함수는 <canvas>를 돌려주고, js/solar-3d.js 가 Three.js 텍스처로 씁니다.
   ========================================= */

/* ---------- 잡음(노이즈) ---------- */
function makeNoise(seed) {
  function hash(i, j, k) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683) ^ Math.imul(seed, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const fade = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  function noise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
    return lerp(
      lerp(lerp(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), lerp(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
      lerp(lerp(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), lerp(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
      w
    );
  }

  // 여러 크기의 잡음을 겹쳐 자연스러운 무늬를 만듭니다
  function fbm(x, y, z, octaves = 5) {
    let sum = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise(x * freq, y * freq, z * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum / norm;
  }

  return { noise, fbm };
}

/* ---------- 색 도우미 ---------- */
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smoothstep = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
// 여러 색 사이를 t(0~1)로 부드럽게 오갑니다
function gradient(colors, t) {
  t = clamp01(t) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(t));
  return mix(colors[i], colors[i + 1], t - i);
}

/* ---------- 구(공) 표면 전체를 한 칸씩 칠하기 ----------
   (가로 = 경도, 세로 = 위도) 공 위의 3D 좌표로 잡음을 구해서 이음매가 생기지 않습니다 */
function paint(w, h, fn) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const phi = ((y + 0.5) / h) * Math.PI;
    const sinP = Math.sin(phi);
    const ny = Math.cos(phi);
    for (let x = 0; x < w; x++) {
      const theta = ((x + 0.5) / w) * Math.PI * 2;
      const c = fn(sinP * Math.cos(theta), ny, sinP * Math.sin(theta), theta);
      const k = (y * w + x) * 4;
      d[k] = c[0];
      d[k + 1] = c[1];
      d[k + 2] = c[2];
      d[k + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// 두 경도 사이의 가장 짧은 각도 차이
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/* ---------- 행성 표면 ---------- */
export function makePlanetCanvas(spec, size = 512) {
  const { fbm } = makeNoise(spec.seed || 1);
  const colors = (spec.colors || []).map(rgb);
  const w = size, h = size / 2;

  switch (spec.style) {
    // 암석 행성 (수성, 화성, 달)
    case "rocky":
      return paint(w, h, (x, y, z) => {
        const n = fbm(x * 3, y * 3, z * 3, 6);
        const detail = fbm(x * 14 + 5, y * 14, z * 14, 3);
        let c = gradient(colors, (n * 0.8 + detail * 0.2 - 0.3) / 0.45);
        // 크레이터 느낌의 어두운 얼룩
        const crater = smoothstep(0.62, 0.7, fbm(x * 9 + 20, y * 9, z * 9, 2));
        c = mix(c, mix(c, [20, 18, 16], 0.6), crater * 0.5);
        if (spec.polar) {
          const cap = smoothstep(0.86, 0.92, Math.abs(y) + (n - 0.5) * 0.1);
          c = mix(c, [240, 236, 230], cap);
        }
        return c;
      });

    // 금성: 소용돌이치는 두꺼운 구름
    case "venus":
      return paint(w, h, (x, y, z) => {
        const warp = fbm(x * 3, y * 3, z * 3, 4) * 1.6;
        const n = fbm(x * 1.5 + warp, y * 5, z * 1.5 + warp, 5);
        return gradient(colors, (n - 0.3) / 0.45);
      });

    // 지구: 바다, 대륙, 극지방 얼음
    case "earth":
      return paint(w, h, (x, y, z) => {
        const n = fbm(x * 2.2, y * 2.2, z * 2.2, 6);
        const ice = smoothstep(0.84, 0.9, Math.abs(y) + (n - 0.5) * 0.15);
        let c;
        if (n < 0.53) {
          c = mix(rgb("#0a2754"), rgb("#1d5d9e"), smoothstep(0.3, 0.53, n));
        } else {
          const m = fbm(x * 5 + 7, y * 5, z * 5, 4);
          const desert = smoothstep(0.55, 0.75, 1 - Math.abs(y) * 2.2) * smoothstep(0.45, 0.6, m);
          c = mix(rgb("#2c6a2a"), rgb("#6e8c3b"), smoothstep(0.3, 0.7, m));
          c = mix(c, rgb("#b39a62"), desert);
          c = mix(c, rgb("#7b6a55"), smoothstep(0.62, 0.72, n));
        }
        return mix(c, [238, 244, 248], ice);
      });

    // 목성·토성: 가로 띠 무늬
    case "gas":
      return paint(w, h, (x, y, z, theta) => {
        const turb = (fbm(x * 3, y * 3, z * 3, 5) - 0.5) * spec.turbulence;
        const band = (Math.sin(y * spec.bands * Math.PI + turb * 6) + 1) / 2;
        const streak = fbm(x * 2, y * 40, z * 2, 3);
        let c = gradient(colors, band * 0.82 + streak * 0.18);
        if (spec.spot) {
          // 목성의 대적점
          const dLat = (y + 0.36) / 0.075;
          const dLon = angleDiff(theta, 1.2) / 0.24;
          const e = dLat * dLat + dLon * dLon;
          if (e < 1) c = mix(c, rgb("#b4503a"), (1 - e) * 0.85);
        }
        return c;
      });

    // 천왕성·해왕성: 부드러운 푸른 빛깔
    case "ice":
      return paint(w, h, (x, y, z, theta) => {
        const soft = fbm(x * 1.5, y * 1.5, z * 1.5, 3);
        const band = ((Math.sin(y * 5 * Math.PI + (fbm(x * 2, y * 2, z * 2, 4) - 0.5) * 1.2) + 1) / 2) * 0.35;
        let c = gradient(colors, band + soft * 0.4);
        if (spec.storms) {
          // 해왕성의 대흑점
          const dLat = (y + 0.3) / 0.06;
          const dLon = angleDiff(theta, 2.5) / 0.2;
          const e = dLat * dLat + dLon * dLon;
          if (e < 1) c = mix(c, rgb("#16276b"), (1 - e) * 0.8);
        }
        return c;
      });

    default:
      return paint(w, h, () => [128, 128, 128]);
  }
}

/* ---------- 지구 구름 (투명한 바탕) ---------- */
export function makeCloudCanvas(seed = 5, size = 512) {
  const { fbm } = makeNoise(seed);
  return paint(size, size / 2, (x, y, z) => {
    const n = fbm(x * 3 + 3, y * 3, z * 3, 6);
    return [255, 255, 255, smoothstep(0.5, 0.7, n) * 235];
  });
}

/* ---------- 고리 (안쪽 → 바깥쪽으로 가로 한 줄) ---------- */
export function makeRingCanvas(ring, seed = 9) {
  const { fbm } = makeNoise(seed);
  const colors = ring.colors.map(rgb);
  const w = 1024, h = 4;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(w, h);

  for (let x = 0; x < w; x++) {
    const r = x / (w - 1);
    const n = fbm(r * 50, 0.5, 0.5, 4);
    let a = ring.opacity * (0.3 + 0.7 * n);
    a *= smoothstep(0, 0.06, r) * smoothstep(1, 0.92, r); // 가장자리는 흐리게
    if (r > 0.6 && r < 0.66) a *= 0.12;                     // 고리 사이의 틈
    const c = gradient(colors, n);
    for (let y = 0; y < h; y++) {
      const k = (y * w + x) * 4;
      img.data[k] = c[0];
      img.data[k + 1] = c[1];
      img.data[k + 2] = c[2];
      img.data[k + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/* ---------- 태양 주변의 빛무리 ---------- */
export function makeGlowCanvas() {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(255, 236, 190, 1)");
  g.addColorStop(0.2, "rgba(255, 190, 90, 0.55)");
  g.addColorStop(0.45, "rgba(255, 120, 30, 0.18)");
  g.addColorStop(1, "rgba(255, 90, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return canvas;
}
