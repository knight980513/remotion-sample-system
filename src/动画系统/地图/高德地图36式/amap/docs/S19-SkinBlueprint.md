# S19 · 皮肤：工程蓝图

| 项目 | 内容 |
|---|---|
| **分组** | 07-皮肤与风格 |
| **Composition ID** | `S19-SkinBlueprint` |
| **时长** | 8 秒（导出常量 `S19_DURATION`，60fps） |
| **技术层级** | L2 底图 + 矢量（0.05 s/帧） |
| **源文件** | `src/categories/amap/shots/S19SkinBlueprint.tsx` |
| **数据来源** | 行政区划查询（边界） + 路径规划（规划线路） + 关键字搜索（站点十字标） |

## 1. 画面效果

整张图变成一张「城市规划图」—— 深蓝底、细密网格、
市域用 45° 影线填充、路网用虚线画成规划线路，右下角是标准图纸标题栏。

## 2. 实现手法

影线用 <pattern patternTransform="rotate(45)">，再把市域轮廓当填充区，
一行代码就得到工程图里最常见的填充语言。
底图图片在这里刻意不用 —— 蓝图是「抽象出结构」的风格，不是「美化照片」。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | CITYMAP.plane |
| `OUTLINE` | 整体轮廓路径 | ringToPath(mainRing(CHENGDU), PLANE.project) |
| `ROUTES` | 路线路径字符串 | TRIPS.map((t) => lineToPath(pickLeg(t, 'driving').po… |
| `METRO` | 地铁站点位 | poiByKey('地铁站').points.map((p) => PLANE.project([p.l… |

其余顶层常量：`CYAN`、`AMBER`、`DISTRICTS_D`

## 4. 怎么改成你自己的

影线角度 / 密度在 `<pattern patternTransform="rotate(45)">` 与 `width/height` 里；图纸标题栏是纯排版，改文字即可。

## 5. 坑

蓝图风格**故意不用底图图片** —— 它是「抽象出结构」，贴上真实底图反而会把工程图的干净感毁掉。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S18](S18-GeoGridHud.md) ｜ 下一个：[S20](S20-SkinRetroPaper.md)
