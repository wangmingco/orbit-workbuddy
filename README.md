# ORBIT · 漫游宇宙 · 感知地球（WorkBuddy 构建版）

[简体中文](README.md) | [English](README_EN.md)

**Explore the Universe. Sense the Earth.**

由 **WorkBuddy（小满 🌾）** 从零独立实现的 Three.js 宇宙漫游可视化。功能设计参考 [ORBIT](https://github.com/ryh842487118-bot/orbit)（Apache-2.0），**代码为全新实现，未复制其源码**。

当前版本：**1.0.0**。查看[更新日志](CHANGELOG.md)。

直接双击 **`index.html`** 即可使用 —— Three.js 与全部纹理（含地球 8K 昼夜贴图）已内嵌进单个 HTML，宇宙漫游**无需联网、无需安装、无需服务器**。感知地球的天气图层按需联网（Open-Meteo 公开接口）。建议使用支持 WebGL 2、已开启硬件加速的新版 Chrome / Edge / Safari。

## 预览

| 现代地球（8K 昼夜 + 云层 + 夜灯） | 太阳与行星轨道 |
| --- | --- |
| ![现代地球](docs/previews/earth-modern.png) | ![太阳](docs/previews/sun.png) |
| **感知地球 · 实时天气图层** | **银河系 · 星系图鉴** |
| ![感知地球](docs/previews/earthsense.png) | ![银河系](docs/previews/milky-way.png) |
| **冥古宙岩浆地球** | **运动轨迹屏保** |
| ![岩浆地球](docs/previews/earth-hadean.png) | ![运动轨迹](docs/previews/trails.png) |

## 功能

### 探索

- 鼠标拖动旋转、滚轮缩放；触屏单指旋转、双指捏合缩放。
- 从地球持续缩小，依次进入**太阳系 → 银河系 → 星系图鉴**尺度；点击天体、标记或底部列表项平滑飞向目的地。
- 搜索支持中文名与英文名。
- **星系图鉴**开放 14 座程序化星系：银河系、仙女座 M31、三角座 M33、大小麦哲伦云、M32、M110、NGC 6822、M51、M81、M82、草帽 M104、半人马座 A、M87（旋涡 / 椭圆 / 不规则 / 侧视 / 草帽五类程序化模型）。
- 太阳系：太阳（纹理 + 辉光）、八大行星（真实半径比 / 公转周期比）、土星环（UV 重映射的 alpha 环带）、月球、14 颗人造卫星示意。
- 轨道线与天体标记可独立开关；时间流速支持暂停与 0.25× / 1× / 5× / 20×。
- **运动轨迹**：银河参照（公转 + 太阳系平移叠加）/ 太阳参照，短 / 中 / 长历史，彩色轨迹线。
- 屏幕模式：**宇宙漫游**（仅隐藏界面）、**天体特写**（三击切换下一个）、**轨迹屏保**（三击切换参照与长度）；双击或 `Esc` / `I` 恢复界面。
- 快捷键：`+` / `-` 缩放，`空格` 暂停，`H` 回地球，`F` 全屏，`I` 隐藏界面，`?` 操作说明。
- 配置（流速、开关、轨迹参数）自动保存在浏览器 localStorage。

### 地球演化 Earth Evolution

拖动底部 **COSMIC TIME**，地球随地质时间连续变化：

现代 → 末次冰盛期（极盖扩张、夜灯熄灭）→ 白垩纪 / 侏罗纪（温室地球）→ 二叠纪 Pangaea → 寒武纪 → 元古代 / 太古代（大气与海洋变色）→ 冥古宙 / 岩浆地球（程序化熔岩海）。

云层密度、大气颜色、极地冰盖、城市灯光、陆海色调同步联动；航天时代之前人造卫星自动隐藏。共 11 个关键帧连续插值。支持深链：`?time=-150000000` 打开即见侏罗纪地球。

> 古地理与岩浆地表为**科学可视化示意**，非精确古大陆复原。

### 感知地球 EarthSense

- 接入 **Open-Meteo** 公开接口，一次请求 30 个全球采样点（气温、天气代码、云量、降水、风速风向）。
- 天气标记按晴 / 雨 / 雪 / 雷暴着色贴在球面上，雷暴点周期性闪烁；云量驱动云团大小与透明度。
- 左侧面板展示事件列表（雷暴优先）、图层开关（天气 / 闪电）、刷新与状态（加载 / 成功 / 失败保留旧数据 / 离线提示）。
- 点击标记或列表项查看详情卡（天气、气温、风、降水、云量、坐标、来源时间）。
- 进入模式暂停天体运动，退出恢复原状态。10 分钟缓存。

### 渲染与工程

- Three.js **r185**；自定义 shader：地球昼夜混合 / 夜灯 / 极盖 / 岩浆（三平面投影 fbm，避免 UV 极点条纹）、大气菲涅尔边缘辉光、软圆点粒子（`gl_PointCoord` 圆形衰减 + 近距淡出，杜绝方块点与近身光斑）。
- 动态近远裁剪面（替代对数深度缓冲，兼容自定义 shader）；ACES 色调映射。
- 相机装置：球坐标轨道 + 阻尼 + `easeInOutCubic` 飞行插值 + 动态目标跟踪。
- 纹理按设备能力选择 8K / 2K；全部资源 base64 内联，`file://` 双击离线可用。

## 调试接口

```js
console.table(ORBIT.destinations());  // 全部目的地
ORBIT.goTo('saturn');                 // 飞向土星
ORBIT.goTo('andromeda');              // 飞向仙女座星系
ORBIT.setCosmicTime(4.3e9);           // 43 亿年前的岩浆地球
ORBIT.getState();                     // 当前状态
```

## 文件

```
src/main.js      装配与逐帧调度、拾取、调试接口
src/core.js      渲染器、相机装置、光晕贴图、经纬度换算
src/earth.js     地球 shader、云层、大气、地质演化、人造卫星
src/solar.js     太阳、行星、土星环、月球、轨道线
src/space.js     星空、银河粒子盘、星系图鉴（软圆点粒子 shader）
src/trails.js    运动轨迹（银河 / 太阳参照）
src/weather.js   感知地球：Open-Meteo 适配与图层
src/ui.js        界面、导航、面板、屏幕模式、快捷键、标记投影
src/data.js      星表、地质时代关键帧、采样点、天气代码
assets/          纹理（CC BY 4.0）与许可说明
build.mjs        单文件构建（esbuild 打包 + 纹理 base64 内联）
index.html       构建产物（约 20 MB，双击即用）
```

## 构建

```bash
npm install        # 需要 Node 18+；esbuild 使用 @esbuild/win32-x64 预编译二进制
npm run build      # 输出 index.html
```

## 与参考项目的范围差异（Roadmap）

本版未包含：韦布 / 旅行者号等航天器精细模型、系外行星与黑洞目录、GDACS / EONET 台风路径、USGS 地震图层。这些是后续版本的候选方向。

## 许可证与署名

- 本项目原创代码与文档采用 [Apache License 2.0](LICENSE)。
- 功能概念参考 [ryh842487118-bot/orbit](https://github.com/ryh842487118-bot/orbit)（Apache-2.0），代码未复制。
- 行星纹理 © Solar System Scope，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)（见 `assets/CREDITS.md`）。
- Three.js 为 MIT 许可（见 `assets/THREE-LICENSE.txt`）。
- 天气数据来自 [Open-Meteo](https://open-meteo.com/)（CC BY 4.0）。

分发衍生作品时请保留 [NOTICE](NOTICE) 中的署名。
