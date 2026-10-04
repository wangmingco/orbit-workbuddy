// data.js — 星表、地质时代、天气采样点等静态数据
// 所有尺寸/距离为视觉单位（地球半径 = 1），经过压缩调整，非真实星历。

export const EARTH_R = 1;
export const SUN_R = 16;
export const AU_VISUAL = (au) => 34 * Math.pow(au, 0.55) + 18;

// 模拟时间：1x 流速 = 4 个模拟日 / 真实秒
export const SIM_DAYS_PER_SEC = 4;
export const SPEED_STEPS = [0.25, 1, 5, 20];

export const PLANETS = [
  { id: 'mercury', zh: '水星', en: 'Mercury', au: 0.387, r: 0.383, period: 88,    spin: 0.02,  tex: 'mercury', color: 0x9c8e82, tilt: 0.03 },
  { id: 'venus',   zh: '金星', en: 'Venus',   au: 0.723, r: 0.949, period: 225,   spin: -0.008, tex: 'venus_atmosphere', color: 0xd9b380, tilt: 177.4 },
  { id: 'earth',   zh: '地球', en: 'Earth',   au: 1.0,   r: 1.0,   period: 365.25, spin: 0.35,  tex: 'earth_day', color: 0x4d8fd1, tilt: 23.4 },
  { id: 'mars',    zh: '火星', en: 'Mars',    au: 1.524, r: 0.532, period: 687,   spin: 0.34,  tex: 'mars', color: 0xc96b43, tilt: 25.2 },
  { id: 'jupiter', zh: '木星', en: 'Jupiter', au: 5.203, r: 10.97, period: 4333,  spin: 0.9,   tex: 'jupiter', color: 0xc9a97e, tilt: 3.1 },
  { id: 'saturn',  zh: '土星', en: 'Saturn',  au: 9.537, r: 9.14,  period: 10759, spin: 0.85,  tex: 'saturn', color: 0xd8c49a, tilt: 26.7, rings: true },
  { id: 'uranus',  zh: '天王星', en: 'Uranus', au: 19.19, r: 3.98,  period: 30687, spin: -0.6,  tex: 'uranus', color: 0x9fd4d8, tilt: 97.8 },
  { id: 'neptune', zh: '海王星', en: 'Neptune', au: 30.07, r: 3.86,  period: 60190, spin: 0.55,  tex: 'neptune', color: 0x4b6fd4, tilt: 28.3 },
];

export const MOON = { id: 'moon', zh: '月球', en: 'Moon', r: 0.272, orbit: 2.2, period: 27.3, spin: 0.1, tex: 'moon', color: 0xbfbfbf };

// 星系图鉴（程序化模型，位置为示意）
export const GALAXIES = [
  { id: 'milky-way',  zh: '银河系',     en: 'Milky Way',        type: 'spiral',     home: true },
  { id: 'andromeda',  zh: '仙女座星系', en: 'Andromeda M31',    type: 'spiral',     dir: [0.8, 0.35, 0.5],  dist: 52000, size: 9000, hue: 0.62 },
  { id: 'triangulum', zh: '三角座星系', en: 'Triangulum M33',   type: 'spiral',     dir: [0.95, 0.1, 0.3],  dist: 64000, size: 4200, hue: 0.58 },
  { id: 'lmc',        zh: '大麦哲伦云', en: 'Large Magellanic Cloud', type: 'irregular', dir: [0.3, -0.5, 0.8], dist: 34000, size: 3200, hue: 0.55 },
  { id: 'smc',        zh: '小麦哲伦云', en: 'Small Magellanic Cloud', type: 'irregular', dir: [0.1, -0.7, 0.7], dist: 38000, size: 1800, hue: 0.52 },
  { id: 'm32',        zh: 'M32',       en: 'M32',               type: 'elliptical', dir: [0.85, 0.3, 0.45], dist: 55000, size: 1500, hue: 0.11 },
  { id: 'm110',       zh: 'M110',      en: 'M110',              type: 'elliptical', dir: [0.75, 0.4, 0.55], dist: 56000, size: 1900, hue: 0.12 },
  { id: 'ngc6822',    zh: 'NGC 6822',  en: 'NGC 6822 (巴纳德星系)', type: 'irregular', dir: [0.5, -0.2, -0.85], dist: 44000, size: 2200, hue: 0.5 },
  { id: 'm51',        zh: '旋涡星系 M51', en: 'Whirlpool M51',  type: 'spiral',     dir: [-0.5, 0.75, -0.4], dist: 78000, size: 5200, hue: 0.6 },
  { id: 'm81',        zh: '波德星系 M81', en: 'Bode\'s M81',    type: 'spiral',     dir: [-0.3, 0.6, 0.75],  dist: 70000, size: 6000, hue: 0.13 },
  { id: 'm82',        zh: '雪茄星系 M82', en: 'Cigar M82',      type: 'edgeon',     dir: [-0.35, 0.65, 0.7], dist: 72000, size: 3600, hue: 0.05 },
  { id: 'm104',       zh: '草帽星系 M104', en: 'Sombrero M104', type: 'sombrero',   dir: [-0.8, -0.2, 0.55], dist: 82000, size: 5600, hue: 0.1 },
  { id: 'centaurus-a', zh: '半人马座 A', en: 'Centaurus A',     type: 'elliptical', dir: [-0.55, -0.45, 0.7], dist: 60000, size: 4800, hue: 0.09 },
  { id: 'm87',        zh: 'M87',       en: 'M87 (室女座A)',     type: 'elliptical', dir: [-0.75, 0.3, -0.6], dist: 94000, size: 8000, hue: 0.12 },
];

