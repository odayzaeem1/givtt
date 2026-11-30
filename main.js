/* =====================================================================
   Our Museum — 3D memory museum (Three.js r160)
   ===================================================================== */
import * as THREE from "three";

const CFG = window.MUSEUM_CONFIG;
const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ */
/* Language                                                            */
/* ------------------------------------------------------------------ */
const params = new URLSearchParams(location.search);
const toOverride = (params.get("to") || "").trim().slice(0, 40);
let lang = params.get("lang") === "en" || params.get("lang") === "ar" ? params.get("lang") : (CFG.defaultLang === "en" ? "en" : "ar");

function fill(str) {
  const to = toOverride || CFG.names.to[lang];
  const from = CFG.names.from[lang];
  return String(str).replaceAll("{to}", to).replaceAll("{from}", from);
}
function t(key) { return fill(CFG.texts[lang][key]); }

/* ------------------------------------------------------------------ */
/* Renderer / WebGL check                                              */
/* ------------------------------------------------------------------ */
function showWarn(title, sub) {
  $("loading").classList.remove("show");
  $("warnTitle").textContent = title;
  $("warnSub").textContent = sub;
  $("warn").classList.add("show");
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
} catch (e) {
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  showWarn("WebGL", t("webglError"));
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$("app").appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#efe9e4");
scene.fog = new THREE.Fog("#efe9e4", 18, 60);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 200);
function fitCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.fov = aspect < 1 ? 72 : 58; // wider view on portrait phones
  camera.updateProjectionMatrix();
}
fitCamera();

const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ------------------------------------------------------------------ */
/* Dimensions                                                          */
/* ------------------------------------------------------------------ */
const PHOTOS = Array.isArray(CFG.photos) ? CFG.photos : [];
const W = 10;                                   // hall width
const H = 5;                                    // hall height
const SPACING = 6;                              // distance between frames on the same wall
const pairs = Math.max(1, Math.ceil(PHOTOS.length / 2));
const L = Math.max(26, pairs * SPACING + 18);   // hall length
const HALF_L = L / 2;
const END_Z = -HALF_L;                          // screen wall
const START_Z = HALF_L - 5.5;
const BENCH = { x: 0, z: END_Z + 5, w: 3.2, d: 0.9 };
const TRIGGER_Z = END_Z + 9.5;

/* ------------------------------------------------------------------ */
/* Helpers: canvas textures                                            */
/* ------------------------------------------------------------------ */
function canvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth, size, weight) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px Tajawal, system-ui, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    s -= 2;
  } while (s > 12);
}

function makeFloorTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#d9c3a5";
  g.fillRect(0, 0, 512, 512);
  const plank = 64;
  for (let i = 0; i < 8; i++) {
    const shade = 200 + ((i * 37) % 30);
    g.fillStyle = `rgb(${shade + 20}, ${shade - 5}, ${shade - 40})`;
    g.fillRect(0, i * plank, 512, plank - 2);
    g.fillStyle = "rgba(120, 90, 60, .25)";
    g.fillRect(0, i * plank + plank - 2, 512, 2);
    const off = (i % 2) * 256 + 120;
    g.fillRect(off % 512, i * plank, 2, plank);
    for (let k = 0; k < 6; k++) {
      g.strokeStyle = "rgba(140, 105, 70, .08)";
      g.beginPath();
      const y = i * plank + 8 + k * 9;
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + 3, 340, y - 3, 512, y + 1);
      g.stroke();
    }
  }
  const tex = canvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(W / 4, L / 4);
  return tex;
}

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 40, 4, 128, 110, 140);
  grd.addColorStop(0, "rgba(255, 240, 215, .9)");
  grd.addColorStop(0.45, "rgba(255, 230, 200, .35)");
  grd.addColorStop(1, "rgba(255, 230, 200, 0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return canvasTexture(c);
}

function makeBlobTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,.35)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return canvasTexture(c);
}

function makeHeartTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#ff5c7a";
  g.beginPath();
  g.moveTo(64, 110);
  g.bezierCurveTo(10, 72, 8, 30, 38, 22);
  g.bezierCurveTo(52, 18, 62, 28, 64, 38);
  g.bezierCurveTo(66, 28, 76, 18, 90, 22);
  g.bezierCurveTo(120, 30, 118, 72, 64, 110);
  g.fill();
  return canvasTexture(c);
}

function makeFallbackPhoto(index) {
  const c = document.createElement("canvas");
  c.width = 600; c.height = 800;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, 800);
  grd.addColorStop(0, "#ffd1dc");
  grd.addColorStop(1, "#ffe9d6");
  g.fillStyle = grd;
  g.fillRect(0, 0, 600, 800);
  g.fillStyle = "#ffffff";
  g.font = "160px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("❤", 300, 360);
  g.fillStyle = "#a07a85";
  g.font = "700 44px Tajawal, system-ui, sans-serif";
  g.fillText(String(index + 1), 300, 520);
  return canvasTexture(c);
}

