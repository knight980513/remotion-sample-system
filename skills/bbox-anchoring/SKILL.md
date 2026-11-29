# BBox 指线锚点（全项目强制）

> 每个可指向元素必须裹一层不可见方形框，四边紧贴最远点；起终点取边中点，角度选边。

## 1. 隐藏框
- 框 = `x_min / y_min / x_max / y_max` 紧贴元素轮廓最远像素，`w = x_max - x_min`, `h = y_max - y_min`, `cx = (x_min+x_max)/2`, `cy = (y_min+y_max)/2`。
- 复合卡片（logo + SlateTag）取**外包围**：`top = logo_top`, `bottom = tag_bottom`, `w = max(logo_w, tag_w)`，保证指线对齐整体而非局部。

## 2. 选边规则（Y 向下，0°=正东）
```
deg = (atan2(dy,dx)*180/PI + 360) % 360
[-45,45)   → 右边中点 (cx+w/2, cy)
[45,135)   → 下边中点 (cx, cy+h/2)
[135,225)  → 左边中点 (cx-w/2, cy)
[225,315)  → 上边中点 (cx, cy-h/2)
```
例：VG→VF 下偏左 30°（deg≈108°）走下边；VF→Green 正东（deg≈0°）走右→左。

## 3. 代码
```ts
type BBox = {cx:number,cy:number,w:number,h:number}
const sidePoint=(b:BBox,t:{x:number,y:number})=>{
  const d=(Math.atan2(t.y-b.cy,t.x-b.cx)*180/Math.PI+360)%360
  if(d>=315||d<45) return {x:b.cx+b.w/2,y:b.cy}
  if(d>=45&&d<135) return {x:b.cx,y:b.cy+b.h/2}
  if(d>=135&&d<225) return {x:b.cx-b.w/2,y:b.cy}
  return {x:b.cx,y:b.cy-b.h/2}
}
const lineEndpoints=(from:BBox,to:BBox)=>({
  start: sidePoint(from,{x:to.cx,y:to.cy}),
  end: sidePoint(to,{x:from.cx,y:from.cy}),
})
```

## 4. 声明
在 `动画说明.md` 列框尺寸与起终边表，接受审查。卡片/文字/线互斥 12–14 帧。

## 5. 本系统终版修复（v5，问题闭环）
- **左下指向错边**：前版 `VGtag(250×46)→VFlogo(300×96)` 单取局部框，`dx=-220 dy=195 deg=138°` 误判左中而非下中。改取外包围 `boxVGouter 250×178`/`boxVFouter 300×158`，并 `vfX 740→860` 使角 108° 走下→上，指向左下 30°内。
- **底部横线非水平**：`VFtag(961) vs GreenTag(972) Y 差 11px` 且误用 `VFouter→GreenOuter` 导致斜向上。改 `VFtag 右中→GreenTag 左中`（`sidePoint` 右→左），并 `greenY 900→904` 使两 Tag `cy=961` 水平，`LineBBox from=boxVFtag to=boxGreenTag delay=236` 单根带箭头。
- **顶部竖线空指**：`topBarY 22` 贴边，改 `98`（距人物 66px）并两段横线留空人物，垂线止于 `logo 顶中 -10px`。
- **不规则目标**：`VINGROUP` 圆按直径 116 外接正方形算侧中，避免刺入。
