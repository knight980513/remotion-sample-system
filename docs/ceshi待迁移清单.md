# ceshi 中「体检通过但尚未迁移」的动画清单

> 生成于自动比对：D:\ceshi\src\Root.tsx（215 个 Composition） vs D:\remotion样本系统\src\Root.tsx（111 个）。
> 已排除 `废案-*`、`备用*`，以及通过内容相似度判定为已迁移/等价的文件。
> 体检项：相对 import 可解析、staticFile 素材存在、依赖包可用。

## 总览

| 组 | 数量 | 素材体积 | 备注 |
|---|---|---|---|
| 高德地图 | 37 | 67.6 MB | 36 个镜头 + 天府广场飞越，全部自包含 |
| 复刻系列 | 34 | 104.0 MB | Repl01-22 + Repl2S1-9 + S8 三个变体 |
| 手绘风 | 3 | 24.5 MB | 时间叙事 / 纸张展开 / 喝水手绘 |
| 创意动画 | 3 | 3.4 MB | 60fps，2560×1440 |
| (独立单件) | 23 | 7.1 MB | 多数单文件，少量带共享组件 |
| 杂乱的 | 1 | 0.0 MB | 骨架多动作角色 |
| 背景 | 1 | 0.0 MB | 晶体生长背景 |

## 高德地图 36 式（数据地图动画）（37）