/* ------------------------------------------------------------------ */
/* Room                                                                */
/* ------------------------------------------------------------------ */
const room = new THREE.Group();
scene.add(room);

const wallMat = new THREE.MeshStandardMaterial({ color: "#f3efea", roughness: 0.95 });
const floorMat = new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.75 });
const ceilMat = new THREE.MeshStandardMaterial({ color: "#fbfaf8", roughness: 1 });
const trimMat = new THREE.MeshStandardMaterial({ color: "#d8d0c6", roughness: 0.8 });

const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), floorMat);
floor.rotation.x = -Math.PI / 2;
room.add(floor);

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ceilMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = H;
room.add(ceiling);

const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallMat);
leftWall.rotation.y = Math.PI / 2;
leftWall.position.set(-W / 2, H / 2, 0);
room.add(leftWall);

const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallMat);
rightWall.rotation.y = -Math.PI / 2;
rightWall.position.set(W / 2, H / 2, 0);
room.add(rightWall);

const endWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
endWall.position.set(0, H / 2, END_Z);
room.add(endWall);

const startWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
startWall.rotation.y = Math.PI;
startWall.position.set(0, H / 2, HALF_L);
room.add(startWall);

// baseboards
[[-W / 2 + 0.03, 0, Math.PI / 2, L], [W / 2 - 0.03, 0, -Math.PI / 2, L]].forEach(([x, , ry, len]) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, 0.05), trimMat);
  b.rotation.y = ry;
  b.position.set(x, 0.09, 0);
  room.add(b);
});
[END_Z + 0.03, HALF_L - 0.03].forEach((z) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(W, 0.18, 0.05), trimMat);
  b.position.set(0, 0.09, z);
  room.add(b);
});

// ceiling light panels
const panelMat = new THREE.MeshBasicMaterial({ color: "#fffaf0", toneMapped: false });
for (let z = HALF_L - 3; z > END_Z + 2; z -= 4) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), panelMat);
  p.rotation.x = Math.PI / 2;
  p.position.set(0, H - 0.01, z);
  room.add(p);
}

// lights
scene.add(new THREE.HemisphereLight("#ffffff", "#cdbfb0", 1.25));
const sun = new THREE.DirectionalLight("#fff4e6", 1.1);
sun.position.set(3, 10, 6);
scene.add(sun);
const endLight = new THREE.PointLight("#ffe2c4", 18, 16, 2);
endLight.position.set(0, 4, END_Z + 4);
scene.add(endLight);

// bench
const benchGroup = new THREE.Group();
const woodMat = new THREE.MeshStandardMaterial({ color: "#8a6a4f", roughness: 0.6 });
const metalMat = new THREE.MeshStandardMaterial({ color: "#3a3a3a", roughness: 0.4, metalness: 0.6 });
const seat = new THREE.Mesh(new THREE.BoxGeometry(BENCH.w, 0.1, BENCH.d), woodMat);
seat.position.y = 0.48;
benchGroup.add(seat);
[-1, 1].forEach((s) => {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, BENCH.d - 0.1), metalMat);
  leg.position.set(s * (BENCH.w / 2 - 0.2), 0.23, 0);
  benchGroup.add(leg);
});
benchGroup.position.set(BENCH.x, 0, BENCH.z);
room.add(benchGroup);

/* ------------------------------------------------------------------ */
/* Big screen on the end wall                                          */
/* ------------------------------------------------------------------ */
const screenCanvas = document.createElement("canvas");
screenCanvas.width = 1024;
screenCanvas.height = 576;
const screenTex = canvasTexture(screenCanvas);

