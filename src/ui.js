// ui.js — 界面：导航、搜索、播放控制、演化时间轴、面板、屏幕模式、快捷键、标记投影
import * as THREE from 'three';
import { ERAS, TIME_MAX, HOTKEYS, SPEED_STEPS, CREDITS } from './data.js';

const $ = (sel, root = document) => root.querySelector(sel);

function fmtYears(y) {
  if (y < 1) return '现在';
  if (y < 1e4) return `${Math.round(y)} 年前`;
  if (y < 1e8) return `${(y / 1e4).toFixed(y < 1e6 ? 1 : 0)} 万年前`;
  return `${(y / 1e8).toFixed(2)} 亿年前`;
}

export class UI {
  constructor(root, ctx) {
    this.ctx = ctx;
    this.mode = null;               // null | 'roam' | 'closeup' | 'trails'
    this.senseMode = false;
    this.trailView = false;
    this.settings = this._loadSettings();
    this.selected = null;
    this.labelTargets = [];
    this._build(root);
    this._bindKeys();
    this._applySettings();
  }

  _loadSettings() {
    try { return { speed: 1, orbits: true, labels: true, starfield: true, trailsRef: 'galactic', trailsSpan: 220, ...JSON.parse(localStorage.getItem('orbit-wb-settings') || '{}') }; }
    catch { return { speed: 1, orbits: true, labels: true, starfield: true, trailsRef: 'galactic', trailsSpan: 220 }; }
  }
  _saveSettings() { try { localStorage.setItem('orbit-wb-settings', JSON.stringify(this.settings)); } catch {} }

