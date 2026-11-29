import { Composition, Folder } from "remotion";

// 少量组件带必填 props（缺省值由 defaultProps 提供），这里统一放宽为 Composition 可接受的组件类型
const asComp = (c: unknown) => c as React.ComponentType<Record<string, unknown>>;

import { AnimatedBarChart as animated_bar_chart_Comp } from "./samples_offline/animated-bar-chart/index";
import { AnimatedLineChart as animated_line_chart_Comp } from "./samples_offline/animated-line-chart/index";
import { Backdrop as backdrop_Comp } from "./samples_offline/backdrop/index";
import { ChatToPreviewLayout as chat_to_preview_layout_Comp } from "./samples_offline/chat-to-preview-layout/index";
import { ChromaticWave as chromatic_wave_Comp } from "./samples_offline/chromatic-wave/index";
import { Confetti as confetti_Comp } from "./samples_offline/confetti/index";
import { EcosystemConstellation as ecosystem_constellation_Comp } from "./samples_offline/ecosystem-constellation/index";
import { ExtrudePop as extrude_pop_Comp } from "./samples_offline/extrude-pop/index";
import { GlassCodeBlock as glass_code_block_Comp } from "./samples_offline/glass-code-block/index";
import { GooeyMorph as gooey_morph_Comp } from "./samples_offline/gooey-morph/index";
import { InfiniteBentoPan as infinite_bento_pan_Comp } from "./samples_offline/infinite-bento-pan/index";
import { InfiniteMarquee as infinite_marquee_Comp } from "./samples_offline/infinite-marquee/index";
import { KineticWarp as kinetic_warp_Comp } from "./samples_offline/kinetic-warp/index";
import { LiveCodeCompilation as live_code_compilation_Comp } from "./samples_offline/live-code-compilation/index";
import { LogoEnter as logo_enter_Comp } from "./samples_offline/logo-enter/index";
import { MarkerHighlight as marker_highlight_Comp } from "./samples_offline/marker-highlight/index";
import { PerspectiveMarquee as perspective_marquee_Comp } from "./samples_offline/perspective-marquee/index";
import { PerspectiveSqueeze as perspective_squeeze_Comp } from "./samples_offline/perspective-squeeze/index";
import { ShaderCaustics as shader_caustics_Comp } from "./samples_offline/shader-caustics/index";
import { ShaderStrata as shader_strata_Comp } from "./samples_offline/shader-strata/index";
import { ShaderWeave as shader_weave_Comp } from "./samples_offline/shader-weave/index";
import { SimulatedCursor as simulated_cursor_Comp } from "./samples_offline/simulated-cursor/index";
import { SlotMachineRoll as slot_machine_roll_Comp } from "./samples_offline/slot-machine-roll/index";
import { StrikethroughReplace as strikethrough_replace_Comp } from "./samples_offline/strikethrough-replace/index";
import { TerminalSimulator as terminal_simulator_Comp } from "./samples_offline/terminal-simulator/index";
import { VolumetricRays as volumetric_rays_Comp } from "./samples_offline/volumetric-rays/index";



import 上下滑动巡航, { 视频配置 as 上下滑动配置 } from "./动画系统/上下滑动巡航/上下滑动巡航";
import 上下滑动扩展, { 视频配置 as 扩展配置 } from "./动画系统/上下滑动巡航/上下滑动巡航-扩展";
import 瀑布, { 视频配置 as 瀑布配置 } from "./动画系统/瀑布系统/瀑布";
import Vox解释视频, { 视频配置 as Vox配置 } from "./动画系统/vox系统/Vox解释视频";
import 手绘故事, { 视频配置 as 手绘配置 } from "./动画系统/手绘系统/手绘故事";
import 手绘字体对比, { 视频配置 as 手绘字体对比配置 } from "./动画系统/手绘系统/手绘字体对比";
import 手绘一笔路, { 视频配置 as 手绘一笔路配置 } from "./动画系统/手绘系统/手绘一笔路";
import 线稿手绘, { 视频配置 as 线稿手绘配置 } from "./动画系统/手绘系统/线稿/线稿手绘";
import 手绘滑动, { 视频配置 as 手绘滑动配置 } from "./动画系统/手绘滑动系统/手绘滑动";
import ChannelFirstVideoV3, { 视频配置 as 手绘滑动V3配置, channelFirstVideoV3Schema } from "./动画系统/手绘滑动系统/ChannelFirstVideoV3";
import 手绘漫画, { 视频配置 as 手绘漫画配置, channelFirstVideoV5Schema } from "./动画系统/手绘漫画系统/手绘漫画";
import 通用演示, { 视频配置 as 通用配置 } from "./动画系统/通用动画/通用演示";
import Bloomberg卡片, { 视频配置 as Bloomberg配置 } from "./动画系统/通用动画/Bloomberg卡片";
import 图文分层飞入, { 视频配置 as 图文分层配置 } from "./动画系统/图文分层飞入/图文分层飞入";
import { KoreaBubbleVox, KOREA_VOX_TOTAL_FRAMES } from "./动画系统/vox系统/KoreaBubbleVox";