function drawCatOnCanvas(g, cx, cy, s) {
  g.save();
  g.translate(cx, cy);
  g.scale(s, s);
  g.lineWidth = 3;
  g.strokeStyle = "#3b3b3b";
  g.lineJoin = "round";
  g.fillStyle = "#fff";
  g.beginPath(); g.moveTo(-38, -18); g.lineTo(-32, -52); g.lineTo(-10, -32); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(38, -18); g.lineTo(32, -52); g.lineTo(10, -32); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, 0, 44, 38, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#3b3b3b";
  g.beginPath(); g.arc(-16, -2, 5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(16, -2, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f7b6c2";
  g.beginPath(); g.ellipse(-26, 10, 7, 4, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(26, 10, 7, 4, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-6, 8); g.quadraticCurveTo(0, 14, 6, 8); g.stroke();
  g.restore();
}

function drawScreen() {
  const g = screenCanvas.getContext("2d");
  g.clearRect(0, 0, 1024, 576);
  g.fillStyle = "#fffdfb";
  g.fillRect(0, 0, 1024, 576);
  g.direction = lang === "ar" ? "rtl" : "ltr";
  g.textAlign = "center";
  g.textBaseline = "middle";
  drawCatOnCanvas(g, 512, 150, 1.6);
  g.fillStyle = "#2e2a2b";
  fitText(g, t("screenTitle"), 900, 70, 800);
  g.fillText(t("screenTitle"), 512, 300);
  g.fillStyle = "#e8546f";
  fitText(g, "💌 " + t("introSmall"), 900, 44, 700);
  g.fillText("💌 " + t("introSmall"), 512, 390);
  // fake buttons
  roundRect(g, 330, 450, 200, 70, 35);
  g.fillStyle = "#e8546f"; g.fill();
  roundRect(g, 560, 458, 130, 54, 27);
  g.fillStyle = "#fff"; g.fill();
  g.strokeStyle = "#ddd"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#fff";
  fitText(g, t("yes"), 170, 36, 800);
  g.fillText(t("yes"), 430, 487);
  g.fillStyle = "#2e2a2b";
  fitText(g, t("no"), 110, 28, 700);
  g.fillText(t("no"), 625, 487);
  screenTex.needsUpdate = true;
}

const screenGroup = new THREE.Group();
const bezel = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.15, 0.12), new THREE.MeshStandardMaterial({ color: "#1d1d1f", roughness: 0.4 }));
screenGroup.add(bezel);
const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.87), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
screenMesh.position.z = 0.065;
screenGroup.add(screenMesh);
screenGroup.position.set(0, 2.45, END_Z + 0.08);
room.add(screenGroup);

/* ------------------------------------------------------------------ */
/* Frames                                                              */
/* ------------------------------------------------------------------ */
const frameMat = new THREE.MeshStandardMaterial({ color: "#2b211b", roughness: 0.45, metalness: 0.15 });
const matMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 });
const glowTex = makeGlowTexture();
const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const fixtureMat = new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.3, metalness: 0.7 });

const plaques = [];          // { canvas, tex, caption }
const frameSpots = [];       // { pos: Vector3, caption }

function drawPlaque(p) {
  const g = p.canvas.getContext("2d");
  const w = p.canvas.width, h = p.canvas.height;
  g.clearRect(0, 0, w, h);
  roundRect(g, 4, 4, w - 8, h - 8, 18);
  g.fillStyle = "#ffffff";
  g.fill();
  g.strokeStyle = "#e7ded6";
  g.lineWidth = 4;
  g.stroke();
  const text = p.caption ? (p.caption[lang] || p.caption.ar || p.caption.en || "") : "";
  g.direction = lang === "ar" ? "rtl" : "ltr";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#2e2a2b";
  fitText(g, text, w - 48, 48, 700);
  g.fillText(text, w / 2, h / 2 + 3);
  p.tex.needsUpdate = true;
}

function buildFrame(index, tex) {
  const photo = PHOTOS[index];
  const img = tex.image;
  const aspect = img && img.width && img.height ? img.width / img.height : 0.75;
  const maxW = 2.5, maxH = 2.3;
  let pw = maxW, ph = maxW / aspect;
  if (ph > maxH) { ph = maxH; pw = maxH * aspect; }

  const group = new THREE.Group();

  const outer = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.34, ph + 0.34, 0.08), frameMat);
  outer.position.z = 0.04;
  group.add(outer);

  const mat = new THREE.Mesh(new THREE.PlaneGeometry(pw + 0.2, ph + 0.2), matMat);
  mat.position.z = 0.082;
  group.add(mat);

  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  pic.position.z = 0.085;
  group.add(pic);

  // plaque
  const pc = document.createElement("canvas");
  pc.width = 512; pc.height = 128;
  const ptex = canvasTexture(pc);
  const plaque = { canvas: pc, tex: ptex, caption: photo.caption };
  plaques.push(plaque);
  drawPlaque(plaque);
  const plaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: ptex, transparent: true, toneMapped: false }));
  plaqueMesh.position.set(0, -ph / 2 - 0.5, 0.02);
  group.add(plaqueMesh);

  // light wash + fixture
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(pw + 1.6, ph + 1.8), glowMat);
  glow.position.set(0, 0.35, 0.012);
  group.add(glow);
  const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.22, 12), fixtureMat);
  fixture.rotation.x = Math.PI / 2.6;
  fixture.position.set(0, ph / 2 + 0.75, 0.15);
  group.add(fixture);

  // placement: even index -> left wall, odd -> right wall
  const left = index % 2 === 0;
  const slot = Math.floor(index / 2);
  const z = HALF_L - 7 - slot * SPACING - (left ? 0 : SPACING / 2);
  const x = left ? -W / 2 + 0.01 : W / 2 - 0.01;
  group.position.set(x, 2.45, z);
  group.rotation.y = left ? Math.PI / 2 : -Math.PI / 2;
  room.add(group);

  frameSpots.push({ pos: new THREE.Vector3(left ? -W / 2 + 1.6 : W / 2 - 1.6, 0, z), caption: photo.caption });
}

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */
const blobTex = makeBlobTexture();

