// space.js — 星空背景、银河粒子盘、程序化星系图鉴
import * as THREE from 'three';
import { GALAXIES } from './data.js';
import { mulberry32 } from './earth.js';

// 软圆点粒子：自定义 shader，gl_PointCoord 圆形衰减，杜绝方块点
const PTS_VERT = /* glsl */`
attribute float aSize;
attribute vec3 aColor;
uniform float uPixelRatio;
uniform float uScaleRef;
varying vec3 vColor;
varying float vFade;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float s = aSize;
  #ifdef ATTENUATE
    s = aSize * uScaleRef / max(1.0, -mv.z);
  #endif
  gl_PointSize = clamp(s * uPixelRatio, 0.75, 72.0);
  // 近距离粒子淡出，避免身处星系盘内部时出现巨大光斑
  vFade = smoothstep(260.0, 1800.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const PTS_FRAG = /* glsl */`
varying vec3 vColor;
varying float vFade;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.08, r) * vFade;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
}`;

function pointsFromArrays(positions, colors, size = 1.6, attenuation = true) {
  const count = positions.length / 3;
  const sizes = new Float32Array(count).fill(size);
  return softPoints(positions, colors, sizes, attenuation);
}

export function softPoints(positions, colors, sizes, attenuation = true) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: PTS_VERT, fragmentShader: PTS_FRAG,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uScaleRef: { value: (window.innerHeight || 900) / (2 * Math.tan(THREE.MathUtils.degToRad(23))) },
    },
    defines: attenuation ? { ATTENUATE: 1 } : {},
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

// 球壳星空 + 银河带增密
export function createStarfield(count = 9000) {
  const rng = mulberry32(20261004);
  const pos = [], col = [], sizes = [];
  const bandN = new THREE.Vector3(0.42, 0.85, 0.32).normalize(); // 银道法线（倾斜）
  for (let i = 0; i < count; i++) {
    const inBand = rng() < 0.42;
    const dir = new THREE.Vector3(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1).normalize();
    if (inBand) {
      const band = dir.clone().sub(bandN.clone().multiplyScalar(dir.dot(bandN)));
      dir.lerp(band.normalize(), 0.72).normalize();
    }
    const r = 140000 + rng() * 30000;
    pos.push(dir.x * r, dir.y * r, dir.z * r);
    const t = rng();
    const c = t < 0.62 ? [1, 1, 1] : t < 0.82 ? [0.75, 0.85, 1] : [1, 0.85, 0.7];
    const b = 0.35 + rng() * 0.65;
    col.push(c[0] * b, c[1] * b, c[2] * b);
    sizes.push(0.8 + rng() * 1.7);
  }
  return softPoints(pos, col, sizes, false);
}

// 对数旋臂
function spiralGalaxy({ arms = 2, size = 4000, hue = 0.6, count = 9000, seed = 7, thickness = 0.06, bulge = 0.22 }) {
  const rng = mulberry32(seed);
  const pos = [], col = [];
  const armColor = new THREE.Color().setHSL(hue, 0.55, 0.62);
  const coreColor = new THREE.Color(1.0, 0.93, 0.78);
  for (let i = 0; i < count; i++) {
    const inBulge = rng() < bulge;
    let x, y, z, c;
    if (inBulge) {
      const r = Math.pow(rng(), 2.2) * size * 0.24;
      const th = rng() * Math.PI * 2, ph = Math.acos(rng() * 2 - 1);
      x = r * Math.sin(ph) * Math.cos(th); y = r * Math.cos(ph) * 0.8; z = r * Math.sin(ph) * Math.sin(th);
      c = coreColor.clone().multiplyScalar(0.5 + rng() * 0.7);
    } else {
      const arm = i % arms;
      const t = Math.pow(rng(), 0.65);
      const ang = t * 4.6 + (arm / arms) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const r = size * (0.18 + t * 0.82);
      const spread = size * 0.05 * (0.4 + t);
      x = Math.cos(ang) * r + (rng() - 0.5) * spread;
      z = Math.sin(ang) * r + (rng() - 0.5) * spread;
      y = (rng() - 0.5) * size * thickness * (0.3 + t);
      c = armColor.clone().lerp(coreColor, Math.max(0, 0.75 - t)).multiplyScalar(0.35 + rng() * 0.75);
    }
    pos.push(x, y, z); col.push(c.r, c.g, c.b);
  }
  return pointsFromArrays(pos, col, Math.max(6, size * 0.004));
}

function ellipticalGalaxy({ size = 3000, hue = 0.11, count = 7000, seed = 11 }) {
  const rng = mulberry32(seed);
  const pos = [], col = [];
  const cBase = new THREE.Color().setHSL(hue, 0.35, 0.7);
  for (let i = 0; i < count; i++) {
    const r = Math.pow(rng(), 2.6) * size;
    const th = rng() * Math.PI * 2, ph = Math.acos(rng() * 2 - 1);
    const x = r * Math.sin(ph) * Math.cos(th), y = r * Math.cos(ph) * 0.75, z = r * Math.sin(ph) * Math.sin(th);
    const b = Math.max(0.15, 1.1 - r / size);
    pos.push(x, y, z); col.push(cBase.r * b, cBase.g * b, cBase.b * b);
  }
  return pointsFromArrays(pos, col, Math.max(6, size * 0.004));
}

function irregularGalaxy({ size = 2500, hue = 0.55, count = 5500, seed = 13 }) {
  const rng = mulberry32(seed);
  const pos = [], col = [];
  const cA = new THREE.Color().setHSL(hue, 0.6, 0.65);
  const clusters = 4 + Math.floor(rng() * 3);
  const centers = [];
  for (let i = 0; i < clusters; i++) centers.push([(rng() - 0.5) * size, (rng() - 0.5) * size * 0.35, (rng() - 0.5) * size]);
  for (let i = 0; i < count; i++) {
    const [cx, cy, cz] = centers[i % clusters];
    const s = size * 0.16;
    const x = cx + (rng() - 0.5) * s * 2.6, y = cy + (rng() - 0.5) * s, z = cz + (rng() - 0.5) * s * 2.6;
    const c = cA.clone().multiplyScalar(0.3 + rng() * 0.8);
    pos.push(x, y, z); col.push(c.r, c.g, c.b);
  }
  return pointsFromArrays(pos, col, Math.max(5, size * 0.005));
}

export class GalaxyAtlas {
  constructor() {
    this.group = new THREE.Group();
    this.galaxies = [];
    // 银河系：中心偏移，使太阳系（原点）位于约 2/3 半径的旋臂附近
    const mw = spiralGalaxy({ size: 7000, hue: 0.58, count: 14000, seed: 99, bulge: 0.3 });
    mw.position.set(-4600, 0, -4600 * 0.6);
    this.group.add(mw);
    this.milkyWay = mw;
    this.galaxies.push({ id: 'milky-way', zh: '银河系', en: 'Milky Way', object: mw, size: 7000, home: true });

    for (const g of GALAXIES) {
      if (g.home) continue;
      const dir = new THREE.Vector3(...g.dir).normalize();
      let obj;
      if (g.type === 'spiral') obj = spiralGalaxy({ size: g.size, hue: g.hue, seed: g.id.length * 31 });
      else if (g.type === 'elliptical') obj = ellipticalGalaxy({ size: g.size, hue: g.hue, seed: g.id.length * 37 });
      else if (g.type === 'edgeon') { obj = spiralGalaxy({ size: g.size, hue: g.hue, seed: 51, thickness: 0.015, bulge: 0.3 }); }
      else if (g.type === 'sombrero') obj = spiralGalaxy({ size: g.size, hue: g.hue, seed: 77, thickness: 0.02, bulge: 0.5 });
      else obj = irregularGalaxy({ size: g.size, hue: g.hue, seed: g.id.length * 41 });
      obj.position.copy(dir.multiplyScalar(g.dist));
      obj.rotation.set(Math.random() * 0.6 - 0.3, Math.random() * Math.PI, Math.random() * 0.6 - 0.3);
      this.group.add(obj);
      this.galaxies.push({ id: g.id, zh: g.zh, en: g.en, object: obj, size: g.size, type: g.type });
    }
    // 草帽星系加一条暗色尘埃带示意
    const sombrero = this.galaxies.find((x) => x.id === 'm104');
    if (sombrero) {
      const lane = new THREE.Mesh(
        new THREE.TorusGeometry(sombrero.size * 0.62, sombrero.size * 0.05, 8, 96),
        new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0.85 }),
      );
      lane.rotation.x = Math.PI / 2;
      sombrero.object.add(lane);
    }
  }

  update(simDays) {
    this.milkyWay.rotation.y = simDays * 0.0002;
  }

  getTargets() {
    return this.galaxies.map((g) => ({
      id: g.id, zh: g.zh, en: g.en, object: g.object, radius: g.size * 1.7, kind: 'galaxy',
    }));
  }
}