// 地球演化关键帧（yearsBP = 距今多少年）
// ice: 极盖强度 0-1; lava: 岩浆程度 0-1; sat: 饱和度; tint: 色调; clouds: 云密度; night: 夜灯; atmo: 大气色
export const ERAS = [
  { t: 0,        name: '现代地球',   en: 'Modern',      ice: 0.10, lava: 0, sat: 1.00, tint: [1.00, 1.00, 1.00], clouds: 1.00, night: 1.0, atmo: [0.35, 0.60, 1.00], blurb: '人类文明与万家灯火的蓝色星球' },
  { t: 20000,    name: '末次冰盛期', en: 'Last Glacial Maximum', ice: 0.60, lava: 0, sat: 0.88, tint: [0.95, 0.98, 1.05], clouds: 1.15, night: 0, atmo: [0.45, 0.62, 0.95], blurb: '北半球冰盖覆盖北美与北欧，海平面低 120 米' },
  { t: 6.6e7,    name: '白垩纪末',   en: 'Late Cretaceous', ice: 0.0, lava: 0, sat: 0.92, tint: [1.06, 1.00, 0.82], clouds: 1.10, night: 0, atmo: [0.42, 0.62, 0.88], blurb: '恐龙时代的温室地球，无极地冰盖' },
  { t: 1.5e8,    name: '侏罗纪',     en: 'Jurassic',    ice: 0.0, lava: 0, sat: 0.90, tint: [1.02, 0.96, 0.78], clouds: 1.20, night: 0, atmo: [0.45, 0.60, 0.85], blurb: 'Pangaea 开始裂解，大陆向现代格局漂移' },
  { t: 2.5e8,    name: '二叠纪',     en: 'Permian',     ice: 0.05, lava: 0, sat: 0.85, tint: [1.12, 0.88, 0.66], clouds: 0.85, night: 0, atmo: [0.50, 0.55, 0.80], blurb: '超大陆 Pangaea，内陆广袤干旱' },
  { t: 4.5e8,    name: '奥陶纪',     en: 'Ordovician',  ice: 0.15, lava: 0, sat: 0.78, tint: [0.92, 0.92, 0.80], clouds: 1.05, night: 0, atmo: [0.50, 0.58, 0.85], blurb: '冈瓦纳大陆聚集南极，海洋生命繁盛' },
  { t: 5.4e8,    name: '寒武纪',     en: 'Cambrian',    ice: 0.05, lava: 0, sat: 0.72, tint: [0.88, 0.88, 0.78], clouds: 1.10, night: 0, atmo: [0.52, 0.56, 0.82], blurb: '寒武纪生命大爆发，陆地仍是荒漠' },
  { t: 1.5e9,    name: '元古代',     en: 'Proterozoic', ice: 0.10, lava: 0, sat: 0.55, tint: [0.75, 0.80, 0.85], clouds: 1.30, night: 0, atmo: [0.50, 0.44, 0.62], blurb: '大氧化事件进行中，大气与海洋缓缓变色' },
  { t: 3.0e9,    name: '太古代',     en: 'Archean',     ice: 0.0, lava: 0.05, sat: 0.50, tint: [0.70, 0.74, 0.78], clouds: 1.25, night: 0, atmo: [0.55, 0.40, 0.35], blurb: '原始陆核浮现，海洋覆盖大部分地表' },
  { t: 4.2e9,    name: '冥古宙',     en: 'Hadean',      ice: 0.0, lava: 0.85, sat: 0.6, tint: [0.9, 0.6, 0.4], clouds: 0.40, night: 0, atmo: [0.90, 0.32, 0.12], blurb: '岩浆海逐渐凝固，原始地壳形成' },
  { t: 4.54e9,   name: '岩浆地球',   en: 'Magma Ocean', ice: 0.0, lava: 1.0, sat: 0.5, tint: [1.0, 0.5, 0.3], clouds: 0.15, night: 0, atmo: [1.00, 0.36, 0.08], blurb: '45.4 亿年前，地球是一颗熔融的岩浆星球' },
];
export const TIME_MAX = 4.54e9;