function makeCharacter(c, isGirl) {
  const M = (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 });
  const skin = M(c.skin), hair = M(c.hair), shoe = M(c.shoes), pants = M(c.pants);
  const top = M(isGirl ? c.top : c.shirt);
  const cap = (r, len, mat) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const HIP = 0.92;
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(0.12 * side, HIP, 0);
    body.add(hip);
    const thigh = cap(0.09, 0.3, pants);
    thigh.position.y = -0.21;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);
    const shin = cap(0.078, 0.3, pants);
    shin.position.y = -0.21;
    knee.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.27), shoe);
    foot.position.set(0, -0.46, 0.05);
    knee.add(foot);
    legs.push({ hip, knee });
  }

  const torso = cap(0.2, 0.42, top);
  torso.scale.set(1.15, 1, 0.8);
  torso.position.y = 1.27;
  body.add(torso);

  if (!isGirl) {
    const vest = cap(0.212, 0.22, M(c.vest));
    vest.scale.set(1.15, 1, 0.82);
    vest.position.y = 1.2;
    body.add(vest);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 10), skin);
  neck.position.y = 1.7;
  body.add(neck);

  const head = new THREE.Group();
  head.position.y = 1.92;
  body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), skin));

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.235, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), hair);
  hairCap.rotation.x = -0.35;
  hairCap.position.set(0, 0.02, -0.01);
  head.add(hairCap);
  if (isGirl) {
    const longHair = cap(0.2, 0.32, hair);
    longHair.scale.set(1.1, 1, 0.6);
    longHair.position.set(0, -0.18, -0.1);
    head.add(longHair);
  } else {
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.1), hair);
    fringe.position.set(0, 0.14, 0.15);
    fringe.rotation.x = 0.4;
    head.add(fringe);
  }

  const eyeMat = new THREE.MeshBasicMaterial({ color: "#1b1b1b" });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
    eye.position.set(0.075 * s, 0.0, 0.2);
    head.add(eye);
    if (isGirl) {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), new THREE.MeshBasicMaterial({ color: "#f3a3ae", transparent: true, opacity: 0.8 }));
      blush.position.set(0.12 * s, -0.06, 0.185);
      blush.rotation.y = 0.5 * s;
      head.add(blush);
    }
  }

  const arms = [];
  let ring = null;
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.3 * side, 1.55, 0);
    body.add(shoulder);
    const arm = cap(0.065, 0.42, top);
    arm.position.y = -0.27;
    shoulder.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), skin);
    hand.position.y = -0.56;
    shoulder.add(hand);
    arms.push(shoulder);
    if (!isGirl && side === 1) {
      ring = new THREE.Group();
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), new THREE.MeshStandardMaterial({ color: "#e8c25a", metalness: 0.9, roughness: 0.25 }));
      ring.add(band);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), new THREE.MeshStandardMaterial({ color: "#e9f6ff", metalness: 0.2, roughness: 0.05, emissive: "#9fd6ff", emissiveIntensity: 0.6 }));
      gem.position.y = 0.065;
      ring.add(gem);
      ring.position.set(0, -0.66, 0.02);
      ring.visible = false;
      shoulder.add(ring);
    }
  }

  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.012;
  root.add(blob);

  root.scale.setScalar(0.9);
  scene.add(root);

  return { root, body, legs, arms, head, ring, phase: Math.random() * 6, amp: 0, pose: "walk", yaw: Math.PI, moving: false };
}

const boy = makeCharacter(CFG.characters.boy, false);
const girl = makeCharacter(CFG.characters.girl, true);

function lerpAngle(a, b, k) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
const damp = (k, dt) => 1 - Math.exp(-k * dt);

