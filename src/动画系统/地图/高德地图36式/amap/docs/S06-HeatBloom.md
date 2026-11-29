# S06 · 热力扩散

| 项目 | 内容 |
|---|---|
| **分组** | 02-点位与分布 |
| **Composition ID** | `S06-HeatBloom` |
| **时长** | 8 秒（导出常量 `S06_DURATION`，60fps） |
| **技术层级** | L2 底图 + 点（0.05 s/帧） |
| **源文件** | `src/categories/amap/shots/S06HeatBloom.tsx` |
| **数据来源** | 关键字搜索 API —— 购物中心 / 咖啡馆 / 银行 / 地铁站 四类合并 |

## 1. 画面效果

把商业与交通点位叠成一张热力图 —— 几百个柔光圆斑互相叠加，
亮的区域就是密集区；随后热力做一次呼吸，并给出密度图例。

## 2. 实现手法

只定义一个 radialGradient（默认 objectBoundingBox 单位），
所有圆各自缩放自己的包围盒来复用同一个渐变，不用为每个点建 defs；
叠色用 mix-blend-mode: screen，重叠处自然变亮，就是热力的观感。
最后用市域轮廓做 clipPath，让热力只在城市里发光，边界感明确。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `KEYS` | 本镜头叠合的点位类别 | ['购物中心', '咖啡馆', '银行', '地铁站'] |
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 74}) |

其余顶层常量：`USED`、`KM2U`、`CLIP_D`、`OUTLINE_D`、`DOTS`

## 4. 怎么改成你自己的

`KEYS` 数组决定叠哪些类别；单点半径和透明度决定「热」的程度。

## 5. 坑

不要为每个点建一套 `<radialGradient>` —— 用同一个渐变、让每个圆自己缩放包围盒来复用，几百个点才跑得动。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S05](S05-RadiusScan.md) ｜ 下一个：[S07](S07-RouteComet.md)
