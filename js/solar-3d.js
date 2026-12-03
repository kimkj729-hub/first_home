/* =========================================
   태양계 3D — Three.js 장면
   - 별이 가득한 우주 배경 (은하수 띠 + 성운)
   - 일렁이는 태양 + 빛 번짐(블룸) 효과
   - 행성 8개 (공전·자전·자전축 기울기), 토성·천왕성 고리, 지구 구름·대기, 달
   - 화성과 목성 사이 소행성대
   - 행성 클릭 → 카메라가 날아가 따라가며 정보 창 표시
   Three.js 는 solar-3d.html 의 importmap 으로 인터넷(CDN)에서 불러옵니다.
   ========================================= */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { SUN, PLANETS, ASTEROID_BELT } from "./solar-3d-planets.js";
import { makePlanetCanvas, makeCloudCanvas, makeRingCanvas, makeGlowCanvas } from "./solar-3d-textures.js";

/* ---------- 화면 요소 ---------- */
const stage = document.getElementById("space-stage");
const host = document.getElementById("space-canvas");
const loading = document.getElementById("space-loading");
const infoPanel = document.getElementById("space-info");
const planetBar = document.getElementById("space-planets");
const ui = {
  pause: document.getElementById("space-pause"),
  speed: document.getElementById("space-speed"),
  speedText: document.getElementById("space-speed-text"),
  orbits: document.getElementById("space-orbits"),
  labels: document.getElementById("space-labels"),
  overview: document.getElementById("space-overview"),
  infoClose: document.getElementById("space-info-close"),
  infoName: document.getElementById("space-info-name"),
  infoKind: document.getElementById("space-info-kind"),
  infoFacts: document.getElementById("space-info-facts"),
  infoDesc: document.getElementById("space-info-desc")
};

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) {
    return false;
  }
}

if (!hasWebGL()) {
  loading.textContent = "이 브라우저에서는 3D(WebGL)를 사용할 수 없어요. 최신 크롬이나 엣지에서 열어 주세요.";
} else {
  start();
}