function animateCharacter(ch, dt, time) {
  const k = damp(12, dt);
  ch.amp += ((ch.moving && ch.pose === "walk" ? 1 : 0) - ch.amp) * damp(8, dt);
  if (ch.moving) ch.phase += dt * 9;

  let tgt;
  if (ch.pose === "kneel") {
    tgt = { bodyY: -0.42, hip: [-1.57, 0], knee: [1.57, 1.57], arm: [0.05, -1.35], armZ: [0.05, 0], headX: -0.25 };
  } else if (ch.pose === "cheer") {
    tgt = { bodyY: 0, hip: [0, 0], knee: [0, 0], arm: [-2.75, -2.75], armZ: [-0.35, 0.35], headX: 0.1 };
  } else {
    const s = Math.sin(ch.phase);
    const a = ch.amp;
    const breathe = Math.sin(time * 2) * 0.02 * (1 - a);
    tgt = {
      bodyY: Math.abs(Math.sin(ch.phase)) * 0.045 * a,
      hip: [s * 0.55 * a, -s * 0.55 * a],
      knee: [Math.max(0, -s) * 0.8 * a, Math.max(0, s) * 0.8 * a],
      arm: [-s * 0.5 * a + breathe, s * 0.5 * a + breathe],
      armZ: [0.06, -0.06],
      headX: 0
    };
  }
  ch.body.position.y += (tgt.bodyY - ch.body.position.y) * k;
  for (let i = 0; i < 2; i++) {
    ch.legs[i].hip.rotation.x += (tgt.hip[i] - ch.legs[i].hip.rotation.x) * k;
    ch.legs[i].knee.rotation.x += (tgt.knee[i] - ch.legs[i].knee.rotation.x) * k;
    ch.arms[i].rotation.x += (tgt.arm[i] - ch.arms[i].rotation.x) * k;
    ch.arms[i].rotation.z += (tgt.armZ[i] - ch.arms[i].rotation.z) * k;
  }
  ch.head.rotation.x += (tgt.headX - ch.head.rotation.x) * k;
  ch.root.rotation.y = lerpAngle(ch.root.rotation.y, ch.yaw, damp(10, dt));
  if (ch.ring) ch.ring.visible = ch.pose === "kneel";
}

/* ------------------------------------------------------------------ */
/* Collision                                                           */
/* ------------------------------------------------------------------ */
const R = 0.35;
function collide(p) {
  p.x = THREE.MathUtils.clamp(p.x, -W / 2 + R, W / 2 - R);
  p.z = THREE.MathUtils.clamp(p.z, END_Z + R, HALF_L - R);
  // bench (circle vs AABB)
  const minX = BENCH.x - BENCH.w / 2, maxX = BENCH.x + BENCH.w / 2;
  const minZ = BENCH.z - BENCH.d / 2, maxZ = BENCH.z + BENCH.d / 2;
  const cx = THREE.MathUtils.clamp(p.x, minX, maxX);
  const cz = THREE.MathUtils.clamp(p.z, minZ, maxZ);
  const dx = p.x - cx, dz = p.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 < R * R) {
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      p.x = cx + (dx / d) * R;
      p.z = cz + (dz / d) * R;
    } else {
      // centre inside the box: push out along the shortest axis
      const pushes = [[p.x - minX, -1, 0], [maxX - p.x, 1, 0], [p.z - minZ, 0, -1], [maxZ - p.z, 0, 1]];
      pushes.sort((a, b) => a[0] - b[0]);
      const [dist, sx, sz] = pushes[0];
      p.x += sx * (dist + R);
      p.z += sz * (dist + R);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */
const keys = new Set();
const KEYMAP = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
window.addEventListener("keydown", (e) => {
  const k = KEYMAP[e.code];
  if (k) { keys.add(k); if (state === "explore") e.preventDefault(); }
});
window.addEventListener("keyup", (e) => { const k = KEYMAP[e.code]; if (k) keys.delete(k); });
window.addEventListener("blur", () => keys.clear());

const isTouch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
if (isTouch) document.body.classList.add("touch");

const joy = { x: 0, y: 0, id: null };
const joyEl = $("joystick"), knob = $("joyKnob");
function joyMove(e) {
  const r = joyEl.getBoundingClientRect();
  const max = r.width / 2;
  let dx = e.clientX - (r.left + max);
  let dy = e.clientY - (r.top + max);
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  joy.x = dx / max;
  joy.y = -dy / max;
}
function joyEnd(e) {
  if (e.pointerId !== joy.id) return;
  joy.id = null; joy.x = 0; joy.y = 0;
  knob.style.transform = "";
}
joyEl.addEventListener("pointerdown", (e) => {
  joy.id = e.pointerId;
  joyEl.setPointerCapture(e.pointerId);
  joyMove(e);
});
joyEl.addEventListener("pointermove", (e) => { if (e.pointerId === joy.id) joyMove(e); });
joyEl.addEventListener("pointerup", joyEnd);
joyEl.addEventListener("pointercancel", joyEnd);

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */
let state = "loading";          // loading | intro | explore | cutscene | question | success
let cutsceneTimer = 0;
let noCount = 0;
const camTarget = new THREE.Vector3();
const camLook = new THREE.Vector3();
const camLookCurrent = new THREE.Vector3();

function resetPositions() {
  boy.root.position.set(-0.45, 0, START_Z);
  girl.root.position.set(0.45, 0, START_Z + 0.2);
  boy.yaw = girl.yaw = Math.PI;
  boy.root.rotation.y = girl.root.rotation.y = Math.PI;
  boy.pose = girl.pose = "walk";
  boy.moving = girl.moving = false;
  boy.body.position.y = girl.body.position.y = 0;
  placeCameraBehind(true);
}

function placeCameraBehind(instant) {
  const p = boy.root.position;
  const fx = Math.sin(boy.yaw), fz = Math.cos(boy.yaw);
  const back = camera.aspect < 1 ? 5.2 : 4.4;
  camTarget.set(p.x - fx * back, camera.aspect < 1 ? 3.1 : 2.75, p.z - fz * back);
  camTarget.x = THREE.MathUtils.clamp(camTarget.x, -W / 2 + 0.4, W / 2 - 0.4);
  camTarget.z = THREE.MathUtils.clamp(camTarget.z, END_Z + 0.6, HALF_L - 0.4);
  camLook.set(p.x + fx * 2, 1.55, p.z + fz * 2);
  if (instant) {
    camera.position.copy(camTarget);
    camLookCurrent.copy(camLook);
    camera.lookAt(camLookCurrent);
  }
}

/* ------------------------------------------------------------------ */
/* UI / i18n                                                           */
/* ------------------------------------------------------------------ */
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $("langBtn").textContent = lang === "ar" ? "EN" : "ع";
  $("controlsHint").textContent = isTouch ? t("hintMobile") : t("hintDesktop");
  updateSubtitle();
}