// 感知地球天气采样点（规则网格 + 主要城市）
export const WEATHER_POINTS = [
  { name: '北京', lat: 39.9, lon: 116.4 }, { name: '上海', lat: 31.2, lon: 121.5 },
  { name: '广州', lat: 23.1, lon: 113.3 }, { name: '拉萨', lat: 29.7, lon: 91.1 },
  { name: '乌鲁木齐', lat: 43.8, lon: 87.6 }, { name: '哈尔滨', lat: 45.8, lon: 126.5 },
  { name: '东京', lat: 35.7, lon: 139.7 }, { name: '新加坡', lat: 1.35, lon: 103.8 },
  { name: '悉尼', lat: -33.9, lon: 151.2 }, { name: '开普敦', lat: -33.9, lon: 18.4 },
  { name: '开罗', lat: 30.0, lon: 31.2 }, { name: '莫斯科', lat: 55.8, lon: 37.6 },
  { name: '伦敦', lat: 51.5, lon: -0.13 }, { name: '巴黎', lat: 48.9, lon: 2.35 },
  { name: '雷克雅未克', lat: 64.1, lon: -21.9 }, { name: '纽约', lat: 40.7, lon: -74.0 },
  { name: '洛杉矶', lat: 34.1, lon: -118.2 }, { name: '墨西哥城', lat: 19.4, lon: -99.1 },
  { name: '圣保罗', lat: -23.6, lon: -46.6 }, { name: '布宜诺斯艾利斯', lat: -34.6, lon: -58.4 },
  { name: '檀香山', lat: 21.3, lon: -157.8 }, { name: '孟买', lat: 19.1, lon: 72.9 },
  { name: '内罗毕', lat: -1.29, lon: 36.8 }, { name: '雅加达', lat: -6.2, lon: 106.8 },
  { name: '南极洲麦克默多', lat: -77.8, lon: 166.7 }, { name: '格陵兰康克鲁斯瓦格', lat: 67.0, lon: -50.7 },
  { name: '太平洋中部', lat: 5.0, lon: -160.0 }, { name: '大西洋中部', lat: 15.0, lon: -45.0 },
  { name: '印度洋中部', lat: -15.0, lon: 75.0 }, { name: '阿拉伯半岛', lat: 23.0, lon: 50.0 },
];

export const WEATHER_CODES = {
  0: ['晴', '☀️'], 1: ['大致晴朗', '🌤️'], 2: ['局部多云', '⛅'], 3: ['阴', '☁️'],
  45: ['雾', '🌫️'], 48: ['冻雾', '🌫️'], 51: ['毛毛雨', '🌦️'], 53: ['毛毛雨', '🌦️'], 55: ['毛毛雨', '🌧️'],
  56: ['冻毛毛雨', '🌧️'], 57: ['冻毛毛雨', '🌧️'], 61: ['小雨', '🌦️'], 63: ['中雨', '🌧️'], 65: ['大雨', '🌧️'],
  66: ['冻雨', '🌧️'], 67: ['冻雨', '🌧️'], 71: ['小雪', '🌨️'], 73: ['中雪', '🌨️'], 75: ['大雪', '❄️'],
  77: ['雪粒', '❄️'], 80: ['阵雨', '🌦️'], 81: ['阵雨', '🌧️'], 82: ['强阵雨', '⛈️'],
  85: ['阵雪', '🌨️'], 86: ['强阵雪', '❄️'], 95: ['雷暴', '⛈️'], 96: ['雷暴伴冰雹', '⛈️'], 99: ['强雷暴伴冰雹', '⛈️'],
};
export const THUNDER_CODES = new Set([95, 96, 99]);

// 快捷键说明
export const HOTKEYS = [
  ['+ / -', '缩放视角'], ['空格', '暂停 / 继续'], ['H', '回到地球'],
  ['F', '全屏'], ['I', '隐藏 / 显示界面'], ['Esc', '退出屏幕模式'], ['?', '操作说明'],
];

export const CREDITS = '纹理: Solar System Scope (CC BY 4.0) · Three.js (MIT)';
