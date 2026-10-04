// core.js — 渲染器、相机装置、输入与飞行
import * as THREE from 'three';

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, powerPreference: 'high-performance', stencil: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  return renderer;
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// 相机装置：围绕跟踪目标点的球坐标轨道 + 阻尼 + 飞行插值
export class CameraRig {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.target = new THREE.Vector3();      // 注视点（世界坐标）
    this.follow = null;                      // 被跟踪的 Object3D
    this.theta = 0.6; this.phi = 1.1; this.radius = 4;
    this.thetaGoal = this.theta; this.phiGoal = this.phi; this.radiusGoal = this.radius;
    this.minRadius = 0.02; this.maxRadius = 120000;
    this.flying = null;                      // {t, dur, fromTarget, toTargetGetter, fromR, toR, fromTheta, toTheta, fromPhi, toPhi, onDone}
    this.dragging = false;
    this._last = { x: 0, y: 0 };
    this._pinch = 0;
    this._bind();
  }

  _bind() {
    const d = this.dom;
    d.style.touchAction = 'none';
    d.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && e.isPrimary === false) return;
      this.dragging = true; this._last = { x: e.clientX, y: e.clientY };
      this.cancelFlight();
      d.setPointerCapture(e.pointerId);
    });
    d.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this._last.x, dy = e.clientY - this._last.y;
      this._last = { x: e.clientX, y: e.clientY };
      this.thetaGoal -= dx * 0.005;
      this.phiGoal = clamp(this.phiGoal - dy * 0.005, 0.03, Math.PI - 0.03);
    });
    const up = (e) => { this.dragging = false; try { d.releasePointerCapture(e.pointerId); } catch {} };
    d.addEventListener('pointerup', up);
    d.addEventListener('pointercancel', up);
    d.addEventListener('wheel', (e) => {
      e.preventDefault(); this.cancelFlight();
      const k = Math.exp(e.deltaY * 0.0011);
      this.radiusGoal = clamp(this.radiusGoal * k, this.minRadius, this.maxRadius);
    }, { passive: false });
    d.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        this._pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        this.cancelFlight();
      }
    }, { passive: true });
    d.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && this._pinch > 0) {
        const p = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        this.radiusGoal = clamp(this.radiusGoal * (this._pinch / p), this.minRadius, this.maxRadius);
        this._pinch = p;
      }
    }, { passive: true });
  }

  zoomBy(k) { this.cancelFlight(); this.radiusGoal = clamp(this.radiusGoal * k, this.minRadius, this.maxRadius); }

  cancelFlight() { this.flying = null; }

  // 飞向目标。toTargetGetter: () => Vector3（支持动态天体）
  flyTo(toTargetGetter, { radius = 4, duration = 2.0, onDone = null, follow = null } = {}) {
    this.flying = {
      t: 0, dur: duration,
      fromTarget: this.target.clone(), toTargetGetter,
      fromR: this.radiusGoal, toR: radius,
      fromTheta: this.thetaGoal, toTheta: this.thetaGoal,
      fromPhi: this.phiGoal, toPhi: clamp(this.phiGoal, 0.35, Math.PI - 0.35),
      onDone, follow,
    };
  }

  get scaleTier() {
    const r = this.radiusGoal;
    if (r < 40) return 'earth';
    if (r < 2600) return 'solar';
    if (r < 26000) return 'galaxy';
    return 'intergalactic';
  }

  update(dt) {
    if (this.follow) {
      const p = new THREE.Vector3();
      this.follow.getWorldPosition(p);
      this.target.lerp(p, this.flying ? 0.06 : 0.25);
    }
    if (this.flying) {
      const f = this.flying;
      f.t += dt / f.dur;
      const k = easeInOutCubic(Math.min(1, f.t));
      const dest = f.toTargetGetter();
      this.target.lerpVectors(f.fromTarget, dest, k);
      this.radiusGoal = THREE.MathUtils.lerp(f.fromR, f.toR, k);
      this.thetaGoal = THREE.MathUtils.lerp(f.fromTheta, f.toTheta, k);
      this.phiGoal = THREE.MathUtils.lerp(f.fromPhi, f.toPhi, k);
      if (f.t >= 1) { const cb = f.onDone; this.flying = null; if (f.follow) this.follow = f.follow; cb && cb(); }
    }
    const d = 1 - Math.exp(-dt * 7);
    this.theta += (this.thetaGoal - this.theta) * d;
    this.phi += (this.phiGoal - this.phi) * d;
    this.radius += (this.radiusGoal - this.radius) * d;
    const sp = Math.sin(this.phi), cp = Math.cos(this.phi);
    this.camera.position.set(
      this.target.x + this.radius * sp * Math.sin(this.theta),
      this.target.y + this.radius * cp,
      this.target.z + this.radius * sp * Math.cos(this.theta),
    );
    this.camera.lookAt(this.target);
    // 动态近远裁剪面，避免对数深度缓冲与自定义 shader 的兼容问题
    const near = Math.max(this.radius * 0.0004, 0.005);
    const far = Math.max(this.radius * 60, 240000);
    if (Math.abs(this.camera.near - near) / near > 0.05 || Math.abs(this.camera.far - far) / far > 0.05) {
      this.camera.near = near; this.camera.far = far; this.camera.updateProjectionMatrix();
    }
  }
}

// 径向渐变光晕贴图（太阳/天体辉光用）
export function makeGlowTexture(inner = 'rgba(255,220,150,1)', outer = 'rgba(255,150,40,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.55)'));
  grad.addColorStop(0.6, outer.replace(/[\d.]+\)$/, '0.12)'));
  grad.addColorStop(1, outer);
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 经纬度 → 球面坐标（半径 r 的球，three.js Y 轴为极轴）
export function latLonToVec3(lat, lon, r) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

export function loadTexture(url, { srgb = true } = {}) {
  const tex = new THREE.TextureLoader().load(url);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