function updateSubtitle() {
  const subs = CFG.texts[lang].subtitles || [];
  $("qSub").textContent = subs.length ? fill(subs[Math.min(noCount, subs.length - 1)]) : "";
}

function redrawTextures() {
  drawScreen();
  plaques.forEach(drawPlaque);
}

$("langBtn").addEventListener("click", () => {
  lang = lang === "ar" ? "en" : "ar";
  applyLang();
  redrawTextures();
  if (lastCaption) $("caption").textContent = lastCaption[lang] || lastCaption.ar || lastCaption.en || "";
});

let lastCaption = null;
function showCaption(caption) {
  const el = $("caption");
  if (caption === lastCaption) return;
  lastCaption = caption;
  if (caption) {
    el.textContent = caption[lang] || caption.ar || caption.en || "";
    el.classList.add("show");
  } else {
    el.classList.remove("show");
  }
}

// music (optional)
let audio = null;
if (CFG.music) {
  audio = new Audio(CFG.music);
  audio.loop = true;
  audio.volume = 0.6;
  $("musicBtn").classList.remove("hidden");
  $("musicBtn").addEventListener("click", () => {
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
    $("musicBtn").style.opacity = audio.paused ? "0.5" : "1";
  });
}

$("startBtn").addEventListener("click", () => {
  $("intro").classList.remove("show");
  state = "explore";
  document.body.classList.add("exploring");
  if (audio) audio.play().catch(() => {});
  const goal = $("goal");
  goal.classList.add("show");
  setTimeout(() => goal.classList.remove("show"), 4500);
});

/* Question logic: every "No" makes "Yes" bigger */
const yesBtn = $("yesBtn"), noBtn = $("noBtn");
noBtn.addEventListener("click", () => {
  noCount++;
  const g = 1 + noCount * 0.45;
  document.documentElement.style.setProperty("--g", String(g));
  updateSubtitle();
  noBtn.classList.remove("shake");
  void noBtn.offsetWidth; // restart animation
  noBtn.classList.add("shake");
  if (noCount >= 6) {
    noBtn.classList.add("hidden");
    yesBtn.classList.add("full");
  }
});

yesBtn.addEventListener("click", () => {
  if (state !== "question") return;
  state = "success";
  $("question").classList.remove("show");
  girl.pose = "cheer";
  spawnHearts();
  startConfetti();
  setTimeout(() => { if (state === "success") $("success").classList.add("show"); }, 1400);
});

$("replayBtn").addEventListener("click", () => {
  $("success").classList.remove("show");
  noCount = 0;
  document.documentElement.style.setProperty("--g", "1");
  noBtn.classList.remove("hidden");
  yesBtn.classList.remove("full");
  updateSubtitle();
  hearts.forEach((h) => { h.sprite.visible = false; h.life = 0; });
  resetPositions();
  state = "explore";
  document.body.classList.add("exploring");
});

