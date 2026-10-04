// weather.js — 感知地球 EarthSense：Open-Meteo 实时天气图层
import * as THREE from 'three';
import { WEATHER_POINTS, WEATHER_CODES, THUNDER_CODES } from './data.js';
import { latLonToVec3, makeGlowTexture } from './core.js';

const API = 'https://api.open-meteo.com/v1/forecast';
const CACHE_MS = 10 * 60 * 1000;

export class EarthSense {
  constructor(earth) {
    this.earth = earth;
    this.group = new THREE.Group();
    this.group.visible = false;
    earth.spinGroup.add(this.group);
    this.status = 'idle';            // idle | loading | ok | error | stale
    this.statusText = '尚未加载';
    this.events = [];
    this.lastFetch = 0;
    this.markers = [];
    this.thunderMarkers = [];
    this.layers = { weather: true, lightning: true };
    this._abort = null;
    this.onStatusChange = null;      // UI 回调
    this.onSelect = null;
    this._buildMarkers();
  }

  _buildMarkers() {
    const texWarm = makeGlowTexture('rgba(255,190,90,1)', 'rgba(255,140,40,0)');
    const texRain = makeGlowTexture('rgba(90,160,255,1)', 'rgba(40,90,220,0)');
    const texThunder = makeGlowTexture('rgba(220,140,255,1)', 'rgba(140,60,220,0)');
    const texSnow = makeGlowTexture('rgba(235,245,255,1)', 'rgba(180,210,255,0)');
    const texCloud = makeGlowTexture('rgba(255,255,255,0.9)', 'rgba(220,230,255,0)');
    this._tex = { texWarm, texRain, texThunder, texSnow, texCloud };
    for (const p of WEATHER_POINTS) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texWarm, transparent: true, depthWrite: false, opacity: 0.9,
      }));
      sprite.position.copy(latLonToVec3(p.lat, p.lon, 1.035));
      sprite.scale.setScalar(0.05);
      sprite.userData = { point: p, kind: 'weather' };
      sprite.renderOrder = 5;
      this.group.add(sprite);
      this.markers.push(sprite);
      // 云团
      const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texCloud, transparent: true, depthWrite: false, opacity: 0,
      }));
      cloud.position.copy(latLonToVec3(p.lat, p.lon, 1.06));
      cloud.scale.set(0.16, 0.10, 1);
      cloud.renderOrder = 4;
      this.group.add(cloud);
      sprite.userData.cloud = cloud;
      if (THUNDER_CODES.has(-1)) {} // noop，保持结构
    }
  }

  setLayer(name, visible) {
    this.layers[name] = visible;
    this._applyLayers();
  }

  _applyLayers() {
    for (const m of this.markers) {
      const isThunder = m.userData.event && THUNDER_CODES.has(m.userData.event.code);
      m.visible = this.group.visible && (isThunder ? (this.layers.lightning || this.layers.weather) : this.layers.weather);
      if (m.userData.cloud) m.userData.cloud.visible = this.layers.weather;
    }
  }

  enter() {
    this.group.visible = true;
    if (Date.now() - this.lastFetch > CACHE_MS || !this.events.length) this.refresh();
    this._applyLayers();
  }

  exit() {
    this.group.visible = false;
    if (this._abort) { this._abort.abort(); this._abort = null; }
    if (this.status === 'loading') this._setStatus('stale', '已取消加载');
  }

  _setStatus(s, text) {
    this.status = s; this.statusText = text;
    this.onStatusChange && this.onStatusChange(s, text);
  }

  async refresh() {
    if (this._abort) this._abort.abort();
    const ac = new AbortController();
    this._abort = ac;
    this._setStatus('loading', '正在连接 Open-Meteo…');
    const lats = WEATHER_POINTS.map((p) => p.lat).join(',');
    const lons = WEATHER_POINTS.map((p) => p.lon).join(',');
    const url = `${API}?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m&timezone=auto`;
    try {
      const res = await fetch(url, { signal: ac.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const arr = Array.isArray(data) ? data : [data];
      this.events = arr.map((d, i) => ({
        point: WEATHER_POINTS[i],
        temp: d.current?.temperature_2m,
        code: d.current?.weather_code ?? 0,
        cloud: d.current?.cloud_cover ?? 0,
        precip: d.current?.precipitation ?? 0,
        wind: d.current?.wind_speed_10m,
        windDir: d.current?.wind_direction_10m,
        time: d.current?.time || '',
      }));
      this.lastFetch = Date.now();
      this._abort = null;
      this._applyEvents();
      this._setStatus('ok', `已更新 ${this.events.length} 个采样点 · ${new Date().toLocaleTimeString('zh-CN')}`);
    } catch (err) {
      if (err.name === 'AbortError') return;
      this._abort = null;
      if (this.events.length) this._setStatus('stale', `刷新失败，保留上次数据（${new Date(this.lastFetch).toLocaleTimeString('zh-CN')}）`);
      else this._setStatus('error', `加载失败：${err.message}（感知地球需要联网）`);
    }
  }

  _applyEvents() {
    for (const m of this.markers) {
      const ev = this.events.find((e) => e.point === m.userData.point);
      if (!ev) { m.visible = false; if (m.userData.cloud) m.userData.cloud.visible = false; continue; }
      m.userData.event = ev;
      const thunder = THUNDER_CODES.has(ev.code);
      const rainy = ev.precip > 0 || (ev.code >= 51 && ev.code <= 67) || (ev.code >= 80 && ev.code <= 82);
      const snowy = (ev.code >= 71 && ev.code <= 77) || ev.code === 85 || ev.code === 86;
      const mat = m.material;
      mat.map = thunder ? this._tex.texThunder : snowy ? this._tex.texSnow : rainy ? this._tex.texRain : this._tex.texWarm;
      mat.needsUpdate = true;
      m.scale.setScalar(thunder ? 0.085 : rainy || snowy ? 0.07 : 0.05);
      if (m.userData.cloud) {
        m.userData.cloud.material.opacity = Math.min(0.85, ev.cloud / 100) * 0.75;
        const s = 0.1 + (ev.cloud / 100) * 0.14;
        m.userData.cloud.scale.set(s * 1.6, s, 1);
      }
    }
    this.thunderMarkers = this.markers.filter((m) => m.userData.event && THUNDER_CODES.has(m.userData.event.code));
    this._applyLayers();
  }

  getEvents() { return this.events; }

  describe(ev) {
    const [text, icon] = WEATHER_CODES[ev.code] || [`代码 ${ev.code}`, '❓'];
    return {
      title: `${icon} ${ev.point.name}`,
      lines: [
        `天气：${text}（代码 ${ev.code}）`,
        `气温：${ev.temp ?? '—'} °C`,
        `风速：${ev.wind ?? '—'} km/h · 风向 ${ev.windDir ?? '—'}°`,
        `降水：${ev.precip ?? 0} mm · 云量 ${ev.cloud ?? 0}%`,
        `坐标：${ev.point.lat.toFixed(1)}°, ${ev.point.lon.toFixed(1)}°`,
        `来源时间：${ev.time || '—'}（Open-Meteo）`,
      ],
    };
  }

  update(dt, elapsed) {
    if (!this.group.visible) return;
    // 雷暴闪烁：稀疏的短促高亮
    for (const m of this.thunderMarkers) {
      const phase = (m.userData.point.lat * 7 + m.userData.point.lon * 13) % 6.28;
      const pulse = Math.pow(Math.max(0, Math.sin(elapsed * 1.6 + phase)), 18);
      m.material.opacity = 0.55 + pulse * 0.45;
      m.scale.setScalar(0.085 + pulse * 0.05);
    }
  }
}
