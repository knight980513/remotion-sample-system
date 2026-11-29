# 图像抠图与素材配置

## 1. 搜索
优先 Wikimedia Commons / Brandfetch / companieslogo.com / zonalogo.com / seeklogo  
关键词示例：`Pham Nhat Vuong portrait 2024`、`Vingroup logo SVG`、`VinFast logo PNG`、`Green SM logo`  
记录来源、分辨率、授权于 `动画说明.md` 图标溯源表。

## 2. 下载
```powershell
curl.exe -L "<url>" -o "public/素材/<系统>/<文件>"
Format-Hex -Path "public/素材/<系统>/<文件>" | Select -First 1
# PNG 89 50 4E 47 / JPG FF D8 为成功，HTML 3C 21 重试
```
禁止 `C:\Users\...` 绝对路径。

## 3. 抠图（透明底）
```powershell
py -m pip install rembg onnxruntime
py -c "from rembg import remove; open('public/素材/<系统>/xx-rmbg.png','wb').write(remove(open('public/素材/<系统>/xx.jpg','rb').read()))"
```
- 人物置于黄底前用 `objectFit: "cover"` 或 `contain` + `transform: scale(1.08)`，`filter: drop-shadow` 保边，不拉伸。
- 图像宽度与容器框等宽，`width:100% height:100%`，避免胳膊被 `overflow:hidden` 切掉。

## 4. 配置
```tsx
import { staticFile } from "remotion"
<Img src={staticFile("素材/<系统>/xx-rmbg.png")} style={{objectFit:"contain"}} onError={fallback} />
```
`LogoImg` 封装 `onError` 回退 `LogoText`；视频 `OffthreadVideo` + `world.svg` 同理。新增素材必在 `动画说明.md` 列溯源。

## 5. 本系统实例与修复
- 人物：`pham-nhat-vuong.jpg` 78KB (Wikimedia `Phamnhatvuong2024.jpg`) → `pham-nhat-vuong-rmbg.png` 285KB；前版 `width:108% height:118% contain` 致胳膊被 `borderRadius+overflow:hidden` 切掉，改 `width:100% height:100% cover scale(1.08)` 与 `boxPerson 300×220` 等宽。
- Vingroup 70KB、VinFast 59KB (companieslogo `VIC.VN_BIG`/`VFS_BIG`)、Green SM 自制 `green-sm.svg` 居中 `x=160 text-anchor:middle`（前版 `x=36` 左偏致与卡片偏左）。
- VinFast 前版 `200×72` 小、灰度低，改 `300×96` 外加 `radial-gradient` 发光 `blur 14px` + `brightness 1.15`。
- Green SM 下载 HTML 误为 PNG（`3C 21`），已删并回退 SVG 文字；`LogoImg onError` 兜底避免空框。
