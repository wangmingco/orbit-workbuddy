// trails.js — 太阳系运动轨迹（银河参照 / 太阳参照，示意模型）
import * as THREE from 'three';
import { PLANETS, AU_VISUAL } from './data.js';

// 银河参照下太阳的示意平移（单位/模拟日）
const DRIFT_DIR = new THREE.Vector3(0.88, 0.10, -0.46).normalize();
const DRIFT_SPEED = 0.55;

export class MotionTrails {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.reference = 'galactic';   // 'galactic' | 'solar'
    this.spanDays = 220;           // 轨迹历史长度
    this.lines = [];
    this._built = false;
  }

  setReference(ref) { if (this.reference !== ref) { this.reference = ref; this._built = false; this.refresh(); } }
  setSpan(days) { if (this.spanDays !== days) { this.spanDays = days; this._built = false; this.refresh(); } }

  show(v) {
    this.group.visible = v;
    if (v && !this._built) this.refresh();
  }

  refresh() {
    if (!this.group.visible) return;
    for (const l of this.lines) { this.group.remove(l); l.geometry.dispose(); l.material.dispose(); }
    this.lines = [];
    const N = 420;
    for (const p of PLANETS) {
      const orbitR = AU_VISUAL(p.au);
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const t = -this.spanDays + (i / N) * this.spanDays;  // 相对当前的天数（过去 → 现在）
        const ang = (t / p.period) * Math.PI * 2;
        const v = new THREE.Vector3(Math.cos(ang) * orbitR, 0, Math.sin(ang) * orbitR);
        if (this.reference === 'galactic') {
          // 太阳（整个太阳系）沿银河方向平移，行星轨迹 = 公转 + 平移叠加
          v.addScaledVector(DRIFT_DIR, t * DRIFT_SPEED * 3.2);
        }
        pts.push(v);
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
        color: p.color, transparent: true, opacity: 0.85,
      }));
      this.group.add(line);
      this.lines.push(line);
    }
    this._built = true;
  }
}
