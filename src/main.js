// main.js — ORBIT 装配与逐帧调度
import * as THREE from 'three';
import { createRenderer, CameraRig, latLonToVec3 } from './core.js';
import { Earth } from './earth.js';
import { SolarSystem } from './solar.js';
import { GalaxyAtlas, createStarfield } from './space.js';
import { MotionTrails } from './trails.js';
import { EarthSense } from './weather.js';
import { UI, worldPos } from './ui.js';
import { PLANETS, GALAXIES, MOON, SIM_DAYS_PER_SEC, SUN_R, TIME_MAX } from './data.js';

const canvas = document.getElementById('scene');
const renderer = createRenderer(canvas);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030509);
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.01, 240000);
const rig = new CameraRig(camera, canvas);

// 检测纹理能力：GPU 最大纹理尺寸决定用 8K 还是 2K
const maxTex = renderer.capabilities.maxTextureSize || 4096;
const hiRes = maxTex >= 8192 && !/Mobi|Android/i.test(navigator.userAgent);

const loaderSub = document.getElementById('loader-sub');
loaderSub.textContent = hiRes ? '加载 8K 地球纹理' : '加载 2K 地球纹理';

const earth = new Earth({ hiRes });
const solar = new SolarSystem(earth);
scene.add(solar.group);
const atlas = new GalaxyAtlas();
scene.add(atlas.group);
const starfield = createStarfield();
scene.add(starfield);
const trails = new MotionTrails(solar.group);
const sense = new EarthSense(earth);

// 模拟时间
let simDays = 0;
const time = {
  paused: false, speed: 1,
  setSpeed(s) { this.speed = s; },
  setPaused(p) { this.paused = p; },
  toggle() { this.paused = !this.paused; return this.paused; },
};

// 目标清单（行星 + 太阳 + 月球 + 星系）
function targets() {
  const list = solar.getTargets().map((t) => {
    const pd = PLANETS.find((p) => p.id === t.id);
    return { ...t, detail: pd || (t.id === 'moon' ? MOON : null) };
  });
  return list.concat(atlas.getTargets().map((t) => ({
    ...t, detail: GALAXIES.find((g) => g.id === t.id) || null,
  })));
}

function flyRadiusFor(t) {
  if (t.kind === 'galaxy') return t.radius;
  if (t.id === 'sun') return SUN_R * 3.4;
  if (t.id === 'earth') return 2.8;
  if (t.id === 'moon') return 1.0;
  return Math.max(t.radius * 3.0, 1.8);
}

function goTo(id) {
  const t = targets().find((x) => x.id === id);
  if (!t) return false;
  ui.selected = t;
  rig.flyTo(() => worldPos(t.object), {
    radius: flyRadiusFor(t), follow: t.object,
    onDone: () => ui.showBodyDetail(t),
  });
  return true;
}

const ui = new UI(document.getElementById('ui'), {
  rig, solar, earth, atlas, trails, sense, starfield, time, canvas, targets, goTo,
});
ui.syncTimeAxis();

// 初始视角：地球（向阳面朝向镜头）
rig.follow = earth.group;
rig.thetaGoal = -1.35; rig.theta = -1.35;
rig.radiusGoal = 3.2; rig.radius = 60;   // 从远处拉近的开场
rig.flyTo(() => worldPos(earth.group), { radius: 3.0, duration: 3.2, follow: earth.group });

// ===== 点击拾取 =====
const ray = new THREE.Raycaster();
ray.params.Points = { threshold: 0 };
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 6) return;   // 视为拖动
  pick(e.clientX, e.clientY);
});

function pick(px, py) {
  const ndc = new THREE.Vector2((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  // 感知地球标记优先
  if (sense.group.visible) {
    const hits = ray.intersectObjects(sense.markers.filter((m) => m.visible), false);
    if (hits.length) {
      const ev = hits[0].object.userData.event;
      if (ev) { sense.onSelect(ev); return; }
    }
  }
  // 天体
  const pickables = [];
  for (const p of solar.planets) pickables.push(p.isEarth ? earth.surface : p.mesh);
  pickables.push(solar.moonMesh, solar.sun);
  const hits = ray.intersectObjects(pickables, false);
  if (hits.length) {
    const obj = hits[0].object;
    const t = targets().find((x) => x.object === obj || (x.id === 'earth' && obj === earth.surface));
    if (t) { goTo(t.id); return; }
  }
  // 星系：射线与球心距离
  if (rig.scaleTier !== 'earth' && rig.scaleTier !== 'solar') {
    for (const g of atlas.galaxies) {
      const center = worldPos(g.object);
      const d = ray.ray.distanceToPoint(center);
      if (d < g.size * 0.9) { goTo(g.id); return; }
    }
  }
}

// ===== 主循环 =====
const clock = new THREE.Clock();
let firstFrame = true;
const sunPos = new THREE.Vector3();

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (!time.paused) simDays += dt * SIM_DAYS_PER_SEC * time.speed;
  solar.update(simDays);
  solar.sun.getWorldPosition(sunPos);
  earth.update(dt, simDays, sunPos);
  atlas.update(simDays);
  sense.update(dt, clock.elapsedTime);
  rig.update(dt);
  ui.updateLabels(camera);
  renderer.render(scene, camera);
  if (firstFrame) {
    firstFrame = false;
    setTimeout(() => document.getElementById('loader').classList.add('done'), 350);
  }
}
frame();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===== 调试接口 =====
window.ORBIT = {
  destinations: () => targets().map((t) => ({ id: t.id, zh: t.zh, en: t.en, kind: t.kind })),
  goTo,
  getState: () => ({
    simDays, paused: time.paused, speed: time.speed,
    scaleTier: rig.scaleTier, senseMode: ui.senseMode,
    yearsBP: earth.yearsBP, era: earth.currentEra?.name,
  }),
  setCosmicTime: (y) => earth.setCosmicTime(y),
  _debug: { scene, starfield, atlas, solar, rig, camera },
  version: '1.0.0-workbuddy',
};
console.log('[ORBIT] WorkBuddy build ready. Try console.table(ORBIT.destinations())');
