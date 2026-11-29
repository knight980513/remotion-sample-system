# 高德地图镜头库（amap）

地区讲解博主的镜头库实现。36 个镜头、12 个分组，全部数据来自高德开放平台 API。

- **逐镜制作方法文档** → [`docs/README.md`](./docs/README.md)
- **镜头库设计提案（60 条镜头 / 8 组 / 四条技术路线 / 节奏模板）** → [`../../docs/region-explainer-shot-library.md`](../../docs/region-explainer-shot-library.md)

## 目录

```
amap/
├─ amap-config.ts        高德 key 与中心点
├─ theme.ts              色板 / 字号 / 时长
├─ geo.ts                投影与几何工具
├─ stage.tsx             MapStage 地图舞台
├─ ui.tsx                共用排版件
├─ basemap.ts            静态底图对齐（z10 / z12 / z13）
├─ data/                 真实数据（边界 / POI / 路线 / 天气）
├─ shots/                36 个镜头组件 S01–S36
└─ docs/                 每个镜头的制作方法（本库文档）
```

## 数据抓取

通用数据（边界 / POI / 路线 / 天气）由 `tmp/fetch-amap-data.mjs`、`tmp/fetch-districts.mjs`、`tmp/fetch-more-poi.mjs` 抓取，
再由 `tmp/gen-data-ts.mjs` 做 Douglas-Peucker 简化后生成 `data/*.ts`。

定制走廊（S31）走另一条链路：`tmp/fetch-erxianqiao.mjs`（抓路线 + 三个锚点）→ `tmp/gen-erxianqiao-ts.mjs`（下走廊底图 + 生成 `data/erxianqiao.ts`）→ `tmp/bake-dark-map.mjs`（把浅色底图烘焙成深色版）。

世界地图（S32–S36）又一条链路：`tmp/fetch-world-map.mjs`（抓 z2 四宫格 + 平移去水印 + 拼成 4096×4096 全球墨卡托正方形）→ `tmp/bake-world-dark.mjs`（**按颜色分离海陆**后烘焙深色，不是反相 —— 这张图海比陆深，反相会得到「海比陆亮」的错图）→ `tmp/gen-world-data.mjs`（从 Natural Earth 拉城市，生成 `data/world.ts`）→ `tmp/gen-world-countries.mjs`（从 ne_10m/ne_50m 拉国家边界多边形，生成 `data/worldCountries.ts`，台湾几何并入中国）。

**底图图幅公式是实测标定出来的**，改 zoom 前先用 `tmp/probe-fit.mjs` + `tmp/measure-lines.mjs` 复核一遍实测值（见 `basemap.ts` 头部注释）。
数据变了就重跑对应链路，不用改任何镜头代码。
