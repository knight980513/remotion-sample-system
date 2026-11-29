# S29 · 昼夜循环

| 项目 | 内容 |
|---|---|
| **分组** | 10-图层与时间 |
| **Composition ID** | `S29-DayNightCycle` |
| **时长** | 8 秒（导出常量 `S29_DURATION`，60fps） |
| **技术层级** | L2 底图 + 滤镜（0.05 s/帧） |
| **源文件** | `src/categories/amap/shots/S29DayNightCycle.tsx` |
| **数据来源** | 静态地图 + 天气查询 API（实况与预报） + 关键字搜索（夜灯） + 路径规划（夜间路线） |

## 1. 画面效果

同一张底图，从清晨 06:00 走到夜里 22:00。天色一路走过
靛蓝 → 晨金 → 正午 → 夕照 → 深蓝 → 夜，太阳划一道弧落到地平线下，
月亮升起，城市 POI 的灯光和通勤路线依次亮起。

## 2. 实现手法

1) 「调色」不靠调一堆散落的参数，而是把整条时间线写成 6 个关键帧，
   每帧带 (颜色, 不透明度, 饱和, 亮度, 泛黄) 五个量，中间线性插值。
   想改片子的情绪，只改这 6 行就够。
2) 上色分两步：底图先吃一层 CSS filter（去饱和 / 压暗 / 加黄），
   再叠一层 mix-blend-mode: multiply 的色片。multiply 的好处是
   白色色片等于不动、彩色色片只会「染色」不会「糊白」，
   过渡到夜景时非常自然。
3) 夜灯用两条 path：一条模糊的外发光 + 一条锐利的核心点，
   比 300 个带 filter 的 circle 便宜得多。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | CITYMAP.plane |
| `BASE` | 地图在画面里的基准边长（像素），相机缩放前的尺寸 | 1300 |
| `LIGHT_PTS` | 夜间灯光点位 | [...poiByKey('购物中心').points, ...poiByKey('地铁站').poin… |
| `GLOW_PATH` | 夜灯外发光路径 | dotPath(7 / K) |
| `CORE_PATH` | 夜灯核心点路径 | dotPath(2.2 / K) |
| `ROUTE_PATHS` | 路线路径字符串 | TRIPS.map((t) => lineToPath(pickLeg(t, 'driving').po… |
| `TODAY` | 今天的高德天气实况 | WEATHER.casts[0] |

## 4. 怎么改成你自己的

`TONES` 这 6 个关键帧就是整片情绪的总开关：颜色 / 不透明度 / 饱和 / 亮度 / 泛黄，改这 6 行胜过改 60 个参数。

## 5. 坑

色片要用 `mix-blend-mode: multiply`：白色等于不动，彩色只染色不糊白，过渡到夜景特别自然。用普通叠加（normal）会在白天阶段把画面整体提亮、发灰。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S28](S28-LayerStackSplit.md) ｜ 下一个：[S30](S30-CompareSlider.md)