| id | 效果 | ceshi 预览位置 | 源文件 | 时长/帧率/画布 |
|---|---|---|---|---|
| S01-BoundaryDrawOn |  | 高德地图 / 01-边界与形状 | categories/amap/shots/S01BoundaryDrawOn.tsx | S01_DURATION / 60fps / 1920×1080 |
| S02-BoundaryFillSpread |  | 高德地图 / 01-边界与形状 | categories/amap/shots/S02BoundaryFillSpread.tsx | S02_DURATION / 60fps / 1920×1080 |
| S03-DistrictMosaic |  | 高德地图 / 01-边界与形状 | categories/amap/shots/S03DistrictMosaic.tsx | S03_DURATION / 60fps / 1920×1080 |
| S04-PoiDropCounter |  | 高德地图 / 02-点位与分布 | categories/amap/shots/S04PoiDropCounter.tsx | S04_DURATION / 60fps / 1920×1080 |
| S05-RadiusScan |  | 高德地图 / 02-点位与分布 | categories/amap/shots/S05RadiusScan.tsx | S05_DURATION / 60fps / 1920×1080 |
| S06-HeatBloom |  | 高德地图 / 02-点位与分布 | categories/amap/shots/S06HeatBloom.tsx | S06_DURATION / 60fps / 1920×1080 |
| S07-RouteComet |  | 高德地图 / 03-路径与流动 | categories/amap/shots/S07RouteComet.tsx | S07_DURATION / 60fps / 1920×1080 |
| S08-CommuteRadial |  | 高德地图 / 03-路径与流动 | categories/amap/shots/S08CommuteRadial.tsx | S08_DURATION / 60fps / 1920×1080 |
| S09-IsochroneRipple |  | 高德地图 / 03-路径与流动 | categories/amap/shots/S09IsochroneRipple.tsx | S09_DURATION / 60fps / 1920×1080 |
| S10-ChoroplethGrade |  | 高德地图 / 04-数据落地 | categories/amap/shots/S10ChoroplethGrade.tsx | S10_DURATION / 60fps / 1920×1080 |
| S11-ExtrudeColumns |  | 高德地图 / 04-数据落地 | categories/amap/shots/S11ExtrudeColumns.tsx | S11_DURATION / 60fps / 1920×1080 |
| S12-DataRibbon |  | 高德地图 / 04-数据落地 | categories/amap/shots/S12DataRibbon.tsx | S12_DURATION / 60fps / 1920×1080 |
| S13-TwinCitySplit |  | 高德地图 / 05-对比与尺度 | categories/amap/shots/S13TwinCitySplit.tsx | S13_DURATION / 60fps / 1920×1080 |
| S14-ScaleOverlay |  | 高德地图 / 05-对比与尺度 | categories/amap/shots/S14ScaleOverlay.tsx | S14_DURATION / 60fps / 1920×1080 |
| S15-FactShock |  | 高德地图 / 05-对比与尺度 | categories/amap/shots/S15FactShock.tsx | S15_DURATION / 60fps / 1920×1080 |
| S16-CityNameRise |  | 高德地图 / 06-叙事与标注 | categories/amap/shots/S16CityNameRise.tsx | S16_DURATION / 60fps / 1920×1080 |
| S17-CalloutPin |  | 高德地图 / 06-叙事与标注 | categories/amap/shots/S17CalloutPin.tsx | S17_DURATION / 60fps / 1920×1080 |
| S18-GeoGridHud |  | 高德地图 / 06-叙事与标注 | categories/amap/shots/S18GeoGridHud.tsx | S18_DURATION / 60fps / 1920×1080 |
| S19-SkinBlueprint |  | 高德地图 / 07-皮肤与风格 | categories/amap/shots/S19SkinBlueprint.tsx | S19_DURATION / 60fps / 1920×1080 |
| S20-SkinRetroPaper |  | 高德地图 / 07-皮肤与风格 | categories/amap/shots/S20SkinRetroPaper.tsx | S20_DURATION / 60fps / 1920×1080 |
| S21-SkinPixelGrid |  | 高德地图 / 07-皮肤与风格 | categories/amap/shots/S21SkinPixelGrid.tsx | S21_DURATION / 60fps / 1920×1080 |
| S22-FoldFlip |  | 高德地图 / 08-转场与运镜 | categories/amap/shots/S22FoldFlip.tsx | S22_DURATION / 60fps / 1920×1080 |
| S23-CloudDescent |  | 高德地图 / 08-转场与运镜 | categories/amap/shots/S23CloudDescent.tsx | S23_DURATION / 60fps / 1920×1080 |
| S24-PaperTear |  | 高德地图 / 08-转场与运镜 | categories/amap/shots/S24PaperTear.tsx | S24_DURATION / 60fps / 1920×1080 |
| S25-BarsToMap |  | 高德地图 / 09-图表融合 | categories/amap/shots/S25BarsToMap.tsx | S25_DURATION / 60fps / 1920×1080 |
| S26-DonutShare |  | 高德地图 / 09-图表融合 | categories/amap/shots/S26DonutShare.tsx | S26_DURATION / 60fps / 1920×1080 |
| S27-CategoryCards |  | 高德地图 / 09-图表融合 | categories/amap/shots/S27CategoryCards.tsx | S27_DURATION / 60fps / 1920×1080 |
| S28-LayerStackSplit |  | 高德地图 / 10-图层与时间 | categories/amap/shots/S28LayerStackSplit.tsx | S28_DURATION / 60fps / 1920×1080 |
| S29-DayNightCycle |  | 高德地图 / 10-图层与时间 | categories/amap/shots/S29DayNightCycle.tsx | S29_DURATION / 60fps / 1920×1080 |
| S30-CompareSlider |  | 高德地图 / 10-图层与时间 | categories/amap/shots/S30CompareSlider.tsx | S30_DURATION / 60fps / 1920×1080 |
| S31-RouteGrowthFollow |  | 高德地图 / 11-定制案例 | categories/amap/shots/S31RouteGrowthFollow.tsx | S31_DURATION / 60fps / 1920×1080 |
| S32-WorldSpotlight |  | 高德地图 / 12-世界地图 | categories/amap/shots/S32WorldSpotlight.tsx | S32_DURATION / 60fps / 1920×1080 |
| S33-WorldPulse |  | 高德地图 / 12-世界地图 | categories/amap/shots/S33WorldPulse.tsx | S33_DURATION / 60fps / 1920×1080 |
| S34-WorldArcs |  | 高德地图 / 12-世界地图 | categories/amap/shots/S34WorldArcs.tsx | S34_DURATION / 60fps / 1920×1080 |
| S35-WorldScan |  | 高德地图 / 12-世界地图 | categories/amap/shots/S35WorldScan.tsx | S35_DURATION / 60fps / 1920×1080 |
| S36-CountryFocus |  | 高德地图 / 12-世界地图 | categories/amap/shots/S36CountryFocus.tsx | S36_DURATION / 60fps / 1920×1080 |
| TianfuSquareFlyover |  | 高德地图 | categories/amap/TianfuSquareFlyover.tsx | TIANFU_SQUARE_FLYOVER_DURATION / 60fps / 1920×1080 |