import { FrameworkImageOverlay, FRAMEWORK_IMAGE_OVERLAY_FRAMES } from "./动画系统/创意动画/FrameworkImageOverlay";
import { NewsCommentaryDoc, NEWS_DOC_DURATION } from "./动画系统/创意动画/NewsCommentaryDoc";
import { Repl01, REPL01_DURATION } from "./动画系统/复刻系列/repl/Repl01";
import { Repl04, REPL04_DURATION } from "./动画系统/复刻系列/repl/Repl04";
import { Repl05, REPL05_DURATION } from "./动画系统/复刻系列/repl/Repl05";
import { Repl06, REPL06_DURATION } from "./动画系统/复刻系列/repl/Repl06";
import { Repl07, REPL07_DURATION } from "./动画系统/复刻系列/repl/Repl07";
import { Repl09, REPL09_DURATION } from "./动画系统/复刻系列/repl/Repl09";
import { Repl10, REPL10_DURATION } from "./动画系统/复刻系列/repl/Repl10";
import { Repl11, REPL11_DURATION } from "./动画系统/复刻系列/repl/Repl11";
import { Repl21, REPL21_DURATION } from "./动画系统/复刻系列/repl/Repl21";
import { Repl22, REPL22_DURATION } from "./动画系统/复刻系列/repl/repl22";
import { Repl2S1, REPL2_S1_DURATION } from "./动画系统/复刻系列/repl2/Repl2S1";
import { Repl2S2, REPL2_S2_DURATION } from "./动画系统/复刻系列/repl2/Repl2S2";
import { Repl2S3, REPL2_S3_DURATION } from "./动画系统/复刻系列/repl2/Repl2S3";
import { Repl2S4, REPL2_S4_DURATION } from "./动画系统/复刻系列/repl2/Repl2S4";
import { Repl2S5, REPL2_S5_DURATION } from "./动画系统/复刻系列/repl2/Repl2S5";
import { Repl2S6, REPL2_S6_DURATION } from "./动画系统/复刻系列/repl2/Repl2S6";
import { Repl2S8, REPL2_S8_DURATION } from "./动画系统/复刻系列/repl2/Repl2S8";
import { Repl2S9, REPL2_S9_DURATION } from "./动画系统/复刻系列/repl2/Repl2S9";
import { S01BoundaryDrawOn, S01_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S01BoundaryDrawOn";
import { S02BoundaryFillSpread, S02_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S02BoundaryFillSpread";
import { S03DistrictMosaic, S03_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S03DistrictMosaic";
import { S04PoiDropCounter, S04_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S04PoiDropCounter";
import { S05RadiusScan, S05_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S05RadiusScan";
import { S06HeatBloom, S06_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S06HeatBloom";
import { S07RouteComet, S07_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S07RouteComet";
import { S08CommuteRadial, S08_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S08CommuteRadial";
import { S09IsochroneRipple, S09_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S09IsochroneRipple";
import { S10ChoroplethGrade, S10_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S10ChoroplethGrade";
import { S11ExtrudeColumns, S11_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S11ExtrudeColumns";
import { S12DataRibbon, S12_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S12DataRibbon";
import { S13TwinCitySplit, S13_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S13TwinCitySplit";
import { S14ScaleOverlay, S14_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S14ScaleOverlay";
import { S15FactShock, S15_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S15FactShock";
import { S16CityNameRise, S16_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S16CityNameRise";
import { S17CalloutPin, S17_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S17CalloutPin";
import { S18GeoGridHud, S18_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S18GeoGridHud";
import { S19SkinBlueprint, S19_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S19SkinBlueprint";
import { S20SkinRetroPaper, S20_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S20SkinRetroPaper";
import { S21SkinPixelGrid, S21_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S21SkinPixelGrid";
import { S22FoldFlip, S22_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S22FoldFlip";
import { S23CloudDescent, S23_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S23CloudDescent";
import { S24PaperTear, S24_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S24PaperTear";
import { S25BarsToMap, S25_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S25BarsToMap";
import { S26DonutShare, S26_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S26DonutShare";
import { S27CategoryCards, S27_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S27CategoryCards";
import { S28LayerStackSplit, S28_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S28LayerStackSplit";
import { S29DayNightCycle, S29_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S29DayNightCycle";
import { S30CompareSlider, S30_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S30CompareSlider";
import { S31RouteGrowthFollow, S31_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S31RouteGrowthFollow";
import { S32WorldSpotlight, S32_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S32WorldSpotlight";
import { S33WorldPulse, S33_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S33WorldPulse";
import { S34WorldArcs, S34_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S34WorldArcs";
import { S35WorldScan, S35_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S35WorldScan";
import { S36CountryFocus, S36_DURATION } from "./动画系统/地图/高德地图36式/amap/shots/S36CountryFocus";
import { ChatFrame } from "./动画系统/通用动画/3D聊天气泡/ChatFrame";
import { InvestigationScene } from "./动画系统/通用动画/调查场景/InvestigationScene";
import { CycleFlowchart } from "./动画系统/数据图表/循环流程图/CycleFlowchart";
import { HoloDashboard } from "./动画系统/卡片陈列/全息桌面/HoloDashboard";
import { Macintosh } from "./动画系统/通用动画/复古麦金塔/Macintosh";
import { KineticTypoScene } from "./动画系统/文字动效/动态排版/KineticTypoScene";
import { HighlightTextAnim } from "./动画系统/文字动效/文本高亮/HighlightTextAnim";
import { ThreeDLineChart } from "./动画系统/数据图表/3D折线图/ThreeDLineChart";
import { LineGrowthInSpace } from "./动画系统/数据图表/线条生长空间/LineGrowthInSpace";
import { StockRibbonSpace } from "./动画系统/数据图表/霓虹折线/StockRibbonSpace";
import { FourCornerHighlight } from "./动画系统/文字动效/四角高亮/FourCornerHighlight";
import { IntroMontageEmotional } from "./动画系统/通用动画/情绪蒙太奇/IntroMontageEmotional";
import { IntroMontageKnowledge } from "./动画系统/通用动画/知识蒙太奇/IntroMontageKnowledge";

import { SearchScene } from "./动画系统/通用动画/搜索场景/SearchScene";
import { AppleToEarth } from "./动画系统/通用动画/苹果变地球/AppleToEarth";
import { StickmanAnimation } from "./动画系统/通用动画/火柴人跑步/StickmanAnimation";
import { LiquidGlassStudio } from "./动画系统/通用动画/液态玻璃/LiquidGlassScene";
import { KnowledgeMembrane } from "./动画系统/通用动画/知识薄膜/KnowledgeMembrane";
import { FloatingFilmScene } from "./动画系统/背景转场/浮动胶片/FloatingFilm";
import { AdvancedUniversityGallery } from "./动画系统/通用动画/高级大学画廊/AdvancedUniversityGallery";
import { IncomeSlantedScene } from "./动画系统/文字动效/收入斜切入场/IncomeSlantedScene";
import { ModernSlantedEntry } from "./动画系统/文字动效/现代斜切入场/ModernSlantedEntry";
import { SlantedEntry } from "./动画系统/文字动效/斜切入场/SlantedEntry";
import { FlyingQuotesScene } from "./动画系统/文字动效/弹簧飞入引语/FlyingQuotesScene";
import { FlyingSentences } from "./动画系统/文字动效/弹簧飞入句子/FlyingSentences";
import { VerticalSliceRemotion } from "./动画系统/背景转场/垂直切片/VerticalSlice";
import { StackedTitle3D } from "./动画系统/文字动效/3D堆叠标题/StackedTitle3D";
import { FilmStripTransition } from "./动画系统/背景转场/FilmStripTransition/FilmStripTransition";
import { VideoScribeScene } from "./动画系统/通用动画/手绘视频场景/VideoScribeScene";
import { NeonGridBackground } from "./动画系统/背景转场/霓虹网格背景/NeonGridBackground";
import { ParticleNetworkBackground } from "./动画系统/背景转场/粒子网络背景/ParticleNetworkBackground";
import { ArchiveDustBackground } from "./动画系统/背景转场/档案灰尘背景/ArchiveDustBackground";
import { PerspectiveGrid } from "./动画系统/背景转场/透视网格/PerspectiveGrid";
import { GridDemo } from "./动画系统/文字动效/网格演示/GridDemo";
import { MapHighlightScene } from "./动画系统/地图/地图高亮场景/MapHighlightScene";
import { MapHighlightCity } from "./动画系统/地图/地图城市高亮/MapHighlightCity";
import { WorldMapHighlightCity } from "./动画系统/地图/世界地图城市高亮/WorldMapHighlightCity";
import { MapChartAnimation } from "./动画系统/地图/地图图表动画/地图图表动画";
import 层级图谱, { 视频配置 as 层级图谱配置 } from "./动画系统/层级图谱/层级图谱";
import 堆叠展示, { 视频配置 as 堆叠展示配置 } from "./动画系统/堆叠式信息展示/堆叠式信息展示";
import 信息流解说, { 视频配置 as 信息流解说配置 } from "./动画系统/信息流解说/信息流解说";
import AI剪辑解构, { 视频配置 as AI剪辑解构配置 } from "./动画系统/AI剪辑解构/AI剪辑解构";
import 文字展现库, { 视频配置 as 文字展现库配置 } from "./动画系统/文字展现库/文字展现库";
import 高级动效总览, { 视频配置 as 高级动效总览配置 } from "./动画系统/高级动效总览/高级动效总览";

import { MorandiGrid } from "./动画系统/卡片陈列/莫兰迪网格/莫兰迪网格";
import { MorandiGridPro } from "./动画系统/卡片陈列/莫兰迪网格Pro/莫兰迪网格Pro";
import { CinematicCard } from "./动画系统/卡片陈列/电影卡片/电影卡片";
import { CinematicScene } from "./动画系统/卡片陈列/电影场景/电影场景";
import { CinematicScenePro } from "./动画系统/卡片陈列/电影场景Pro/电影场景Pro";
import { CommentCarousel } from "./动画系统/卡片陈列/评论轮播/评论轮播";
import { IbuprofenCompare } from "./动画系统/卡片陈列/布洛芬对比/布洛芬对比";
import { CornerToCornerTransition } from "./动画系统/背景转场/角对角转场/角对角转场";
import { DocumentaryDualScene } from "./动画系统/卡片陈列/纪录片双屏/纪录片双屏场景";
import { DocumentaryOverlay } from "./动画系统/卡片陈列/纪录片叠加/纪录片叠加";
import { GlassmorphismGallery } from "./动画系统/卡片陈列/毛玻璃画廊/毛玻璃画廊";
import { MainScene as JapanMainScene } from "./动画系统/卡片陈列/日本半导体/主场景";
import { GlassProcess } from "./动画系统/卡片陈列/玻璃工艺/玻璃工艺";
import { FilmStripTransition as NeumorphismGallery } from "./动画系统/背景转场/FilmStripTransition/FilmStripTransition";
import { UIStyleHub } from "./动画系统/卡片陈列/UI风格库/UI风格库";
import { PremiumGlassStudio } from "./动画系统/卡片陈列/高级玻璃工作室/高级玻璃工作室";
import { TechCard } from "./动画系统/卡片陈列/科技卡片/科技卡片";
import 水球卡片, { 视频配置 as 水球卡片配置 } from "./动画系统/卡片陈列/水球卡片/水球卡片";
import { ThreeDrivers as GdpKnowledge } from "./动画系统/数据图表/GDP知识/三大驱动";
import { RequirementJourney } from "./动画系统/通用动画/需求旅程/需求旅程";
import { EntrepreneurJourneyScene, TOTAL_FRAMES as 创业旅程总帧数 } from "./动画系统/通用动画/创业旅程/创业旅程场景";
import { 无限平面场景, TOTAL_FRAMES as 无限平面总帧数 } from "./动画系统/手绘漫画系统/无限平面手绘/无限平面场景";
import { 路线镜头场景, TOTAL_FRAMES as 路线镜头总帧数, COMP_FPS as 路线镜头FPS } from "./动画系统/手绘漫画系统/路线镜头/路线场景";
import 自我介绍, { 视频配置 as 自我介绍配置 } from "./动画系统/通用动画/自我介绍/自我介绍";
import { PaintingScene } from "./动画系统/通用动画/绘画场景/绘画场景";
import { BuildingCollapseScene } from "./动画系统/通用动画/建筑倒塌/建筑倒塌场景";
import { FeatherWindScene } from "./动画系统/通用动画/羽毛飘风/羽毛飘风场景";
import { WhiteboardV4 } from "./动画系统/通用动画/白板V4/白板V4";
import { ApiExplainerScene } from "./动画系统/通用动画/接口讲解/接口讲解场景";
import { SupplyChainDemo } from "./动画系统/通用动画/供应链演示/供应链演示";
import { SupplyChainWhiteboard } from "./动画系统/通用动画/供应链白板/供应链白板";

export const RemotionRoot = () => {
  return (
    <>
      <Folder name="上下滑动巡航">
        <Composition id={上下滑动配置.id} component={上下滑动巡航} durationInFrames={上下滑动配置.durationInFrames} fps={上下滑动配置.fps} width={上下滑动配置.width} height={上下滑动配置.height} />
        <Composition id={扩展配置.id} component={上下滑动扩展} durationInFrames={扩展配置.durationInFrames} fps={扩展配置.fps} width={扩展配置.width} height={扩展配置.height} />
      </Folder>
      <Folder name="瀑布系统">
        <Composition id={瀑布配置.id} component={瀑布} durationInFrames={瀑布配置.durationInFrames} fps={瀑布配置.fps} width={瀑布配置.width} height={瀑布配置.height} />
      </Folder>
      <Folder name="Vox系统">
        <Composition id={Vox配置.id} component={Vox解释视频} durationInFrames={Vox配置.durationInFrames} fps={Vox配置.fps} width={Vox配置.width} height={Vox配置.height} />
        <Composition id="KoreaBubbleVox" component={KoreaBubbleVox} durationInFrames={KOREA_VOX_TOTAL_FRAMES} fps={30} width={1920} height={1080} />
      </Folder>
      <Folder name="手绘系统">
        <Composition id={手绘配置.id} component={手绘故事} durationInFrames={手绘配置.durationInFrames} fps={手绘配置.fps} width={手绘配置.width} height={手绘配置.height} />
        <Composition id={手绘字体对比配置.id} component={手绘字体对比} durationInFrames={手绘字体对比配置.durationInFrames} fps={手绘字体对比配置.fps} width={手绘字体对比配置.width} height={手绘字体对比配置.height} />
        <Composition id={手绘一笔路配置.id} component={手绘一笔路} durationInFrames={手绘一笔路配置.durationInFrames} fps={手绘一笔路配置.fps} width={手绘一笔路配置.width} height={手绘一笔路配置.height} />
        <Composition id={线稿手绘配置.id} component={线稿手绘} durationInFrames={线稿手绘配置.durationInFrames} fps={线稿手绘配置.fps} width={线稿手绘配置.width} height={线稿手绘配置.height} />
      
        <Composition id="创业旅程-动画系统-通用动画" component={EntrepreneurJourneyScene} durationInFrames={创业旅程总帧数} fps={30} width={1920} height={1080} />
        <Composition id="无限平面手绘-动画系统-通用动画" component={无限平面场景} durationInFrames={无限平面总帧数} fps={30} width={1920} height={1080} />
        <Composition id="路线镜头手绘-动画系统-手绘漫画系统" component={路线镜头场景} durationInFrames={路线镜头总帧数} fps={路线镜头FPS} width={1920} height={1080} />
        <Composition id="绘画场景-动画系统-通用动画" component={PaintingScene} durationInFrames={91} fps={30} width={1920} height={1080} />
        <Composition id="建筑倒塌-动画系统-通用动画" component={BuildingCollapseScene} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="羽毛飘风-动画系统-通用动画" component={FeatherWindScene} durationInFrames={1020} fps={30} width={1920} height={1080} />
        <Composition id="白板V4-动画系统-通用动画" component={WhiteboardV4} durationInFrames={1900} fps={30} width={1920} height={1080} />
        <Composition id="API讲解-动画系统-通用动画" component={ApiExplainerScene} durationInFrames={215} fps={30} width={1920} height={1080} />
        <Composition id="供应链演示-动画系统-通用动画" component={SupplyChainDemo} durationInFrames={3064} fps={30} width={1920} height={1080} />
        <Composition id="供应链白板-动画系统-通用动画" component={SupplyChainWhiteboard} durationInFrames={824} fps={30} width={1920} height={1080} />
      </Folder>
      <Folder name="手绘滑动">
        <Composition id={手绘滑动配置.id} component={手绘滑动} durationInFrames={手绘滑动配置.durationInFrames} fps={手绘滑动配置.fps} width={手绘滑动配置.width} height={手绘滑动配置.height} />
        <Composition id={手绘滑动V3配置.id} component={ChannelFirstVideoV3} durationInFrames={手绘滑动V3配置.durationInFrames} fps={手绘滑动V3配置.fps} width={手绘滑动V3配置.width} height={手绘滑动V3配置.height} schema={channelFirstVideoV3Schema} defaultProps={{ 滑动过渡帧数: 10, 初始延迟帧数: 20, 描边粗细: 4, 显示笔手: true }} />
      </Folder>
      <Folder name="手绘漫画">
        <Composition id={手绘漫画配置.id} component={手绘漫画} durationInFrames={手绘漫画配置.durationInFrames} fps={手绘漫画配置.fps} width={手绘漫画配置.width} height={手绘漫画配置.height} schema={channelFirstVideoV5Schema} defaultProps={{ 描边粗细: 4, 显示笔手: true, 视频起始帧: 252, 视频渐显帧数: 8, 视频持续帧数: 390, 视频播放速度: 1, 视频裁剪开始: 0, 视频裁剪结束: 0, bubble1: { 对话文字: "镜头感真不错", 画面X: 784, 画面Y: 114, 起始帧: 300, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "left" as const, 连接样式: "尖角" as const, 字号: 26, 形状: "round" as const, 宽度: 420, 高度: 0 }, bubble2: { 对话文字: "线条很顺滑", 画面X: 301, 画面Y: 107, 起始帧: 340, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "right" as const, 连接样式: "圆圈" as const, 字号: 26, 形状: "cloud" as const, 宽度: 420, 高度: 0 }, bubble3: { 对话文字: "这一步很妙", 画面X: 826, 画面Y: 122, 起始帧: 1010, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "left" as const, 连接样式: "尖角" as const, 字号: 26, 形状: "round" as const, 宽度: 420, 高度: 0 }, bubble4: { 对话文字: "颜色真好看", 画面X: 330, 画面Y: 72, 起始帧: 1050, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "right" as const, 连接样式: "圆圈" as const, 字号: 26, 形状: "cloud" as const, 宽度: 420, 高度: 0 }, bubble5: { 对话文字: "太阳在微笑", 画面X: 990, 画面Y: 422, 起始帧: 1530, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "left" as const, 连接样式: "尖角" as const, 字号: 26, 形状: "oval" as const, 宽度: 420, 高度: 0 }, bubble6: { 对话文字: "心情也放晴", 画面X: 238, 画面Y: 204, 起始帧: 1570, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "right" as const, 连接样式: "圆圈" as const, 字号: 26, 形状: "cloud" as const, 宽度: 420, 高度: 0 }, bubble7: { 对话文字: "细节好多啊", 画面X: 871, 画面Y: 342, 起始帧: 2170, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "left" as const, 连接样式: "尖角" as const, 字号: 26, 形状: "square" as const, 宽度: 420, 高度: 0 }, bubble8: { 对话文字: "画得真\n传神", 画面X: 196, 画面Y: 95, 起始帧: 2210, 停留帧数: 300, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "right" as const, 连接样式: "圆圈" as const, 字号: 26, 形状: "double" as const, 宽度: 420, 高度: 0 }, bubble9: { 对话文字: "花朵在绽放", 画面X: 823, 画面Y: 58, 起始帧: 2690, 停留帧数: 290, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "left" as const, 连接样式: "尖角" as const, 字号: 26, 形状: "capsule" as const, 宽度: 420, 高度: 0 }, bubble10: { 对话文字: "好治愈啊", 画面X: 250, 画面Y: 180, 起始帧: 2730, 停留帧数: 280, 缩放: 1, 尾巴方向: "bottom" as const, 指向: "right" as const, 连接样式: "圆圈" as const, 字号: 26, 形状: "cloud" as const, 宽度: 420, 高度: 0 } }} />
      </Folder>
      <Folder name="图文分层飞入">
        <Composition id={图文分层配置.id} component={图文分层飞入} durationInFrames={图文分层配置.durationInFrames} fps={图文分层配置.fps} width={图文分层配置.width} height={图文分层配置.height} />
      </Folder>

      <Folder name="通用动画">
        <Composition id={通用配置.id} component={通用演示} durationInFrames={通用配置.durationInFrames} fps={通用配置.fps} width={通用配置.width} height={通用配置.height} />
        <Composition id={Bloomberg配置.id} component={Bloomberg卡片} durationInFrames={Bloomberg配置.durationInFrames} fps={Bloomberg配置.fps} width={Bloomberg配置.width} height={Bloomberg配置.height} />
        <Composition id="3D聊天气泡-动画系统-通用动画" component={ChatFrame} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="调查场景-动画系统-通用动画" component={InvestigationScene} durationInFrames={600} fps={60} width={1920} height={1080} />
        <Composition id="复古麦金塔-动画系统-通用动画" component={Macintosh} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="情绪蒙太奇-动画系统-通用动画" component={IntroMontageEmotional} durationInFrames={900} fps={60} width={1920} height={1080} />
        <Composition id="知识蒙太奇-动画系统-通用动画" component={IntroMontageKnowledge} durationInFrames={900} fps={60} width={1920} height={1080} />
        <Composition id="搜索场景-动画系统-通用动画" component={SearchScene} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="苹果变地球-动画系统-通用动画" component={AppleToEarth} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="火柴人跑步-动画系统-通用动画" component={StickmanAnimation} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="液态玻璃-动画系统-通用动画" component={LiquidGlassStudio} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="知识薄膜-动画系统-通用动画" component={KnowledgeMembrane} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="高级大学画廊-动画系统-通用动画" component={AdvancedUniversityGallery} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="手绘视频场景-动画系统-通用动画" component={VideoScribeScene} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="需求旅程-动画系统-通用动画" component={RequirementJourney} durationInFrames={240} fps={30} width={1920} height={1080} />
        <Composition id={自我介绍配置.id} component={自我介绍} durationInFrames={自我介绍配置.durationInFrames} fps={自我介绍配置.fps} width={自我介绍配置.width} height={自我介绍配置.height} />
      </Folder>
      <Folder name="数据图表">
        <Composition id="循环流程图-动画系统-数据图表" component={CycleFlowchart} durationInFrames={240} fps={60} width={1920} height={1080} />
        <Composition id="3D折线图-动画系统-数据图表" component={ThreeDLineChart} durationInFrames={840} fps={60} width={1920} height={1080} />
        <Composition id="线条生长空间-动画系统-数据图表" component={LineGrowthInSpace} durationInFrames={840} fps={60} width={1920} height={1080} />
        <Composition id="霓虹折线-动画系统-数据图表" component={StockRibbonSpace} durationInFrames={840} fps={60} width={1920} height={1080} />
        <Composition id="GDP知识-动画系统-数据图表" component={GdpKnowledge} durationInFrames={400} fps={30} width={1920} height={1080} />
      </Folder>
      <Folder name="卡片陈列">
        <Composition id="全息桌面-动画系统-卡片陈列" component={HoloDashboard} durationInFrames={500} fps={60} width={1920} height={1080} />
        <Composition id="莫兰迪网格-动画系统-卡片陈列" component={MorandiGrid} durationInFrames={210} fps={30} width={800} height={600} />
        <Composition id="莫兰迪网格Pro-动画系统-卡片陈列" component={MorandiGridPro} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="电影感卡片-动画系统-卡片陈列" component={CinematicCard} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="电影感场景-动画系统-卡片陈列" component={CinematicScene} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="电影感场景Pro-动画系统-卡片陈列" component={CinematicScenePro} durationInFrames={240} fps={30} width={1920} height={1080} />
        <Composition id="评论轮播-动画系统-卡片陈列" component={CommentCarousel} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="布洛芬对比-动画系统-卡片陈列" component={IbuprofenCompare} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="纪录片双场景-动画系统-卡片陈列" component={DocumentaryDualScene} durationInFrames={210} fps={30} width={1920} height={1080} />
        <Composition id="纪录片叠加-动画系统-卡片陈列" component={DocumentaryOverlay} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="毛玻璃画廊-动画系统-卡片陈列" component={GlassmorphismGallery} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="日本半导体-动画系统-卡片陈列" component={JapanMainScene} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="玻璃工艺-动画系统-卡片陈列" component={GlassProcess} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="UI风格库-动画系统-卡片陈列" component={UIStyleHub} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="高级玻璃工作室-动画系统-卡片陈列" component={PremiumGlassStudio} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="科技卡片-动画系统-卡片陈列" component={TechCard} durationInFrames={300} fps={30} width={800} height={600} />
        <Composition id={水球卡片配置.id} component={水球卡片} durationInFrames={水球卡片配置.durationInFrames} fps={水球卡片配置.fps} width={水球卡片配置.width} height={水球卡片配置.height} />
      </Folder>
      <Folder name="文字动效">
        <Composition id="动态排版-动画系统-文字动效" component={KineticTypoScene} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="文本高亮-动画系统-文字动效" component={HighlightTextAnim} durationInFrames={120} fps={60} width={1920} height={1080} />
        <Composition id="四角高亮-动画系统-文字动效" component={FourCornerHighlight} durationInFrames={640} fps={60} width={1920} height={1080} />
        <Composition id="收入斜切入场-动画系统-文字动效" component={IncomeSlantedScene} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="现代斜切入场-动画系统-文字动效" component={ModernSlantedEntry} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="斜切入场-动画系统-文字动效" component={SlantedEntry} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="弹簧飞入引语-动画系统-文字动效" component={FlyingQuotesScene} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="弹簧飞入句子-动画系统-文字动效" component={FlyingSentences} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="3D堆叠标题-动画系统-文字动效" component={StackedTitle3D} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="网格演示-动画系统-文字动效" component={GridDemo} durationInFrames={300} fps={60} width={1920} height={1080} />
      </Folder>
      <Folder name="背景转场">
        <Composition id="浮动胶片-动画系统-背景转场" component={FloatingFilmScene} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="垂直切片-动画系统-背景转场" component={VerticalSliceRemotion} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="胶片条转场-动画系统-背景转场" component={FilmStripTransition} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="霓虹网格背景-动画系统-背景转场" component={NeonGridBackground} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="粒子网络背景-动画系统-背景转场" component={ParticleNetworkBackground} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="档案灰尘背景-动画系统-背景转场" component={ArchiveDustBackground} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="透视网格-动画系统-背景转场" component={PerspectiveGrid} durationInFrames={300} fps={60} width={1920} height={1080} />
        <Composition id="角对角转场-动画系统-背景转场" component={CornerToCornerTransition} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="新拟态画廊-动画系统-背景转场" component={NeumorphismGallery} durationInFrames={390} fps={30} width={1920} height={1080} />
      </Folder>
      <Folder name="地图">
        <Composition id="地图高亮场景-动画系统-地图" component={MapHighlightScene} durationInFrames={900} fps={60} width={1920} height={1080} />
        <Composition id="地图城市高亮-动画系统-地图" component={MapHighlightCity} durationInFrames={1000} fps={60} width={1920} height={1080} />
        <Composition id="世界地图城市高亮-动画系统-地图" component={WorldMapHighlightCity} durationInFrames={1500} fps={60} width={1920} height={1080} />
        <Composition id="地图图表动画-动画系统-地图" component={MapChartAnimation} durationInFrames={1000} fps={60} width={1920} height={1080} />

        <Composition id="S01-BoundaryDrawOn" component={S01BoundaryDrawOn} durationInFrames={S01_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S02-BoundaryFillSpread" component={S02BoundaryFillSpread} durationInFrames={S02_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S03-DistrictMosaic" component={S03DistrictMosaic} durationInFrames={S03_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S04-PoiDropCounter" component={S04PoiDropCounter} durationInFrames={S04_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S05-RadiusScan" component={S05RadiusScan} durationInFrames={S05_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S06-HeatBloom" component={S06HeatBloom} durationInFrames={S06_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S07-RouteComet" component={S07RouteComet} durationInFrames={S07_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S08-CommuteRadial" component={S08CommuteRadial} durationInFrames={S08_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S09-IsochroneRipple" component={S09IsochroneRipple} durationInFrames={S09_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S10-ChoroplethGrade" component={S10ChoroplethGrade} durationInFrames={S10_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S11-ExtrudeColumns" component={S11ExtrudeColumns} durationInFrames={S11_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S12-DataRibbon" component={S12DataRibbon} durationInFrames={S12_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S13-TwinCitySplit" component={S13TwinCitySplit} durationInFrames={S13_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S14-ScaleOverlay" component={S14ScaleOverlay} durationInFrames={S14_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S15-FactShock" component={S15FactShock} durationInFrames={S15_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S16-CityNameRise" component={S16CityNameRise} durationInFrames={S16_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S17-CalloutPin" component={S17CalloutPin} durationInFrames={S17_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S18-GeoGridHud" component={S18GeoGridHud} durationInFrames={S18_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S19-SkinBlueprint" component={S19SkinBlueprint} durationInFrames={S19_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S20-SkinRetroPaper" component={S20SkinRetroPaper} durationInFrames={S20_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S21-SkinPixelGrid" component={S21SkinPixelGrid} durationInFrames={S21_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S22-FoldFlip" component={S22FoldFlip} durationInFrames={S22_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S23-CloudDescent" component={S23CloudDescent} durationInFrames={S23_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S24-PaperTear" component={S24PaperTear} durationInFrames={S24_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S25-BarsToMap" component={S25BarsToMap} durationInFrames={S25_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S26-DonutShare" component={S26DonutShare} durationInFrames={S26_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S27-CategoryCards" component={S27CategoryCards} durationInFrames={S27_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S28-LayerStackSplit" component={S28LayerStackSplit} durationInFrames={S28_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S29-DayNightCycle" component={S29DayNightCycle} durationInFrames={S29_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S30-CompareSlider" component={S30CompareSlider} durationInFrames={S30_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S31-RouteGrowthFollow" component={S31RouteGrowthFollow} durationInFrames={S31_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S32-WorldSpotlight" component={S32WorldSpotlight} durationInFrames={S32_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S33-WorldPulse" component={S33WorldPulse} durationInFrames={S33_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S34-WorldArcs" component={S34WorldArcs} durationInFrames={S34_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S35-WorldScan" component={S35WorldScan} durationInFrames={S35_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="S36-CountryFocus" component={S36CountryFocus} durationInFrames={S36_DURATION} fps={60} width={1920} height={1080} />
      </Folder>
      <Folder name="复刻系列">
        <Composition id="Repl01" component={Repl01} durationInFrames={REPL01_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl04" component={Repl04} durationInFrames={REPL04_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl05" component={Repl05} durationInFrames={REPL05_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl06" component={Repl06} durationInFrames={REPL06_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl07" component={Repl07} durationInFrames={REPL07_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl09" component={Repl09} durationInFrames={REPL09_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl10" component={Repl10} durationInFrames={REPL10_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl11" component={Repl11} durationInFrames={REPL11_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl21" component={Repl21} durationInFrames={REPL21_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl22" component={Repl22} durationInFrames={REPL22_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S1" component={Repl2S1} durationInFrames={REPL2_S1_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S2" component={Repl2S2} durationInFrames={REPL2_S2_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S3" component={Repl2S3} durationInFrames={REPL2_S3_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S4" component={Repl2S4} durationInFrames={REPL2_S4_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S5" component={Repl2S5} durationInFrames={REPL2_S5_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S6" component={Repl2S6} durationInFrames={REPL2_S6_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S8" component={Repl2S8} durationInFrames={REPL2_S8_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="Repl2S9" component={Repl2S9} durationInFrames={REPL2_S9_DURATION} fps={60} width={1920} height={1080} />
      </Folder>
      <Folder name="创意动画">
        <Composition id="NewsCommentaryDoc" component={NewsCommentaryDoc} durationInFrames={NEWS_DOC_DURATION} fps={60} width={1920} height={1080} />
        <Composition id="FrameworkImageOverlay" component={FrameworkImageOverlay} durationInFrames={FRAMEWORK_IMAGE_OVERLAY_FRAMES} fps={60} width={2560} height={1440} />
      </Folder>
      <Folder name="层级图谱">
        <Composition id={层级图谱配置.id} component={层级图谱} durationInFrames={层级图谱配置.durationInFrames} fps={层级图谱配置.fps} width={层级图谱配置.width} height={层级图谱配置.height} />
      </Folder>
      <Folder name="堆叠式展示">
        <Composition id={堆叠展示配置.id} component={堆叠展示} durationInFrames={堆叠展示配置.durationInFrames} fps={堆叠展示配置.fps} width={堆叠展示配置.width} height={堆叠展示配置.height} />
      </Folder>
      <Folder name="信息流解说">
        <Composition id={信息流解说配置.id} component={信息流解说} durationInFrames={信息流解说配置.durationInFrames} fps={信息流解说配置.fps} width={信息流解说配置.width} height={信息流解说配置.height} />
      </Folder>
      <Folder name="AI剪辑解构">
        <Composition id={AI剪辑解构配置.id} component={AI剪辑解构} durationInFrames={AI剪辑解构配置.durationInFrames} fps={AI剪辑解构配置.fps} width={AI剪辑解构配置.width} height={AI剪辑解构配置.height} />
      </Folder>
      <Folder name="文字展现库">
        <Composition id={文字展现库配置.id} component={文字展现库} durationInFrames={文字展现库配置.durationInFrames} fps={文字展现库配置.fps} width={文字展现库配置.width} height={文字展现库配置.height} />
      </Folder>
      <Folder name="高级动效总览">
        <Composition id={高级动效总览配置.id} component={高级动效总览} durationInFrames={高级动效总览配置.durationInFrames} fps={高级动效总览配置.fps} width={高级动效总览配置.width} height={高级动效总览配置.height} />
      </Folder>
          <Folder name="离线样例50">
        <Composition id="offline-animated-bar-chart" component={animated_bar_chart_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-animated-line-chart" component={animated_line_chart_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-backdrop" component={backdrop_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-chat-to-preview-layout" component={chat_to_preview_layout_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-chromatic-wave" component={chromatic_wave_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-confetti" component={confetti_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-ecosystem-constellation" component={ecosystem_constellation_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-extrude-pop" component={extrude_pop_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-glass-code-block" component={glass_code_block_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-gooey-morph" component={gooey_morph_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-infinite-bento-pan" component={infinite_bento_pan_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-infinite-marquee" component={infinite_marquee_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-kinetic-warp" component={kinetic_warp_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-live-code-compilation" component={live_code_compilation_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-logo-enter" component={logo_enter_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-marker-highlight" component={asComp(marker_highlight_Comp)} durationInFrames={120} fps={30} width={1920} height={1080} defaultProps={{ highlight: "重点内容" }} />
        <Composition id="offline-perspective-marquee" component={perspective_marquee_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-perspective-squeeze" component={perspective_squeeze_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-shader-caustics" component={shader_caustics_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-shader-strata" component={shader_strata_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-shader-weave" component={shader_weave_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-simulated-cursor" component={simulated_cursor_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-slot-machine-roll" component={slot_machine_roll_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-strikethrough-replace" component={asComp(strikethrough_replace_Comp)} durationInFrames={120} fps={30} width={1920} height={1080} defaultProps={{ from: "原价 199", to: "现价 99" }} />
        <Composition id="offline-terminal-simulator" component={terminal_simulator_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="offline-volumetric-rays" component={volumetric_rays_Comp} durationInFrames={120} fps={30} width={1920} height={1080} />

      </Folder>
    </>
  );
};