/* ------------------------------------------------------------------ */
/* 3D hearts                                                           */
/* ------------------------------------------------------------------ */
const heartMat = new THREE.SpriteMaterial({ map: makeHeartTexture(), transparent: true, depthWrite: false, toneMapped: false });
const hearts = [];
for (let i = 0; i < 36; i++) {
  const sprite = new THREE.Sprite(heartMat.clone());
  sprite.visible = false;
  scene.add(sprite);
  hearts.push({ sprite, life: 0, vel: new THREE.Vector3(), delay: 0 });
}
function spawnHearts() {
  const c = boy.root.position.clone().add(girl.root.position).multiplyScalar(0.5);
  hearts.forEach((h, i) => {
    h.sprite.position.set(c.x + (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 0.8, c.z + (Math.random() - 0.5) * 1.2);
    h.vel.set((Math.random() - 0.5) * 0.5, 0.8 + Math.random() * 0.9, (Math.random() - 0.5) * 0.5);
    h.life = 3 + Math.random() * 2;
    h.delay = i * 0.06;
    h.sprite.scale.setScalar(0.25 + Math.random() * 0.25);
    h.sprite.visible = false;
  });
}
function updateHearts(dt) {
  hearts.forEach((h) => {
    if (h.life <= 0) return;
    if (h.delay > 0) { h.delay -= dt; return; }
    h.sprite.visible = true;
    h.life -= dt;
    h.sprite.position.addScaledVector(h.vel, dt);
    h.sprite.material.opacity = Math.min(1, h.life);
    if (h.life <= 0) h.sprite.visible = false;
  });
}

/* ------------------------------------------------------------------ */
/* 2D confetti                                                         */
/* ------------------------------------------------------------------ */
const cvs = $("confetti");
const cctx = cvs.getContext("2d");
let confetti = [];
let confettiEnd = 0;
function sizeConfetti() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cvs.width = Math.floor(window.innerWidth * dpr);
  cvs.height = Math.floor(window.innerHeight * dpr);
  cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
sizeConfetti();
function startConfetti() {
  const colors = ["#e8546f", "#ffb3c1", "#ffd166", "#ffffff", "#c9a7ff"];
  confetti = [];
  for (let i = 0; i < 160; i++) {
    confetti.push({
      x: Math.random() * window.innerWidth,
      y: -20 - Math.random() * window.innerHeight * 0.6,
      vx: (Math.random() - 0.5) * 80,
      vy: 120 + Math.random() * 160,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 8,
      size: 6 + Math.random() * 8,
      color: colors[i % colors.length],
      heart: Math.random() < 0.35
    });
  }
  confettiEnd = performance.now() + 6000;
}
function drawConfetti(dt) {
  if (!confetti.length) return;
  cctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  const now = performance.now();
  confetti.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    cctx.save();
    cctx.translate(p.x, p.y);
    cctx.rotate(p.rot);
    cctx.fillStyle = p.color;
    if (p.heart) {
      cctx.font = `${p.size * 2}px system-ui, sans-serif`;
      cctx.fillText("♥", -p.size / 2, p.size / 2);
    } else {
      cctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    }
    cctx.restore();
  });
  if (now > confettiEnd) {
    confetti = confetti.filter((p) => p.y < window.innerHeight + 40);
    if (!confetti.length) cctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  } else {
    confetti.forEach((p) => { if (p.y > window.innerHeight + 20) { p.y = -20; p.x = Math.random() * window.innerWidth; } });
  }
}

/* ------------------------------------------------------------------ */
/* Update loops                                                        */
/* ------------------------------------------------------------------ */
const SPEED = 3.2;
const TURN = 2.4;
const tmp = new THREE.Vector3();

function updateExplore(dt) {
  let fwd = (keys.has("f") ? 1 : 0) - (keys.has("b") ? 1 : 0);
  let turn = (keys.has("l") ? 1 : 0) - (keys.has("r") ? 1 : 0);
  if (Math.abs(joy.y) > 0.15) fwd = THREE.MathUtils.clamp(fwd + joy.y, -1, 1);
  if (Math.abs(joy.x) > 0.15) turn = THREE.MathUtils.clamp(turn - joy.x, -1, 1);

  boy.yaw += turn * TURN * dt;
  boy.root.rotation.y = boy.yaw; // player turns instantly
  const fx = Math.sin(boy.yaw), fz = Math.cos(boy.yaw);
  const speed = fwd * SPEED * (fwd < 0 ? 0.6 : 1);
  const p = boy.root.position;
  p.x += fx * speed * dt;
  p.z += fz * speed * dt;
  collide(p);
  boy.moving = Math.abs(fwd) > 0.05 || Math.abs(turn) > 0.05;

  // girl follows beside him
  const rx = -fz, rz = fx; // his right-hand side (forward × up)
  tmp.set(p.x + rx * 0.8 - fx * 0.35, 0, p.z + rz * 0.8 - fz * 0.35);
  moveToward(girl, tmp, 4.2, dt, boy.yaw);

  // captions near frames
  let best = null, bestD = 3.2;
  for (const f of frameSpots) {
    const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
    if (d < bestD) { bestD = d; best = f.caption; }
  }
  showCaption(best);

  placeCameraBehind(false);

  if (p.z < TRIGGER_Z) startCutscene();
}

