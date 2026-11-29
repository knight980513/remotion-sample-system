# S20 · 皮肤：复古纸质地图

| 项目 | 内容 |
|---|---|
| **分组** | 07-皮肤与风格 |
| **Composition ID** | `S20-SkinRetroPaper` |
| **时长** | 8 秒（导出常量 `S20_DURATION`，60fps） |
| **技术层级** | L2 底图 + 滤镜（0.05 s/帧，滤镜首次会慢） |
| **源文件** | `src/categories/amap/shots/S20SkinRetroPaper.tsx` |
| **数据来源** | 静态地图 API（底图染色） + 行政区划查询（手绘墨线边界） |

## 1. 画面效果

底图被染成旧纸的颜色，市域边界像用深褐墨水手绘上去的（线条有细微抖动），
右上角一枚罗盘，左下角一条绸带标题，右下角一枚蜡封，纸上还有咖啡渍。

## 2. 实现手法

1. 「手绘墨线」不是靠画得很随意，而是给规整的矢量线加一个
   feTurbulence + feDisplacementMap 置换滤镜 —— 线条被噪声推歪几个像素，
   立刻有了笔触感。因为这个镜头里边界不做描边生长（避免滤镜每帧重算），
   改成整组淡入，滤镜结果会被浏览器缓存，渲染开销很低。
2. 纸纹用 feTurbulence 的 fractalNoise + saturate(0) 得到灰噪点，
   再以 multiply 叠上去，比贴一张纹理图更轻。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | CITYMAP.plane |
| `OUTLINE` | 整体轮廓路径 | ringToPath(mainRing(CHENGDU), PLANE.project) |
| `ROUTES` | 路线路径字符串 | TRIPS.map((t) => lineToPath(pickLeg(t, 'driving').po… |

其余顶层常量：`INK`、`RED`

## 4. 怎么改成你自己的

`feTurbulence` 的 `baseFrequency` 控制抖动频率、`feDisplacementMap` 的 `scale` 控制抖幅；纸纹同理。

## 5. 坑

置换滤镜别用在**逐帧变化**的路径上（比如描边生长），每帧都要重算，会拖垮渲染。这个镜头里边界是整组淡入，滤镜结果被浏览器缓存，才便宜。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S19](S19-SkinBlueprint.md) ｜ 下一个：[S21](S21-SkinPixelGrid.md)