function start() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 렌더러·카메라·조작 ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  host.appendChild(renderer.domElement);

  // 행성 이름표 (HTML 글자를 3D 위치에 붙임)
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(stage.clientWidth, stage.clientHeight);
  labelRenderer.domElement.className = "space-label-layer";
  host.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, stage.clientWidth / stage.clientHeight, 0.1, 4000);
  const HOME = { pos: new THREE.Vector3(0, 70, 140), target: new THREE.Vector3(0, 0, 0) };
  camera.position.copy(HOME.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2;
  controls.maxDistance = 420;
  controls.target.copy(HOME.target);

  /* ---------- 빛 ---------- */
  scene.add(new THREE.AmbientLight(0x6070a0, 0.12));
  const sunLight = new THREE.PointLight(0xfff1dc, 3.2, 0, 0); // decay 0: 멀리 있는 행성도 밝게
  scene.add(sunLight);

  /* ---------- 공통 셰이더 조각: 3D 잡음 ---------- */
  const GLSL_NOISE = `
    float hash(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float noise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
        f.z);
    }
    float fbm(vec3 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
      return v;
    }
  `;

  /* ---------- 우주 배경: 은하수 띠 + 성운 ---------- */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {},
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: GLSL_NOISE + `
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 bandNormal = normalize(vec3(0.25, 1.0, 0.35));
        float band = exp(-pow(dot(d, bandNormal) / 0.2, 2.0));
        float n = fbm(d * 3.0);
        float dust = fbm(d * 7.0 + 4.0);
        vec3 col = vec3(0.004, 0.005, 0.012);
        col += band * (0.05 + 0.10 * n) * vec3(0.55, 0.52, 0.75);
        col -= band * smoothstep(0.55, 0.75, dust) * 0.05;
        col += smoothstep(0.52, 0.85, fbm(d * 2.0 + 10.0)) * vec3(0.16, 0.04, 0.22) * 0.55;
        col += smoothstep(0.55, 0.88, fbm(d * 2.4 + 31.0)) * vec3(0.02, 0.10, 0.16) * 0.6;
        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(2000, 64, 32), skyMat));

  /* ---------- 반짝이는 별 ---------- */
  const STAR_COUNT = 7000;
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starCol = new Float32Array(STAR_COUNT * 3);
  const starSize = new Float32Array(STAR_COUNT);
  const starPhase = new Float32Array(STAR_COUNT);
  const bandN = new THREE.Vector3(0.25, 1.0, 0.35).normalize();
  const tmp = new THREE.Vector3();
  const starTints = [
    new THREE.Color("#ffffff"), new THREE.Color("#cfe0ff"), new THREE.Color("#9fbfff"),
    new THREE.Color("#fff1d6"), new THREE.Color("#ffd2a1")
  ];
  for (let i = 0; i < STAR_COUNT; i++) {
    tmp.randomDirection();
    // 별의 40%는 은하수 띠 근처에 모이게
    if (Math.random() < 0.4) {
      tmp.addScaledVector(bandN, -tmp.dot(bandN) * (0.75 + Math.random() * 0.25)).normalize();
    }
    tmp.multiplyScalar(900 + Math.random() * 900);
    starPos.set([tmp.x, tmp.y, tmp.z], i * 3);
    const c = starTints[Math.floor(Math.random() * starTints.length)];
    const bright = Math.random() < 0.02 ? 2.2 : 0.6 + Math.random() * 0.6; // 아주 밝은 별 조금
    starCol.set([c.r * bright, c.g * bright, c.b * bright], i * 3);
    starSize[i] = Math.random() < 0.03 ? 3 + Math.random() * 3 : 1 + Math.random() * 1.6;
    starPhase[i] = Math.random() * Math.PI * 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute("size", new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute("phase", new THREE.BufferAttribute(starPhase, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() } },
    vertexShader: `
      attribute float size;
      attribute float phase;
      attribute vec3 color;
      uniform float uTime;
      uniform float uPixel;
      varying vec3 vColor;
      void main() {
        float tw = 0.75 + 0.25 * sin(uTime * (1.5 + fract(phase) * 2.0) + phase * 10.0);
        vColor = color * tw;
        gl_PointSize = size * uPixel;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor * a, a);
      }`
  });
  scene.add(new THREE.Points(starGeo, starMat));

  /* ---------- 태양: 일렁이는 표면 + 빛무리 ---------- */
  const sunMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: GLSL_NOISE + `
      uniform float uTime;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec3 p = normalize(vPos) * 3.0;
        float n1 = fbm(p + vec3(uTime * 0.05));
        float n2 = fbm(p * 2.3 - vec3(uTime * 0.08));
        float t = n1 * 0.6 + n2 * 0.4;
        vec3 col = mix(vec3(0.85, 0.22, 0.02), vec3(1.0, 0.68, 0.18), smoothstep(0.3, 0.68, t));
        col = mix(col, vec3(1.0, 0.95, 0.72), smoothstep(0.62, 0.85, t));
        float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.0);
        col += vec3(1.0, 0.45, 0.08) * rim * 0.7;
        gl_FragColor = vec4(col * 1.6, 1.0);
      }`
  });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(SUN.radius, 96, 64), sunMat);
  scene.add(sunMesh);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(makeGlowCanvas()),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true
  }));
  glow.scale.setScalar(SUN.radius * 4.2);
  scene.add(glow);

  /* ---------- 도우미 ---------- */
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  function canvasTexture(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    return t;
  }

  // 가장자리가 빛나는 대기층
  function makeAtmosphere(radius, color) {
    return new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.12, 48, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color(color) } },
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec3 vNormal;
          void main() {
            float i = pow(clamp(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 2.5);
            gl_FragColor = vec4(uColor * i * 1.4, i);
          }`
      })
    );
  }

  // 고리: 안쪽 → 바깥쪽으로 그림이 이어지게 UV를 다시 계산
  function makeRing(ring, planetSeed) {
    const geo = new THREE.RingGeometry(ring.inner, ring.outer, 160, 1);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      uv.setXY(i, (v.length() - ring.inner) / (ring.outer - ring.inner), 0.5);
    }
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: canvasTexture(makeRingCanvas(ring, planetSeed)),
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 1,
      metalness: 0
    }));
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  function makeLabel(text, cls) {
    const div = document.createElement("div");
    div.className = "space-label" + (cls ? " " + cls : "");
    div.textContent = text;
    return new CSS2DObject(div);
  }

  /* ---------- 행성 만들기 ---------- */
  const orbitGroup = new THREE.Group();
  scene.add(orbitGroup);
  const labelObjects = [];
  const clickable = [];  // 클릭할 수 있는 3D 물체
  const bodies = [];     // 태양 + 행성 (카메라 이동·정보 창용)

  const sunBody = { data: SUN, anchor: sunMesh, radius: SUN.radius, mesh: sunMesh };
  sunMesh.userData.body = sunBody;
  clickable.push(sunMesh);
  bodies.push(sunBody);
  const sunLabel = makeLabel("태양", "space-label--sun");
  sunLabel.position.set(0, SUN.radius + 1.6, 0);
  sunMesh.add(sunLabel);
  labelObjects.push(sunLabel);

  PLANETS.forEach((p) => {
    // 공전 궤도 선
    const pts = [];
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * p.distance, 0, Math.sin(a) * p.distance));
    }
    orbitGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x5a6f99, transparent: true, opacity: 0.32 })
    ));

    // anchor(공전 위치) → tilt(자전축 기울기) → mesh(자전)
    const anchor = new THREE.Object3D();
    const tilt = new THREE.Object3D();
    tilt.rotation.z = THREE.MathUtils.degToRad(p.tilt);
    anchor.add(tilt);
    scene.add(anchor);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.radius, 64, 48),
      new THREE.MeshStandardMaterial({
        map: canvasTexture(makePlanetCanvas(p.texture, p.radius > 2 ? 1024 : 512)),
        roughness: p.texture.style === "gas" || p.texture.style === "ice" ? 0.85 : 1,
        metalness: 0
      })
    );
    tilt.add(mesh);

    let clouds = null;
    if (p.clouds) {
      clouds = new THREE.Mesh(
        new THREE.SphereGeometry(p.radius * 1.015, 64, 48),
        new THREE.MeshStandardMaterial({ map: canvasTexture(makeCloudCanvas(7)), transparent: true, depthWrite: false })
      );
      tilt.add(clouds);
    }
    if (p.atmosphere) tilt.add(makeAtmosphere(p.radius, p.atmosphere));
    if (p.ring) tilt.add(makeRing(p.ring, p.texture.seed));

    let moon = null;
    if (p.moon) {
      const pivot = new THREE.Object3D();
      anchor.add(pivot);
      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(p.moon.radius, 32, 24),
        new THREE.MeshStandardMaterial({
          map: canvasTexture(makePlanetCanvas({ style: "rocky", colors: ["#4d4b49", "#7d7a76", "#a9a6a0"], seed: 99 }, 256)),
          roughness: 1
        })
      );
      moonMesh.position.x = p.moon.distance;
      pivot.add(moonMesh);
      moon = { pivot, orbitDays: p.moon.orbitDays };
    }

    const label = makeLabel(p.name);
    label.position.set(0, p.radius + 0.9, 0);
    anchor.add(label);
    labelObjects.push(label);

    const body = {
      data: p, anchor, mesh, clouds, moon, radius: p.radius,
      phase: Math.random() * Math.PI * 2 // 시작 위치를 행성마다 다르게
    };
    mesh.userData.body = body;
    clickable.push(mesh);
    bodies.push(body);
  });

  /* ---------- 소행성대 ---------- */
  const belt = new THREE.Group();
  scene.add(belt);
  {
    const geo = new THREE.IcosahedronGeometry(0.14, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a8178, roughness: 1, flatShading: true });
    const rocks = new THREE.InstancedMesh(geo, mat, ASTEROID_BELT.count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const e = new THREE.Euler();
    for (let i = 0; i < ASTEROID_BELT.count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = ASTEROID_BELT.inner + Math.random() * (ASTEROID_BELT.outer - ASTEROID_BELT.inner);
      const y = (Math.random() - 0.5) * 1.2;
      e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      q.setFromEuler(e);
      const k = 0.4 + Math.random() * 1.4;
      s.set(k, k * (0.6 + Math.random() * 0.6), k);
      m.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), q, s);
      rocks.setMatrixAt(i, m);
    }
    belt.add(rocks);
  }

  /* ---------- 후처리: 빛 번짐(블룸) ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(stage.clientWidth, stage.clientHeight), 0.9, 0.55, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- 아래쪽 천체 버튼 ---------- */
  const buttons = new Map();
  bodies.forEach((b) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "space-planet-btn";
    btn.textContent = b.data.name;
    btn.addEventListener("click", () => focusOn(b));
    planetBar.appendChild(btn);
    buttons.set(b, btn);
  });

  /* ---------- 카메라 이동 ---------- */
  let focus = null;        // 따라가는 천체
  let flying = false;      // 날아가는 중인지
  let homing = false;      // 전체 보기로 돌아가는 중인지
  const lastFocusPos = new THREE.Vector3();
  const flyOffset = new THREE.Vector3();
  const worldPos = new THREE.Vector3();

  function bodyPosition(b, out) {
    return b.anchor.getWorldPosition(out);
  }

  function focusOn(b) {
    focus = b;
    flying = true;
    homing = false;
    // 행성은 햇빛을 받는 낮쪽에서 비스듬히(낮과 밤의 경계가 보이게) 다가가고,
    // 태양은 지금 보는 방향을 살려서 다가갑니다
    bodyPosition(b, worldPos);
    let dir;
    if (b === sunBody) {
      dir = camera.position.clone().sub(worldPos).normalize();
    } else {
      dir = worldPos.clone().negate().normalize();                  // 행성 → 태양 방향
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(50));
    }
    dir.y = Math.max(dir.y, 0.3);
    dir.normalize();
    const dist = b.radius * (b.data.ring ? 7 : 5.5) + 2;
    flyOffset.copy(dir.multiplyScalar(dist));
    lastFocusPos.copy(worldPos);
    showInfo(b);
    buttons.forEach((btn, key) => btn.classList.toggle("is-active", key === b));
    if (window.playSfx) window.playSfx("warp");
  }

  function goHome() {
    focus = null;
    flying = false;
    homing = true;
    hideInfo();
    buttons.forEach((btn) => btn.classList.remove("is-active"));
  }

  // 사용자가 직접 화면을 돌리면 자동 비행은 멈추고, 따라가기는 유지
  controls.addEventListener("start", () => {
    flying = false;
    homing = false;
  });

  /* ---------- 정보 창 ---------- */
  function showInfo(b) {
    const d = b.data;
    ui.infoName.textContent = d.name + " · " + d.nameEn;
    ui.infoKind.textContent = d.kind;
    ui.infoFacts.textContent = "";
    d.facts.forEach(([k, v]) => {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      ui.infoFacts.append(dt, dd);
    });
    ui.infoDesc.textContent = d.desc;
    infoPanel.hidden = false;
  }
  function hideInfo() {
    infoPanel.hidden = true;
  }

  /* ---------- 클릭·마우스 올리기 ---------- */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downAt = null;

  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(clickable, false)[0];
    return hit ? hit.object.userData.body : null;
  }

  renderer.domElement.addEventListener("pointerdown", (ev) => { downAt = [ev.clientX, ev.clientY]; });
  renderer.domElement.addEventListener("pointerup", (ev) => {
    if (!downAt) return;
    const moved = Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]);
    downAt = null;
    if (moved > 5) return; // 끌기(회전)는 클릭이 아님
    const b = pick(ev);
    if (b) focusOn(b);
  });
  renderer.domElement.addEventListener("pointermove", (ev) => {
    if (ev.buttons) return;
    renderer.domElement.style.cursor = pick(ev) ? "pointer" : "grab";
  });

  /* ---------- 조작 패널 ---------- */
  const BASE_DAYS_PER_SEC = 10; // 속도 1 = 1초에 10일
  let speed = reduceMotion ? 0.3 : 1;
  let paused = false;
  ui.speed.value = speed;

  function updateSpeedText() {
    const days = Math.round(speed * BASE_DAYS_PER_SEC * 10) / 10;
    ui.speedText.textContent = paused ? "멈춤" : "1초에 " + days + "일";
  }
  ui.speed.addEventListener("input", () => {
    speed = Number(ui.speed.value);
    updateSpeedText();
  });
  ui.pause.addEventListener("click", () => {
    paused = !paused;
    ui.pause.textContent = paused ? "▶ 재생" : "⏸ 멈춤";
    ui.pause.setAttribute("aria-pressed", paused ? "true" : "false");
    updateSpeedText();
  });
  ui.orbits.addEventListener("change", () => { orbitGroup.visible = ui.orbits.checked; });
  ui.labels.addEventListener("change", () => {
    labelObjects.forEach((l) => { l.visible = ui.labels.checked; });
  });
  ui.overview.addEventListener("click", goHome);
  ui.infoClose.addEventListener("click", hideInfo);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") goHome();
  });
  updateSpeedText();

  /* ---------- 화면 크기 맞추기 ---------- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
  }
  new ResizeObserver(resize).observe(stage);

  /* ---------- 움직이기 ---------- */
  const clock = new THREE.Clock();
  let simDays = 0;
  let elapsed = 0;

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.1);
    elapsed += dt;
    if (!paused) simDays += dt * speed * BASE_DAYS_PER_SEC;

    sunMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uTime.value = elapsed;
    sunMesh.rotation.y = (simDays * 24 / SUN.rotationHours) * Math.PI * 2 * 0.05;

    bodies.forEach((b) => {
      const p = b.data;
      if (!p.distance) return; // 태양
      const a = b.phase + (simDays / p.orbitDays) * Math.PI * 2;
      b.anchor.position.set(Math.cos(a) * p.distance, 0, -Math.sin(a) * p.distance);
      // 자전: 실제 빠르기 비율을 살리되, 보기 편하게 느리게
      b.mesh.rotation.y = (simDays * 24 / p.rotationHours) * Math.PI * 2 * 0.02;
      if (b.clouds) b.clouds.rotation.y = b.mesh.rotation.y * 1.15;
      if (b.moon) b.moon.pivot.rotation.y = (simDays / b.moon.orbitDays) * Math.PI * 2;
    });
    belt.rotation.y = -(simDays / ASTEROID_BELT.orbitDays) * Math.PI * 2;

    // 카메라: 선택한 천체로 날아가거나 따라가기
    const k = 1 - Math.exp(-dt * 3);
    if (focus) {
      bodyPosition(focus, worldPos);
      const delta = worldPos.clone().sub(lastFocusPos);
      camera.position.add(delta);
      controls.target.add(delta);
      if (flying) {
        controls.target.lerp(worldPos, k);
        camera.position.lerp(worldPos.clone().add(flyOffset), k);
        if (camera.position.distanceTo(worldPos.clone().add(flyOffset)) < 0.05) flying = false;
      }
      lastFocusPos.copy(worldPos);
    } else if (homing) {
      controls.target.lerp(HOME.target, k);
      camera.position.lerp(HOME.pos, k);
      if (camera.position.distanceTo(HOME.pos) < 0.1) homing = false;
    }

    controls.update();
    composer.render();
    labelRenderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  loading.hidden = true;
  tick();
}