  _build(root) {
    root.innerHTML = `
    <div id="topbar" class="glass">
      <div class="brand">ORBIT<span class="brand-sub">漫游宇宙 · 感知地球</span></div>
      <div class="nav">
        <button data-nav="earth">近地轨道</button>
        <button data-nav="solar">太阳系</button>
        <button data-nav="galaxy">银河系</button>
        <button data-nav="atlas">星系图鉴</button>
        <button data-nav="sense" id="btn-sense">感知地球</button>
      </div>
      <div class="top-actions">
        <button id="btn-help" title="操作说明 (?)">?</button>
        <button id="btn-settings" title="设置">⚙</button>
      </div>
    </div>

    <div id="labels"></div>

    <div id="detail-card" class="glass hidden">
      <button class="card-close" id="detail-close">×</button>
      <div id="detail-body"></div>
    </div>

    <div id="weather-panel" class="glass hidden">
      <div class="panel-head">
        <strong>感知地球</strong>
        <button class="card-close" id="weather-close">×</button>
      </div>
      <div class="weather-status" id="weather-status">尚未加载</div>
      <div class="weather-actions">
        <button id="weather-refresh">刷新数据</button>
        <label><input type="checkbox" id="layer-weather" checked> 天气</label>
        <label><input type="checkbox" id="layer-lightning" checked> 闪电</label>
      </div>
      <div class="weather-note">采样点数据来自 Open-Meteo 公开接口，非连续气象场；雷暴闪烁为动画示意。</div>
      <div id="weather-list"></div>
    </div>

    <div id="trail-panel" class="glass hidden">
      <div class="panel-head">
        <strong>运动轨迹</strong>
        <button class="card-close" id="trail-close">×</button>
      </div>
      <div class="field"><span>参照</span>
        <select id="trail-ref">
          <option value="galactic">银河参照</option>
          <option value="solar">太阳参照</option>
        </select>
      </div>
      <div class="field"><span>历史长度</span>
        <select id="trail-span">
          <option value="90">短（约 3 个月）</option>
          <option value="220">中（约 7 个月）</option>
          <option value="750">长（约 2 年）</option>
        </select>
      </div>
      <div class="weather-note">局部示意：时间、尺寸与比例经过视觉调整，不代表真实星历。</div>
    </div>

    <div id="settings-panel" class="glass hidden">
      <div class="panel-head"><strong>设置</strong><button class="card-close" id="settings-close">×</button></div>
      <div class="field"><span>背景星空</span><input type="checkbox" id="set-starfield" checked></div>
      <div class="field"><span>屏幕模式</span>
        <div class="mode-btns">
          <button data-mode="roam">宇宙漫游</button>
          <button data-mode="closeup">天体特写</button>
          <button data-mode="trails">轨迹屏保</button>
        </div>
      </div>
      <div class="weather-note">屏幕模式下单击恢复界面；特写模式三击切换天体；轨迹屏保三击切换参照/长度。配置自动保存在本浏览器。</div>
      <div class="credits">${CREDITS}</div>
    </div>

    <div id="help-overlay" class="hidden">
      <div class="help-card glass">
        <div class="panel-head"><strong>操作说明</strong><button class="card-close" id="help-close">×</button></div>
        <div class="help-grid">
          <div>拖动 / 单指</div><div>旋转视角</div>
          <div>滚轮 / 双指捏合</div><div>缩放</div>
          <div>点击天体 / 标记</div><div>平滑飞向并查看详情</div>
          ${HOTKEYS.map(([k, v]) => `<div class="kbd">${k}</div><div>${v}</div>`).join('')}
        </div>
      </div>
    </div>

    <div id="bottombar" class="glass">
      <div class="search-row">
        <input id="search" type="search" placeholder="搜索天体（中文 / 英文）…" autocomplete="off">
        <button id="btn-collapse" title="收起 / 展开">▾</button>
      </div>
      <div id="chips" class="chips"></div>
      <div class="control-row">
        <button id="btn-play" title="暂停 / 继续（空格）">⏸</button>
        <select id="sel-speed" title="时间流速">${SPEED_STEPS.map((s) => `<option value="${s}">${s}×</option>`).join('')}</select>
        <label class="tg"><input type="checkbox" id="tg-orbits" checked><span>轨道</span></label>
        <label class="tg"><input type="checkbox" id="tg-labels" checked><span>标记</span></label>
        <button id="btn-trails" title="运动轨迹">运动轨迹</button>
      </div>
      <div class="time-row">
        <span class="time-cap">COSMIC TIME</span>
        <input id="time-slider" type="range" min="0" max="1000" value="1000">
        <span id="time-label">现在</span>
      </div>
      <div id="era-label">现代地球 · 人类文明与万家灯火的蓝色星球</div>
    </div>

    <div id="screenmode-hint" class="hidden">双击或按 Esc / I 恢复界面</div>
    <div id="toast" class="hidden"></div>`;

    // 目标 chips
    this._rebuildChips('');
    $('#search').addEventListener('input', (e) => this._rebuildChips(e.target.value.trim().toLowerCase()));

    // 顶部导航
    root.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav) this._onNav(nav.dataset.nav);
      const mode = e.target.closest('[data-mode]');
      if (mode) this.enterScreenMode(mode.dataset.mode);
    });

    // 播放控制
    $('#btn-play').addEventListener('click', () => this.togglePause());
    $('#sel-speed').addEventListener('change', (e) => {
      this.settings.speed = parseFloat(e.target.value);
      this.ctx.time.setSpeed(this.settings.speed); this._saveSettings();
    });
    $('#tg-orbits').addEventListener('change', (e) => {
      this.settings.orbits = e.target.checked;
      this.ctx.solar.setOrbitsVisible(this.settings.orbits); this._saveSettings();
    });
    $('#tg-labels').addEventListener('change', (e) => {
      this.settings.labels = e.target.checked;
      $('#labels').style.display = this.settings.labels ? '' : 'none'; this._saveSettings();
    });
    $('#btn-trails').addEventListener('click', () => this.toggleTrailView());

    // 时间轴（对数刻度：1000 = 现在，0 = 45.4 亿年前）
    $('#time-slider').addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10) / 1000;
      const years = TIME_MAX * Math.pow(1 - v, 3.1);
      const era = this.ctx.earth.setCosmicTime(years);
      $('#time-label').textContent = fmtYears(this.ctx.earth.yearsBP);
      $('#era-label').textContent = `${era.name} · ${era.blurb}`;
    });

    // 面板开关
    $('#btn-help').addEventListener('click', () => $('#help-overlay').classList.toggle('hidden'));
    $('#help-close').addEventListener('click', () => $('#help-overlay').classList.add('hidden'));
    $('#btn-settings').addEventListener('click', () => $('#settings-panel').classList.toggle('hidden'));
    $('#settings-close').addEventListener('click', () => $('#settings-panel').classList.add('hidden'));
    $('#detail-close').addEventListener('click', () => $('#detail-card').classList.add('hidden'));
    $('#trail-close').addEventListener('click', () => this.toggleTrailView(false));
    $('#weather-close').addEventListener('click', () => this.exitSenseMode());
    $('#weather-refresh').addEventListener('click', () => this.ctx.sense.refresh());
    $('#layer-weather').addEventListener('change', (e) => this.ctx.sense.setLayer('weather', e.target.checked));
    $('#layer-lightning').addEventListener('change', (e) => this.ctx.sense.setLayer('lightning', e.target.checked));
    $('#set-starfield').addEventListener('change', (e) => {
      this.settings.starfield = e.target.checked;
      this.ctx.starfield.visible = this.settings.starfield; this._saveSettings();
    });
    $('#btn-collapse').addEventListener('click', () => {
      document.body.classList.toggle('compact-bar');
      $('#btn-collapse').textContent = document.body.classList.contains('compact-bar') ? '▴' : '▾';
    });

    // 感知地球状态回调
    this.ctx.sense.onStatusChange = (s, text) => {
      $('#weather-status').textContent = text;
      $('#weather-status').dataset.state = s;
      this._renderWeatherList();
      if (s === 'error') this.toast(text);
    };
    this.ctx.sense.onSelect = (ev) => this.showDetail(this.ctx.sense.describe(ev));

    // 轨迹面板
    $('#trail-ref').addEventListener('change', (e) => {
      this.settings.trailsRef = e.target.value;
      this.ctx.trails.setReference(e.target.value); this._saveSettings();
    });
    $('#trail-span').addEventListener('change', (e) => {
      this.settings.trailsSpan = parseInt(e.target.value, 10);
      this.ctx.trails.setSpan(this.settings.trailsSpan); this._saveSettings();
    });
  }

  _applySettings() {
    $('#sel-speed').value = String(this.settings.speed);
    this.ctx.time.setSpeed(this.settings.speed);
    $('#tg-orbits').checked = this.settings.orbits;
    this.ctx.solar.setOrbitsVisible(this.settings.orbits);
    $('#tg-labels').checked = this.settings.labels;
    $('#labels').style.display = this.settings.labels ? '' : 'none';
    $('#set-starfield').checked = this.settings.starfield;
    this.ctx.starfield.visible = this.settings.starfield;
    $('#trail-ref').value = this.settings.trailsRef;
    $('#trail-span').value = String(this.settings.trailsSpan);
    this.ctx.trails.setReference(this.settings.trailsRef);
    this.ctx.trails.setSpan(this.settings.trailsSpan);
  }

  _rebuildChips(filter) {
    const chips = $('#chips');
    const list = this.ctx.targets().filter((t) =>
      !filter || t.zh.toLowerCase().includes(filter) || t.en.toLowerCase().includes(filter) || t.id.includes(filter));
    chips.innerHTML = list.map((t) =>
      `<button class="chip kind-${t.kind}" data-id="${t.id}">${t.zh}<span class="chip-en">${t.en}</span></button>`).join('');
    chips.querySelectorAll('.chip').forEach((c) =>
      c.addEventListener('click', () => this.ctx.goTo(c.dataset.id)));
  }

  _onNav(nav) {
    if (nav === 'sense') return this.senseMode ? this.exitSenseMode() : this.enterSenseMode();
    if (this.senseMode) this.exitSenseMode();
    const map = { earth: 'earth', solar: 'sun', galaxy: 'milky-way', atlas: 'andromeda' };
    this.ctx.goTo(map[nav] || 'earth');
  }

  togglePause() {
    const p = this.ctx.time.toggle();
    $('#btn-play').textContent = p ? '▶' : '⏸';
  }

  toggleTrailView(force) {
    const on = force !== undefined ? force : !this.trailView;
    if (on && this.senseMode) this.exitSenseMode();
    this.trailView = on;
    this.ctx.trails.show(on);
    $('#trail-panel').classList.toggle('hidden', !on);
    $('#btn-trails').classList.toggle('active', on);
    if (on) this.toast('运动轨迹：可在面板中切换参照与历史长度');
  }

  enterSenseMode() {
    if (this.trailView) this.toggleTrailView(false);
    this.senseMode = true;
    $('#btn-sense').classList.add('active');
    $('#weather-panel').classList.remove('hidden');
    this._savedPause = this.ctx.time.paused;
    this.ctx.time.setPaused(true);
    this._savedCam = { radius: this.ctx.rig.radiusGoal, follow: this.ctx.rig.follow };
    this.ctx.sense.enter();
    this._renderWeatherList();
    const earth = this.ctx.targets().find((t) => t.id === 'earth');
    this.ctx.rig.flyTo(() => worldPos(earth.object), { radius: 2.6, follow: earth.object });
    this.toast('感知地球：天气数据来自 Open-Meteo，需联网');
  }

  exitSenseMode() {
    this.senseMode = false;
    $('#btn-sense').classList.remove('active');
    $('#weather-panel').classList.add('hidden');
    this.ctx.sense.exit();
    this.ctx.time.setPaused(this._savedPause || false);
  }

  _renderWeatherList() {
    const box = $('#weather-list');
    const evs = this.ctx.sense.getEvents();
    if (!evs.length) { box.innerHTML = '<div class="weather-empty">暂无数据</div>'; return; }
    const sorted = [...evs].sort((a, b) => (b.code >= 95) - (a.code >= 95) || b.precip - a.precip);
    box.innerHTML = sorted.map((ev, i) => {
      const d = this.ctx.sense.describe(ev);
      return `<div class="weather-item" data-i="${evs.indexOf(ev)}"><span>${d.title}</span><span class="wi-temp">${ev.temp ?? '—'}°</span></div>`;
    }).join('');
    box.querySelectorAll('.weather-item').forEach((el) => el.addEventListener('click', () => {
      const ev = this.ctx.sense.getEvents()[parseInt(el.dataset.i, 10)];
      this.ctx.sense.onSelect && this.ctx.sense.onSelect(ev);
      const pos = this.ctx.sense.markers.find((m) => m.userData.point === ev.point).getWorldPosition(new THREE.Vector3());
      this.ctx.rig.flyTo(() => pos, { radius: 1.35 });
    }));
  }

  showDetail({ title, lines }) {
    $('#detail-body').innerHTML = `<h3>${title}</h3>${lines.map((l) => `<p>${l}</p>`).join('')}`;
    $('#detail-card').classList.remove('hidden');
  }

  showBodyDetail(t) {
    const facts = {
      planet: ['行星', `轨道半径：${t.object ? '' : ''}${t.detail?.au ? t.detail.au + ' AU' : '—'}`, `公转周期：${t.detail?.period ? t.detail.period + ' 天' : '—'}`],
      star: ['恒星', '太阳系的中心，占太阳系总质量 99.86%'],
      moon: ['卫星', '地球唯一的天然卫星'],
      galaxy: ['星系', t.detail?.type ? `类型：${t.detail.type}` : '程序化示意模型'],
    }[t.kind] || [t.kind, ''];
    this.showDetail({ title: `${t.zh} · ${t.en}`, lines: facts.filter(Boolean) });
  }

  toast(text, ms = 2600) {
    const t = $('#toast');
    t.textContent = text; t.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }

  // 用地球当前年代同步时间轴控件（如 ?time= 深链进入时）
  syncTimeAxis() {
    const y = this.ctx.earth.yearsBP;
    const v = 1 - Math.pow(y / TIME_MAX, 1 / 3.1);
    $('#time-slider').value = String(Math.round(v * 1000));
    $('#time-label').textContent = fmtYears(y);
    const era = this.ctx.earth.currentEra;
    if (era) $('#era-label').textContent = `${era.name} · ${era.blurb}`;
  }

  // ===== 屏幕模式 =====
  enterScreenMode(mode) {
    this.exitScreenMode(true);
    this.mode = mode;
    document.body.classList.add('screenmode');
    $('#settings-panel').classList.add('hidden');
    $('#screenmode-hint').classList.remove('hidden');
    if (mode === 'trails') {
      this.ctx.trails.show(true);
      const sun = this.ctx.targets().find((t) => t.id === 'sun');
      this.ctx.rig.flyTo(() => worldPos(sun.object), { radius: 190, follow: null });
    } else if (mode === 'closeup') {
      const t = this.selected && this.selected.kind !== 'galaxy' ? this.selected : this.ctx.targets().find((x) => x.id === 'earth');
      this._closeupTarget = t;
      this.ctx.rig.flyTo(() => worldPos(t.object), { radius: Math.max(t.radius * 2.6, 1.6), follow: t.object });
    }
    this.toast({ roam: '宇宙漫游：仅隐藏界面', closeup: '天体特写：三击切换下一个', trails: '轨迹屏保：三击切换参照/长度' }[mode]);
  }

  exitScreenMode(silent = false) {
    if (!this.mode) return;
    if (this.mode === 'trails' && !this.trailView) this.ctx.trails.show(false);
    this.mode = null;
    document.body.classList.remove('screenmode');
    $('#screenmode-hint').classList.add('hidden');
    if (!silent) this.toast('已恢复界面');
  }

  cycleScreenMode() {
    if (this.mode === 'closeup') {
      const list = this.ctx.targets().filter((t) => t.kind !== 'galaxy');
      const i = list.indexOf(this._closeupTarget);
      this._closeupTarget = list[(i + 1) % list.length];
      const t = this._closeupTarget;
      this.ctx.rig.flyTo(() => worldPos(t.object), { radius: Math.max(t.radius * 2.6, 1.6), follow: t.object });
      this.toast(`${t.zh} · ${t.en}`);
    } else if (this.mode === 'trails') {
      const refs = ['galactic', 'solar'];
      const spans = [90, 220, 750];
      const ri = refs.indexOf(this.ctx.trails.reference), si = spans.indexOf(this.ctx.trails.spanDays);
      if (si < spans.length - 1) this.ctx.trails.setSpan(spans[si + 1]);
      else { this.ctx.trails.setSpan(spans[0]); this.ctx.trails.setReference(refs[(ri + 1) % refs.length]); }
      this.ctx.trails.refresh();
      this.toast(`${this.ctx.trails.reference === 'galactic' ? '银河' : '太阳'}参照 · ${this.ctx.trails.spanDays} 天`);
    }
  }

  _bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      const rig = this.ctx.rig;
      switch (e.key) {
        case '+': case '=': rig.zoomBy(0.8); break;
        case '-': case '_': rig.zoomBy(1.25); break;
        case ' ': e.preventDefault(); this.togglePause(); break;
        case 'h': case 'H': if (this.mode) this.exitScreenMode(); this.ctx.goTo('earth'); break;
        case 'f': case 'F': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); break;
        case 'i': case 'I': document.body.classList.toggle('screenmode'); break;
        case '?': $('#help-overlay').classList.toggle('hidden'); break;
        case 'Escape': this.exitScreenMode(); break;
        case 'ArrowLeft': case 'ArrowRight': if (this.mode === 'closeup') this.cycleScreenMode(); break;
      }
    });
    // 双击恢复界面 / 三击切换（屏幕模式）
    let clicks = 0, timer = null;
    this.ctx.canvas.addEventListener('pointerdown', () => {
      if (!this.mode) return;
      clicks++;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (clicks >= 3) this.cycleScreenMode();
        else if (clicks === 2) this.exitScreenMode();
        clicks = 0;
      }, 320);
    });
  }

  // ===== 标记投影（每帧）=====
  updateLabels(camera) {
    const box = $('#labels');
    if (!this.settings.labels || this.mode) { if (box.children.length) box.innerHTML = ''; return; }
    const tier = this.ctx.rig.scaleTier;
    const targets = this.ctx.targets().filter((t) => {
      if (tier === 'earth') return ['earth', 'moon', 'sun'].includes(t.id);
      if (tier === 'solar') return t.kind !== 'galaxy';
      return t.kind === 'galaxy';
    });
    const w = window.innerWidth, h = window.innerHeight;
    let html = '';
    const v = new THREE.Vector3();
    for (const t of targets) {
      t.object.getWorldPosition(v);
      const dist = v.distanceTo(camera.position);
      if (dist < t.radius * 1.2) continue;
      v.project(camera);
      if (v.z > 1 || v.x < -1 || v.x > 1 || v.y < -1 || v.y > 1) continue;
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      html += `<div class="label kind-${t.kind}" data-id="${t.id}" style="transform:translate(${x.toFixed(0)}px,${y.toFixed(0)}px)"><i></i>${t.zh}</div>`;
    }
    box.innerHTML = html;
    box.querySelectorAll('.label').forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      this.ctx.goTo(el.dataset.id);
    }));
  }
}

export function worldPos(obj) { return obj.getWorldPosition(new THREE.Vector3()); }
