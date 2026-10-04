// solar.js — 太阳、八大行星、月球、土星环、轨道线
import * as THREE from 'three';
import { TEXTURES } from './generated-assets.js';
import { PLANETS, MOON, SUN_R, AU_VISUAL } from './data.js';
import { loadTexture, makeGlowTexture } from './core.js';

export class SolarSystem {
  constructor(earth) {
    this.group = new THREE.Group();
    this.earth = earth;
    this.planets = [];

    // 太阳点光源（照亮行星标准材质与云层）
    const sunLight = new THREE.PointLight(0xfff4e0, 2.4, 0, 0);
    this.group.add(sunLight);
    this.group.add(new THREE.AmbientLight(0x334455, 0.25));
    this.sunLight = sunLight;

    // 太阳本体
    const sunTex = loadTexture(TEXTURES.sun);
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTex, color: 0xffd9a0 });
    this.sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_R, 64, 64), sunMat);
    this.sun.name = 'sun';
    this.group.add(this.sun);
    const glowTex = makeGlowTexture('rgba(255,214,140,1)', 'rgba(255,140,30,0)');
    this.sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xffc878, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.sunGlow.scale.setScalar(SUN_R * 3.4);
    this.group.add(this.sunGlow);

    // 行星
    const baseAngle = [0.3, 1.8, 0.0, 2.6, 4.2, 5.3, 1.1, 3.7];
    PLANETS.forEach((p, i) => {
      const holder = new THREE.Group();       // 轨道位置容器
      const tex = loadTexture(TEXTURES[p.tex]);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(p.r, 48, 48),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.02 }),
      );
      mesh.rotation.z = THREE.MathUtils.degToRad(p.tilt);
      mesh.name = p.id;
      holder.add(mesh);
      if (p.rings) {
        const ringTex = loadTexture(TEXTURES.saturn_rings);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(p.r * 1.25, p.r * 2.3, 96, 1),
          new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
        );
        // 环贴图是 2048x125 横条，重映射 UV 让横条沿径向铺开
        const uv = ring.geometry.attributes.uv;
        const pos = ring.geometry.attributes.position;
        for (let vi = 0; vi < uv.count; vi++) {
          const rr = (Math.hypot(pos.getX(vi), pos.getY(vi)) - p.r * 1.25) / (p.r * 1.05);
          uv.setXY(vi, rr, 0.5);
        }
        ring.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(p.tilt) * 0.4;
        ring.renderOrder = 1;
        holder.add(ring);
      }
      const orbitR = AU_VISUAL(p.au);
      // 轨道线
      const orbit = makeOrbitLine(orbitR, 0x4a5a70);
      this.group.add(orbit);
      const entry = {
        ...p, holder, mesh, orbitR, orbitLine: orbit,
        angle: baseAngle[i], isEarth: p.id === 'earth',
      };
      if (p.id === 'earth') holder.add(earth.group);
      this.group.add(holder);
      this.planets.push(entry);
    });

    // 月球（挂在地球 holder 下）
    const moonTex = loadTexture(TEXTURES[MOON.tex]);
    this.moonPivot = new THREE.Group();
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(MOON.r, 32, 32),
      new THREE.MeshStandardMaterial({ map: moonTex, roughness: 1 }),
    );
    this.moonMesh.position.x = MOON.orbit;
    this.moonMesh.name = 'moon';
    this.moonPivot.add(this.moonMesh);
    this.moonOrbit = makeOrbitLine(MOON.orbit, 0x3a4a5c);
    this.earthHolder().add(this.moonPivot, this.moonOrbit);
  }

  earthHolder() { return this.planets.find((p) => p.id === 'earth').holder; }

  setOrbitsVisible(v) {
    for (const p of this.planets) p.orbitLine.visible = v;
    this.moonOrbit.visible = v;
  }

  update(simDays) {
    for (const p of this.planets) {
      const ang = p.angle + (simDays / p.period) * Math.PI * 2;
      p.holder.position.set(Math.cos(ang) * p.orbitR, 0, Math.sin(ang) * p.orbitR);
      p.mesh.rotation.y = simDays * p.spin * Math.PI * 2;
    }
    this.moonPivot.rotation.y = (simDays / MOON.period) * Math.PI * 2;
    this.moonMesh.rotation.y = simDays * MOON.spin;
    this.sun.rotation.y = simDays * 0.004;
    const flicker = 0.48 + Math.sin(simDays * 40) * 0.02 + Math.sin(simDays * 91) * 0.015;
    this.sunGlow.material.opacity = flicker;
  }

  // 供相机/界面使用的目标清单
  getTargets() {
    const list = this.planets.map((p) => ({
      id: p.id, zh: p.zh, en: p.en, object: p.isEarth ? this.earth.group : p.mesh,
      radius: p.r, kind: 'planet',
    }));
    list.push({ id: 'sun', zh: '太阳', en: 'Sun', object: this.sun, radius: SUN_R, kind: 'star' });
    list.push({ id: 'moon', zh: MOON.zh, en: MOON.en, object: this.moonMesh, radius: MOON.r, kind: 'moon' });
    return list;
  }
}

function makeOrbitLine(r, color) {
  const pts = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 }));
  line.renderOrder = 0;
  return line;
}