## 复刻系列 Repl01-22 / Repl2S1-9（34）

| id | 效果 | ceshi 预览位置 | 源文件 | 时长/帧率/画布 |
|---|---|---|---|---|
| Repl01 |  | 复刻系列 | compositions/repl/Repl01.tsx | REPL01_DURATION / 60fps / 1920×1080 |
| Repl02 |  | 复刻系列 | compositions/repl/Repl02.tsx | REPL02_DURATION / 60fps / 1920×1080 |
| Repl03 |  | 复刻系列 | compositions/repl/Repl03.tsx | REPL03_DURATION / 60fps / 1920×1080 |
| Repl04 |  | 复刻系列 | compositions/repl/Repl04.tsx | REPL04_DURATION / 60fps / 1920×1080 |
| Repl05 |  | 复刻系列 | compositions/repl/Repl05.tsx | REPL05_DURATION / 60fps / 1920×1080 |
| Repl06 |  | 复刻系列 | compositions/repl/Repl06.tsx | REPL06_DURATION / 60fps / 1920×1080 |
| Repl07 |  | 复刻系列 | compositions/repl/Repl07.tsx | REPL07_DURATION / 60fps / 1920×1080 |
| Repl08 |  | 复刻系列 | compositions/repl/Repl08.tsx | REPL08_DURATION / 60fps / 1920×1080 |
| Repl09 |  | 复刻系列 | compositions/repl/Repl09.tsx | REPL09_DURATION / 60fps / 1920×1080 |
| Repl10 |  | 复刻系列 | compositions/repl/Repl10.tsx | REPL10_DURATION / 60fps / 1920×1080 |
| Repl11 |  | 复刻系列 | compositions/repl/Repl11.tsx | REPL11_DURATION / 60fps / 1920×1080 |
| Repl12 |  | 复刻系列 | compositions/repl/Repl12.tsx | REPL12_DURATION / 60fps / 1920×1080 |
| Repl13 |  | 复刻系列 | compositions/repl/Repl13.tsx | REPL13_DURATION / 60fps / 1920×1080 |
| Repl14 |  | 复刻系列 | compositions/repl/Repl14.tsx | REPL14_DURATION / 60fps / 1920×1080 |
| Repl15 |  | 复刻系列 | compositions/repl/Repl15.tsx | REPL15_DURATION / 60fps / 1920×1080 |
| Repl16 |  | 复刻系列 | compositions/repl/Repl16.tsx | REPL16_DURATION / 60fps / 1920×1080 |
| Repl17 |  | 复刻系列 | compositions/repl/Repl17.tsx | REPL17_DURATION / 60fps / 1920×1080 |
| Repl18 |  | 复刻系列 | compositions/repl/Repl18.tsx | REPL18_DURATION / 60fps / 1920×1080 |
| Repl19 |  | 复刻系列 | compositions/repl/Repl19.tsx | REPL19_DURATION / 60fps / 1920×1080 |
| Repl20 |  | 复刻系列 | compositions/repl/Repl20.tsx | REPL20_DURATION / 60fps / 1920×1080 |
| Repl21 |  | 复刻系列 | compositions/repl/Repl21.tsx | REPL21_DURATION / 60fps / 1920×1080 |
| Repl22 |  | 复刻系列 | compositions/repl/repl22/index.tsx | REPL22_DURATION / 60fps / 1920×1080 |
| Repl2S1 |  | 复刻系列 | compositions/repl2/Repl2S1.tsx | REPL2_S1_DURATION / 60fps / 1920×1080 |
| Repl2S2 |  | 复刻系列 | compositions/repl2/Repl2S2.tsx | REPL2_S2_DURATION / 60fps / 1920×1080 |
| Repl2S3 |  | 复刻系列 | compositions/repl2/Repl2S3.tsx | REPL2_S3_DURATION / 60fps / 1920×1080 |
| Repl2S4 |  | 复刻系列 | compositions/repl2/Repl2S4.tsx | REPL2_S4_DURATION / 60fps / 1920×1080 |
| Repl2S5 |  | 复刻系列 | compositions/repl2/Repl2S5.tsx | REPL2_S5_DURATION / 60fps / 1920×1080 |
| Repl2S6 |  | 复刻系列 | compositions/repl2/Repl2S6.tsx | REPL2_S6_DURATION / 60fps / 1920×1080 |
| Repl2S7 |  | 复刻系列 | compositions/repl2/s7/index.tsx | WANXIANG_DURATION / 60fps / 1920×1080 |
| Repl2S8 |  | 复刻系列 | compositions/repl2/Repl2S8.tsx | REPL2_S8_DURATION / 60fps / 1920×1080 |
| Repl2S8MorphShow |  | 复刻系列 | compositions/repl2/s8/MorphShow.tsx | MORPH_SHOW_DURATION / 60fps / 1920×1080 |
| Repl2S8PathLab |  | 复刻系列 | compositions/repl2/s8/PathLab.tsx | PATH_LAB_DURATION / 60fps / 1920×1080 |
| Repl2S8VoxDeception |  | 复刻系列 | compositions/repl2/s8/VoxDeception.tsx | VOX_DECEPTION_DURATION / 60fps / 1920×1080 |
| Repl2S9 |  | 复刻系列 | compositions/repl2/Repl2S9.tsx | REPL2_S9_DURATION / 60fps / 1920×1080 |

