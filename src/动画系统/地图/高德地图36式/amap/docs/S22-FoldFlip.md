# S22 · 对折翻转

| 项目 | 内容 |
|---|---|
| **分组** | 08-转场与运镜 |
| **Composition ID** | `S22-FoldFlip` |
| **时长** | 8 秒（导出常量 `S22_DURATION`，60fps） |
| **技术层级** | L3 矢量（0.02 s/帧） |
| **源文件** | `src/categories/amap/shots/S22FoldFlip.tsx` |
| **数据来源** | 行政区划查询 API —— 整体轮廓 / 20 个区县两套画法 |

## 1. 画面效果

整幅地图沿中轴「对折」成一条竖线（左右两半同时向中缝压扁），
在压到最扁的一瞬间换面，再展开 —— 正面是「成都市域整体轮廓」，
背面是「20 个区县分色拼图」。同一个形状，两种读法。

## 2. 实现手法

1) 左右两半各自被一个固定不动的 clipPath 裁住，折的动作只作用在里面的
   <g transform> 上 —— 所以「纸」在折，但裁切边始终钉死在中缝，
   观感才像一张真的纸被压扁，而不是整块画面在缩放。
2) 折的数学就是绕中轴做 scaleX：translate(轴) → scale(sx,1) → translate(-轴)。
   sx 归零时所有点都落到轴线上，天然得到「一条线」。
3) 在 sx 最小的几帧叠一层暗色渐变当「纸侧面的厚度」，再把页面轻微压扁
   （scaleY 0.94），视觉上就完成了一次翻面。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PAGE` | 纸框位置与尺寸 | {x: 300, y: 214, w: 1320, h: 664} |
| `SPINE` | 折页中轴 x | PAGE.x + PAGE.w / 2 |
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 70}) |
| `BASE` | 地图在画面里的基准边长（像素），相机缩放前的尺寸 | 620 |
| `OUTLINE` | 整体轮廓路径 | ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE… |

## 4. 怎么改成你自己的

折叠时间窗（56–132 / 164–236 帧）、`squash` 的压扁量、侧厚度渐变宽度都可调。

## 5. 坑

折的动作只能作用在 clipPath **里面**的 `<g transform>` 上。把 transform 写在被 clip 的外层，裁切边会跟着一起动，看起来就变成整块画面在缩放。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S21](S21-SkinPixelGrid.md) ｜ 下一个：[S23](S23-CloudDescent.md)