function moveToward(ch, target, maxSpeed, dt, idleYaw) {
  const p = ch.root.position;
  const dx = target.x - p.x, dz = target.z - p.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.08) {
    const step = Math.min(d, maxSpeed * dt * Math.min(1, d * 1.5 + 0.3));
    p.x += (dx / d) * step;
    p.z += (dz / d) * step;
    collide(p);
    ch.moving = d > 0.15;
    if (ch.moving) ch.yaw = Math.atan2(dx, dz);
    else if (idleYaw !== undefined) ch.yaw = idleYaw;
  } else {
    ch.moving = false;
    if (idleYaw !== undefined) ch.yaw = idleYaw;
  }
  return d;
}

const boySpot = new THREE.Vector3(-0.75, 0, END_Z + 7.2);
const girlSpot = new THREE.Vector3(0.75, 0, END_Z + 7.2);

function startCutscene() {
  state = "cutscene";
  cutsceneTimer = 0;
  keys.clear();
  joy.x = joy.y = 0;
  knob.style.transform = "";
  document.body.classList.remove("exploring");
  showCaption(null);
  $("goal").classList.remove("show");
  camTarget.set(0, 3.1, END_Z + 12.5);
  camLook.set(0, 2.1, END_Z);
}

function updateCutscene(dt) {
  cutsceneTimer += dt;
  const db = moveToward(boy, boySpot, 2.6, dt, Math.PI / 2);
  const dg = moveToward(girl, girlSpot, 2.6, dt, -Math.PI / 2);
  const arrived = db < 0.1 && dg < 0.1;
  if (arrived && boy.pose !== "kneel") boy.pose = "kneel";
  if ((arrived && cutsceneTimer > 2.2) || cutsceneTimer > 7) {
    boy.pose = "kneel";
    state = "question";
    updateSubtitle();
    $("question").classList.add("show");
  }
}

/* ------------------------------------------------------------------ */
/* Main loop                                                           */
/* ------------------------------------------------------------------ */
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  if (state === "explore") updateExplore(dt);
  else if (state === "cutscene") updateCutscene(dt);
  else if (state === "question" || state === "success") {
    boy.moving = girl.moving = false;
  }

  animateCharacter(boy, dt, time);
  animateCharacter(girl, dt, time);
  updateHearts(dt);

  if (state === "intro" || state === "loading") {
    // slow cinematic drift on the intro screen
    const a = time * 0.15;
    camTarget.set(Math.sin(a) * 2.2, 2.9, START_Z - 6 + Math.cos(a) * 1.2);
    camLook.set(0, 2.0, END_Z);
  }

  const kc = damp(state === "explore" ? 6 : 2.2, dt);
  camera.position.lerp(camTarget, kc);
  camLookCurrent.lerp(camLook, kc);
  camera.lookAt(camLookCurrent);

  drawConfetti(dt);
  renderer.render(scene, camera);
}

/* ------------------------------------------------------------------ */
/* Resize                                                              */
/* ------------------------------------------------------------------ */
window.addEventListener("resize", () => {
  fitCamera();
  renderer.setSize(window.innerWidth, window.innerHeight);
  sizeConfetti();
});

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
async function boot() {
  applyLang();
  try {
    await Promise.all([
      document.fonts.load("700 40px Tajawal", "abc"),
      document.fonts.load("700 40px Tajawal", "مرحبا"),
      document.fonts.load("800 40px Tajawal", "abc"),
      document.fonts.load("800 40px Tajawal", "مرحبا")
    ]);
  } catch (e) { /* fall back to system font */ }

  drawScreen();
  resetPositions();
  camera.position.set(0, 2.9, START_Z - 5);
  camLookCurrent.set(0, 2, END_Z);

  const loader = new THREE.TextureLoader();
  await Promise.all(PHOTOS.map((photo, i) => new Promise((resolve) => {
    loader.load(
      photo.src,
      (tex) => { buildFrame(i, tex); resolve(); },
      undefined,
      () => { console.warn("Photo not found, using placeholder:", photo.src); buildFrame(i, makeFallbackPhoto(i)); resolve(); }
    );
  })));

  renderer.compile(scene, camera);
  state = "intro";
  $("loading").classList.remove("show");
  $("intro").classList.add("show");
}

loop();
boot();