## 手绘风（白板 / 手绘叙事）（3）

| id | 效果 | ceshi 预览位置 | 源文件 | 时长/帧率/画布 |
|---|---|---|---|---|
| DrinkingWater | 手绘「喝水的男人」 | 手绘风 | handdrawn/scenes/DrinkingWaterScene.tsx | TOTAL_FRAMES / 30fps / 1920×1080 |
| PaperSpread | 纸张展开 | 手绘风 | handdrawn/components/PaperSpread.tsx | 150 / 30fps / 1920×1080 |
| TimeNarrative | 手绘时间叙事：计划 vs 被打断 | 手绘风 | handdrawn/scenes/TimeNarrativeScene.tsx | 240 / 30fps / 1920×1080 |

## 创意动画（纪实 / 框架揭示）（3）

| id | 效果 | ceshi 预览位置 | 源文件 | 时长/帧率/画布 |
|---|---|---|---|---|
| FrameworkImageOverlay | 底图 + 7 图标依次飞入 + 笼子锁定 | 创意动画 | compositions/FrameworkImageOverlay.tsx | FRAMEWORK_IMAGE_OVERLAY_FRAMES / 60fps / 2560×1440 |
| FrameworkStagedReveal | 印尼经济特区双轨制度·框架分步揭示 | 创意动画 | compositions/FrameworkStagedReveal.tsx | FRAMEWORK_REVEAL_FRAMES / 60fps / 2560×1440 |
| NewsCommentaryDoc | 印尼财长喊话丰田（纪实新闻风） | 创意动画 | compositions/NewsCommentaryDoc.tsx | NEWS_DOC_DURATION / 60fps / 1920×1080 |

## 独立单件（23）

