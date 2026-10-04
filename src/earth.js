// earth.js — 地球：昼夜着色、夜灯、云层、大气、地质演化、人造卫星
import * as THREE from 'three';
import { TEXTURES } from './generated-assets.js';
import { ERAS, TIME_MAX } from './data.js';
import { loadTexture } from './core.js';

const EARTH_VERT = /* glsl */`
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;
void main() {
  vUv = uv;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const EARTH_FRAG = /* glsl */`
uniform sampler2D uDay;
uniform sampler2D uNightMap;
uniform vec3 uSunDir;
uniform float uIce;      // 极盖强度
uniform float uLava;     // 岩浆程度
uniform float uSat;      // 饱和度
uniform vec3 uTint;      // 色调
uniform float uNight;    // 夜灯强度
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a * vnoise(p); p *= 2.13; a *= 0.5; }
  return v;
}

void main() {
  vec3 N = normalize(vNormalW);
  vec3 sunDir = normalize(uSunDir);
  float ndl = dot(N, sunDir);
  float dayMix = smoothstep(-0.06, 0.22, ndl);

  vec3 dayColor = texture2D(uDay, vUv).rgb;
  float lum = dot(dayColor, vec3(0.299, 0.587, 0.114));
  dayColor = mix(vec3(lum), dayColor, uSat) * uTint;

  // 极盖：纬度越高越白，uIce 控制扩张范围
  float lat = abs(N.y);
  float iceEdge = mix(1.05, 0.30, uIce);
  float ice = smoothstep(iceEdge, iceEdge + 0.12, lat + fbm(vUv * 24.0) * 0.05);
  dayColor = mix(dayColor, vec3(0.90, 0.94, 1.0), ice * 0.9);

  // 岩浆地表（冥古宙）：三平面投影 fbm 裂纹 + 发光熔岩（避免 UV 极点条纹）
  if (uLava > 0.001) {
    vec3 an = abs(N) + 0.001;
    float n = (fbm(N.xy * 7.0 + uTime * 0.004) * an.z
             + fbm(N.yz * 7.0) * an.x
             + fbm(N.zx * 7.0) * an.y) / (an.x + an.y + an.z);
    float cracks = smoothstep(0.40, 0.60, n);
    float glow = fbm(N.zx * 3.5 + N.xy * 2.0);
    vec3 crust = vec3(0.08, 0.05, 0.04);
    vec3 magma = mix(vec3(0.72, 0.16, 0.02), vec3(0.85, 0.52, 0.10), glow);
    vec3 lavaCol = mix(magma, crust, cracks);
    lavaCol += magma * (1.0 - cracks) * 0.55;
    dayColor = mix(dayColor, lavaCol, uLava);
  }

  // 昼夜混合：白天受光，夜晚城市灯光
  float terminator = smoothstep(-0.12, 0.12, ndl);
  vec3 lit = dayColor * (0.03 + dayMix * 1.15);
  vec3 nightMap = texture2D(uNightMap, vUv).rgb;
  vec3 night = nightMap * uNight * (1.0 - terminator) * 1.6;
  // 夜面基础环境光，避免死黑
  lit += dayColor * (1.0 - dayMix) * 0.012;
  vec3 col = lit + night;
  gl_FragColor = vec4(col, 1.0);
}`;

const ATMO_VERT = /* glsl */`
varying vec3 vNormalV;
varying vec3 vViewDir;
void main() {
  vNormalV = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const ATMO_FRAG = /* glsl */`
uniform vec3 uColor;
uniform float uStrength;
varying vec3 vNormalV;
varying vec3 vViewDir;
void main() {
  float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 3.2);
  gl_FragColor = vec4(uColor, 1.0) * rim * uStrength;
}`;

export class Earth {
  constructor({ hiRes = true } = {}) {
    this.group = new THREE.Group();          // 位于轨道位置（自转轴倾斜）
    this.spinGroup = new THREE.Group();      // 自转
    this.tiltGroup = new THREE.Group();      // 黄赤交角
    this.tiltGroup.rotation.z = THREE.MathUtils.degToRad(23.4);
    this.tiltGroup.add(this.spinGroup);
    this.group.add(this.tiltGroup);

    const dayTex = loadTexture(TEXTURES[hiRes ? 'earth_day_8k' : 'earth_day']);
    const nightTex = loadTexture(TEXTURES[hiRes ? 'earth_night_8k' : 'earth_night']);
    this.uniforms = {
      uDay: { value: dayTex },
      uNightMap: { value: nightTex },
      uSunDir: { value: new THREE.Vector3(1, 0, 0) },
      uIce: { value: 0.1 }, uLava: { value: 0 }, uSat: { value: 1 },
      uTint: { value: new THREE.Vector3(1, 1, 1) },
      uNight: { value: 1 }, uTime: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: EARTH_VERT, fragmentShader: EARTH_FRAG,
    });
    this.surface = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), mat);
    this.surface.name = 'earth-surface';
    this.spinGroup.add(this.surface);

    // 云层（被太阳点光源照亮）
    const cloudTex = loadTexture(TEXTURES.earth_clouds);
    this.cloudMat = new THREE.MeshLambertMaterial({
      map: cloudTex, alphaMap: cloudTex, transparent: true, opacity: 0.85,
      depthWrite: false,
    });
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(1.018, 64, 64), this.cloudMat);
    this.clouds.renderOrder = 2;
    this.spinGroup.add(this.clouds);

    // 大气边缘
    this.atmoUniforms = {
      uColor: { value: new THREE.Color(0.35, 0.6, 1.0) },
      uStrength: { value: 0.9 },
    };
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 64, 64),
      new THREE.ShaderMaterial({
        uniforms: this.atmoUniforms, vertexShader: ATMO_VERT, fragmentShader: ATMO_FRAG,
        side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    atmo.renderOrder = 3;
    this.group.add(atmo);

    // 人造卫星（示意）
    this.satellites = new THREE.Group();
    this._buildSatellites();
    this.group.add(this.satellites);

    this.yearsBP = 0;
    this.setCosmicTime(new URLSearchParams(location.search).get('time') ? -parseFloat(new URLSearchParams(location.search).get('time')) : 0);
  }

  _buildSatellites() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb8c4cc, metalness: 0.7, roughness: 0.4 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x2255aa, metalness: 0.5, roughness: 0.6 });
    this._satList = [];
    const rng = mulberry32(42);
    for (let i = 0; i < 14; i++) {
      const sat = new THREE.Group();
      const iss = i === 0;
      const s = iss ? 0.05 : 0.022;
      const body = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s * 0.7), bodyMat);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(s * 3.2, s * 0.06, s * 0.9), panelMat);
      sat.add(body, panel);
      const r = iss ? 1.12 : 1.18 + rng() * 0.7;
      const inc = rng() * Math.PI * 0.8;
      const speed = (iss ? 1.6 : 0.6 + rng() * 0.9) * (rng() > 0.5 ? 1 : -1);
      const phase = rng() * Math.PI * 2;
      this._satList.push({ sat, r, inc, speed, phase });
      this.satellites.add(sat);
    }
  }

  setCosmicTime(yearsBP) {
    this.yearsBP = Math.max(0, Math.min(TIME_MAX, yearsBP));
    // 找关键帧插值
    let a = ERAS[0], b = ERAS[0];
    for (let i = 0; i < ERAS.length - 1; i++) {
      if (this.yearsBP >= ERAS[i].t && this.yearsBP <= ERAS[i + 1].t) { a = ERAS[i]; b = ERAS[i + 1]; break; }
      if (this.yearsBP > ERAS[i + 1].t) { a = b = ERAS[i + 1]; }
    }
    const k = b.t === a.t ? 0 : (this.yearsBP - a.t) / (b.t - a.t);
    const L = (x, y) => x + (y - x) * k;
    const L3 = (x, y) => new THREE.Vector3(L(x[0], y[0]), L(x[1], y[1]), L(x[2], y[2]));
    this.uniforms.uIce.value = L(a.ice, b.ice);
    this.uniforms.uLava.value = L(a.lava, b.lava);
    this.uniforms.uSat.value = L(a.sat, b.sat);
    this.uniforms.uTint.value.copy(L3(a.tint, b.tint));
    this.uniforms.uNight.value = L(a.night, b.night);
    this.cloudMat.opacity = 0.85 * L(a.clouds, b.clouds);
    this.atmoUniforms.uColor.value.copy(L3(a.atmo, b.atmo));
    const modern = this.yearsBP < 1000;
    this.satellites.visible = modern;   // 航天时代之前没有人造卫星
    this.currentEra = k < 0.5 ? a : b;
    return this.currentEra;
  }

  update(dt, simDays, sunWorldPos) {
    this.spinGroup.rotation.y = simDays * 0.35;
    this.clouds.rotation.y = simDays * 0.42;
    this.uniforms.uTime.value += dt;
    // 太阳方向（世界 → 地球局部：地球在 spinGroup 里，近似用世界向量即可，倾斜角小）
    const wp = new THREE.Vector3();
    this.group.getWorldPosition(wp);
    this.uniforms.uSunDir.value.copy(sunWorldPos).sub(wp).normalize();
    for (const s of this._satList) {
      const ang = s.phase + simDays * s.speed * 6;
      s.sat.position.set(Math.cos(ang) * s.r, Math.sin(ang * 0.6) * s.r * Math.sin(s.inc) * 0.4, Math.sin(ang) * s.r);
      s.sat.rotation.y = -ang;
    }
  }
}

// 可复现随机数
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