| id | 效果 | ceshi 预览位置 | 源文件 | 时长/帧率/画布 |
|---|---|---|---|---|
| ArticleHighlight | 文章段落高亮（AI 五年进展文案） | （根目录） | compositions/ArticleHighlight.tsx | 90 / 30fps / 1920×1080 |
| BallRace | 3D 双球竞速解说 | （根目录） | evolution/BallRace.tsx | 450 / 30fps / 1920×1080 |
| CollageVox |  | （根目录） | D:/ceshi/vox-slideshow/CollageVox.tsx | 240 / 30fps / 1920×1080 |
| CrtEffect | CRT 扫描线 / 辉光 / 复古显像管 | （根目录） | compositions/CrtEffect.tsx | 150 / 30fps / 1920×1080 |
| EvolutionScene | 医药数据演进（患者/药企/医保） | （根目录） | evolution/EvolutionScene.tsx | EVO_FRAMES / 30fps / 1920×1080 |
| FlagRealBg | 3D 真实旗帜背景（three） | （根目录） | FlagBackground/FlagRealBg.tsx | 270 / 30fps / 1920×1080 |
| HangingBannerBroll | 3D 悬挂横幅 B-roll（three） | （根目录） | HangingBannerBroll.tsx | 300 / 30fps / 1920×1080 |
| ImageHighlightZoom | 高亮区域放大 + 倍率标注 | （根目录） | compositions/image-highlight/ImageHighlightZoom.tsx | 90 / 30fps / 1920×1080 |
| KoreaBubbleCollage | 韩国气泡拼贴（半调角色 9 种入场） | （根目录） | compositions/KoreaBubbleCollage.tsx | KOREA_TOTAL_FRAMES / 30fps / 1920×1080 |
| LaborForceMatrix | 劳动力矩阵（经济数据） | （根目录） | compositions/economy/LaborForceMatrix.tsx | 300 / 30fps / 1920×1080 |
| LightSpectrum | 光谱 | （根目录） | compositions/LightSpectrum.tsx | 300 / 30fps / 1920×1080 |
| MagnifyingGlass | 放大镜扫读 | （根目录） | compositions/MagnifyingGlass.tsx | 90 / 30fps / 1920×1080 |
| MangaCompetition | 漫画分镜对决 | （根目录） | MangaCompetition.tsx | 300 / 30fps / 1920×1080 |
| MediaHighlight | 媒体高亮（含纸张背景） | （根目录） | MediaHighlight.tsx | 300 / 30fps / 1920×1080 |
| NodeGraph | AI 枢纽节点图，卫星节点绕行 | （根目录） | components/onda/node-graph/NodeGraph.tsx | 300 / 30fps / 1920×1080 |
| RandomGrid | 随机网格 | （根目录） | compositions/RandomGrid.tsx | 120 / 30fps / 1920×1080 |
| RuralPovertyScene | 乡村贫困数据场景（8 亿 / 6 亿） | （根目录） | compositions/RuralPovertyScene.tsx | 300 / 30fps / 1920×1080 |
| StaticVsDynamic | 静态 vs 动态对比 | （根目录） | compositions/StaticVsDynamic.tsx | 240 / 30fps / 1920×1080 |
| StickmanRunner | 火柴人跑步 | （根目录） | StickmanRunner.tsx | 90 / 30fps / 1920×1080 |
| UniversityJourney3D | 大学之旅 3D | （根目录） | UniversityJourney3D.tsx | 300 / 30fps / 1920×1080 |
| VintageCollage | 复古拼贴：撕纸遮罩 + 手绘涂鸦书写 | （根目录） | handdrawn/themed/VintageCollage.tsx | 360 / 30fps / 1920×1080 |
| WhiteboardScene | 白板场景短版（280 帧） | （根目录） | handdrawn/scenes/WhiteboardScene.tsx | 280 / 30fps / 1920×1080 |
| WhiteboardV3 | 白板脑暴画布（独立开发者 IDE 卖点） | （根目录） | handdrawn/scenes/WhiteboardV3.tsx | 330 / 30fps / 1920×1080 |

## 杂项（1）

| id | 效果 | ceshi 预览位置 | 源文件 | 时长/帧率/画布 |
|---|---|---|---|---|
| MultiActionCharacter | 骨架多动作角色（920 帧） | 杂乱的 | SkeletonRunner.tsx | 920 / 30fps / 1920×1080 |

## 背景（1）

| id | 效果 | ceshi 预览位置 | 源文件 | 时长/帧率/画布 |
|---|---|---|---|---|
| CrystalGrowthBg | 晶体生长背景 | 背景 | CrystalGrowthBackground.tsx | 150 / 30fps / 1920×1080 |

## 依赖提醒

- `@remotion/preload` 当前项目未安装，Repl22 / Repl2S5 / Repl2S9 / Repl05 / Repl03 需要先 `npm i @remotion/preload`（版本与 ceshi 一致 4.0.468）。
- `three` / `@react-three/fiber` / `@react-three/drei` 项目已有，3D 类（HangingBannerBroll、BallRace、FlagRealBg、UniversityJourney3D）可直接迁。
- `CollageVox` 源文件在 `D:\ceshi\vox-slideshow\CollageVox.tsx`（不在 src 内），迁移时需一并处理其依赖。
- `LineartSvgTest` 是 Root 内联箭头组件（依赖 `SvgPathAnimator` + `reference-lineart.svg`），不建议直接迁。
- 恋爱动画的 `ChannelFirstVideoV4/V5` 与现有 `手绘动画V4` 下的同名文件高度重复，未计入待迁移。
