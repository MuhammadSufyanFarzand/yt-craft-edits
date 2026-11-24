export type Lang = 'en' | 'ur';

export interface CopySet {
  brand: string;
  // Hub Navigation & Hero
  navAllTools: string;
  navBgTool: string;
  navBRollTool: string;
  navFlowTool: string;
  navText3DTool: string;
  navFramesTool: string;
  backToHub: string;
  hubHeroTitle: string;
  hubHeroSubtitle: string;
  hubHeroMeta: string;
  openToolCta: string;
  // Tool Card 1: Bulk Background Remover
  card1Title: string;
  card1Desc: string;
  card1Meta: string;
  // Tool Card 2: B-Roll Highlight & Blotch Animator
  card2Title: string;
  card2Desc: string;
  card2Meta: string;
  // Tool Card 3: Animated Diagram & Lifecycle B-Roll Maker
  card3Title: string;
  card3Desc: string;
  card3Meta: string;
  // Tool Card 4: 3D Perspective & Road-Curved Text Studio
  card4Title: string;
  card4Desc: string;
  card4Meta: string;
  // Tool Card 5: Animated Screen Frames & Overlay Studio
  card5Title: string;
  card5Desc: string;
  card5Meta: string;
  // Hub Capabilities / Specs
  capEyebrow: string;
  capTitle: string;
  cap01Title: string;
  cap01Body: string;
  cap02Title: string;
  cap02Body: string;
  cap03Title: string;
  cap03Body: string;
  cap04Title: string;
  cap04Body: string;
  footerNote: string;
  // Bulk BG Remover Studio
  studioLabel: string;
  imagesCount: (n: number) => string;
  selectFolder: string;
  selectImages: string;
  addFolder: string;
  addImages: string;
  exportZip: string;
  exportingZip: string;
  dropHeadline: string;
  dropSubtitle: string;
  dropHint: string;
  loadSamples: string;
  loadingSamples: string;
  dropActiveOverlay: string;
  bgColorTarget: string;
  colorAuto: string;
  colorWhite: string;
  colorGreen: string;
  colorBlue: string;
  colorRed: string;
  colorBlack: string;
  colorCustom: string;
  colorAutoHint: string;
  colorPresetHint: (label: string) => string;
  detectedColorLabel: string;
  removalMode: string;
  edgeFlood: string;
  allWhite: string;
  edgeFloodDesc: string;
  allWhiteDesc: string;
  colorTolerance: string;
  antiHaloDefringe: string;
  edgeFeather: string;
  edgeChoke: string;
  autoCrop: string;
  cropPadding: string;
  resetSettings: string;
  zipExportSection: string;
  zipFolderName: string;
  filenameSuffix: string;
  preserveSubfolders: string;
  toolInspect: string;
  toolSpotErase: string;
  toolEyedropper: string;
  spotEraseHint: string;
  eyedropperHint: string;
  spotsCount: (n: number) => string;
  undoSpot: string;
  clearSpots: string;
  backdropChecker: string;
  backdropDark: string;
  backdropGreen: string;
  backdropSplit: string;
  beforeLabel: string;
  afterLabel: string;
  downloadSingle: string;
  bgRemoved: string;
  queueTitle: string;
  searchPlaceholder: string;
  filterAll: string;
  filterSpotEdited: string;
  clearAll: string;
  removeItem: string;
  exportModalTitle: string;
  exportProcessing: (done: number, total: number) => string;
  exportCompleteTitle: string;
  exportCompleteDesc: (count: number, folder: string, size: string) => string;
  downloadAgain: string;
  close: string;
  // B-Roll Highlight & Blotch Animator Studio
  brollStudioTitle: string;
  brollUploadImage: string;
  brollExportVideo: string;
  brollRecording: (pct: number) => string;
  brollEmptyTitle: string;
  brollEmptySubtitle: string;
  brollTrySample: string;
  brollToolRegion: string;
  brollToolBlotch: string;
  brollToolBrush: string;
  brollToolText: string;
  brollToolSelect: string;
  brollHintRegion: string;
  brollHintBlotch: string;
  brollHintBrush: string;
  brollHintText: string;
  brollHintSelect: string;
  brollColorLabel: string;
  brollOpacity: string;
  brollBlotchSize: string;
  brollBlotchDesign: string;
  brollStyleRandom: string;
  brollStyleWatercolor: string;
  brollStyleSplatter: string;
  brollStyleDab: string;
  brollStyleBleed: string;
  brollOutlineWidth: string;
  brollShowOutline: string;
  brollBlendMode: string;
  brollBlendMultiply: string;
  brollBlendNormal: string;
  brollTimelineSection: string;
  brollAutoStagger: string;
  brollStaggerGap: string;
  brollSceneDuration: string;
  brollAspectLabel: string;
  brollKenBurns: string;
  brollSelectedLayer: string;
  brollStartSec: string;
  brollAnimSec: string;
  brollDeleteLayer: string;
  brollUndoLast: string;
  brollClearMarks: string;
  brollPlay: string;
  brollPause: string;
  brollLoop: string;
  brollTracksEmpty: string;
  brollVideoReadyTitle: string;
  brollVideoReadyDesc: (sec: number, size: string) => string;
  brollDownloadVideo: string;
  // Animated Diagram & Lifecycle B-Roll Studio
  flowToolSelect: string;
  flowToolAddFrame: string;
  flowToolConnect: string;
  flowToolAddText: string;
  flowConnectStep1: string;
  flowConnectStep2: string;
  flowAddFrameHint: string;
  flowAddTextHint: string;
  flowTabEdit: string;
  flowTabStyle: string;
  flowTabBg: string;
  flowUploadFrameImg: string;
  flowChangeFrameImg: string;
  flowRemoveFrameImg: string;
  flowFrameCaption: string;
  flowFrameShape: string;
  flowFrameSize: string;
  flowArrowStyleLabel: string;
  flowCurveBend: string;
  flowTextLayerTitle: string;
  flowTextContent: string;
  flowTextAnimLabel: string;
  flowFontSize: string;
  flowTextColor: string;
  flowTextBgBox: string;
  flowEmptyInspect: string;
  flowVisualTheme: string;
  flowAllShapes: string;
  flowAllArrows: string;
  flowBgModeTitle: string;
  flowBgTransparent: string;
  flowBgChroma: string;
  flowBgSolid: string;
  flowBgGradient: string;
  flowBgImage: string;
  flowBgTransparentNote: string;
  flowUploadBgImg: string;
  flowTemplatesBtn: string;
  flowTemplatesTitle: string;
  flowTemplatesSubtitle: string;
  flowFilterCustom: string;
  flowFilterCount: (n: number) => string;
  flowFrameCountLabel: string;
  flowBorderWidth: string;
  flowArrowThickness: string;
  flowArrowReverse: string;
  flowTextBgColor: string;
  // 3D Perspective & Road-Curved Text Studio
  t3dUploadImage: string;
  t3dUploadVideo: string;
  t3dAddLayer: string;
  t3dExportPng: string;
  t3dExportVideo: string;
  t3dTab3D: string;
  t3dTabFonts: string;
  t3dTabMotion: string;
  t3dNoSelection: string;
  t3dScenePresets: string;
  t3dCurveBend: string;
  t3dPitch: string;
  t3dYaw: string;
  t3dRoll: string;
  t3dExtrude: string;
  t3dPerspective: string;
  t3dSpacing: string;
  t3dShadow: string;
  t3dFontFamily: string;
  t3dColorStyles: string;
  t3dFaceColor: string;
  t3dGradient: string;
  t3dGradient2: string;
  t3dSideColor: string;
  t3dOutlineColor: string;
  t3dGlowColor: string;
  t3dNeonGlow: string;
  t3dAnimRoad: string;
  t3dAnimRise: string;
  t3dMotionDrift: string;
  t3dMotionDriftHint: string;
  // Animated Screen Frames & Overlay Studio
  frTemplatesBtn: string;
  frTemplatesTitle: string;
  frTemplatesSubtitle: string;
  frBlankTemplate: string;
  frBlankTemplateDesc: string;
  frAddFrame: string;
  frBgTransparentShort: string;
  frBgColorShort: string;
  frExportVideo: string;
  frTabSize: string;
  frTabMedia: string;
  frTabMotion: string;
  frNoSelection: string;
  frQuickSizes: string;
  frWidth: string;
  frHeight: string;
  frLength: string;
  frFrameStyle: string;
  frRadius: string;
  frBorder: string;
  frBorderColor: string;
  frShadow: string;
  frRotation: string;
  frCaptionToggle: string;
  frMediaSource: string;
  frMediaFit: string;
  frFitAutoFill: string;
  frFitInside: string;
  frFitStretch: string;
  frZoomLevel: string;
  frZoomOutBtn: string;
  frZoomInBtn: string;
  frZoomMotion: string;
  frMotionStatic: string;
  frMotionZoomIn: string;
  frMotionZoomOut: string;
  frMotionCustom: string;
  frFocalPan: string;
  frVideoControls: string;
  frVideoOffset: string;
  frVideoSpeed: string;
  frVideoLoop: string;
  frTransitionIn: string;
  frTransLeft: string;
  frTransRight: string;
  frTransTop: string;
  frTransBottom: string;
  frTransSlowFade: string;
  frTransSlowWipe: string;
  frTransZoom: string;
  frAnimInDur: string;
  frTransitionOut: string;
  frAddText: string;
  frModeMoveFrame: string;
  frModeAdjustMedia: string;
  frDropMediaHint: string;
  frFlipH: string;
  frFlipV: string;
  frTextInspectorTitle: string;
  frTextBgOpacity: string;
  frSelectFrameBarHint: string;
}

export const COPY: Record<Lang, CopySet> = {
  en: {
    brand: 'CutoutBatch',
    navAllTools: 'All Tools',
    navBgTool: 'Background Remover',
    navBRollTool: 'B-Roll Blotches',
    navFlowTool: 'Diagram B-Roll',
    navText3DTool: '3D Road Text',
    navFramesTool: 'Screen Frames',
    backToHub: 'All Tools',
    hubHeroTitle: 'Browser-native visual tools for cartoon & video creators.',
    hubHeroSubtitle:
      'Pick a tool card below to launch its full workspace. Strip solid backgrounds from bulk folders, animate ink blotches, build lifecycle diagram B-rolls, add 3D road text, or animate full-screen video & image frames over transparent backgrounds.',
    hubHeroMeta: 'Runs 100% locally in your browser · No uploads · Free lossless exports',
    openToolCta: 'Open Tool',
    card1Title: 'Bulk Background Remover',
    card1Desc:
      'Drop entire folders of cartoon images with White, Green, Blue, Red, or any custom background color. Strips halos cleanly and downloads all transparent PNGs in one ZIP folder.',
    card1Meta: 'Auto · White · Green · Blue · Red · Folder ZIP',
    card2Title: 'B-Roll Highlight & Blotch Animator',
    card2Desc:
      'Upload an image or map, draw outlines around areas to fill with translucent color, click to stamp 4 realistic blotch styles, add animated timeline text, and export B-roll video.',
    card2Meta: 'Outline Fill · 4 Blotches · Timeline Text · Video',
    card3Title: 'Animated Diagram & Lifecycle B-Roll',
    card3Desc:
      'Connect image frames with animated arrows using circular lifecycle and explainer templates—or draw your own layout. Customize timeline text and export with transparent, chroma-green, or custom backgrounds.',
    card3Meta: 'Templates & Custom · Arrows · Remove BG · Text',
    card4Title: '3D Perspective & Road Text Studio',
    card4Desc:
      'Place curved 3D extruded text along winding roads, or project ground text onto top-down drone shots. Works on both Images & Videos with 8 bold fonts, 10 color styles, and timeline motion.',
    card4Meta: 'Images & Videos · Road Curve · Drone Ground · 8 Fonts',
    card5Title: 'Animated Screen Frames Studio',
    card5Desc:
      'Animate resizable image & video frames gliding in from left, right, top, bottom, or slow cinematic reveals. Auto-fill, zoom in/out, pan inside each frame, and export on a transparent alpha or colored background.',
    card5Meta: 'Transparent Default · Image & Video · Zoom/Auto-Fill · Templates',
    capEyebrow: 'Five Focused Production Tools',
    capTitle: 'Built for fast visual production without heavy desktop software.',
    cap01Title: '01. Multi-Color Bulk Cutouts',
    cap01Body:
      'Remove White, Chroma Green, Blue, Red, Black, or Eyedropper colors across nested folders while keeping interior white eyes and matching colors intact.',
    cap02Title: '02. Drawn Outline + Translucent Fill',
    cap02Body:
      'Trace around any country, building, or subject on an image and apply a clean translucent highlight color that animates in smoothly.',
    cap03Title: '03. Click-to-Stamp Ink Blotches',
    cap03Body:
      'Click multiple spots across an image to drop organic translucent color blotches that stagger automatically across your timeline.',
    cap04Title: '04. Timeline-Driven B-Roll Recording',
    cap04Body:
      'Drag cues along the timeline, preview with optional slow Ken Burns camera zoom, and record a ready-to-edit B-roll video clip straight from your browser.',
    footerNote: 'All image and video processing runs locally in your browser. Files never leave your device.',
    studioLabel: 'Bulk Background Remover',
    imagesCount: (n) => (n === 1 ? '1 image' : `${n} images`),
    selectFolder: 'Select Folder',
    selectImages: 'Select Images',
    addFolder: 'Add Folder',
    addImages: 'Add Images',
    exportZip: 'Export Folder ZIP',
    exportingZip: 'Exporting ZIP...',
    dropHeadline: 'Drop a folder of solid-background cartoons',
    dropSubtitle:
      'Works with White, Green, Blue, Red, Black, or any custom background color. Preserves subfolders and packages every transparent PNG into one ZIP archive.',
    dropHint: 'PNG, JPG, WebP, SVG · Preserves nested folders · Runs locally in browser',
    loadSamples: 'Try 6 Multi-Color Sample Cartoons',
    loadingSamples: 'Generating samples...',
    dropActiveOverlay: 'Drop folders or images to add to batch',
    bgColorTarget: 'Background Color to Remove',
    colorAuto: 'Auto',
    colorWhite: 'White',
    colorGreen: 'Green',
    colorBlue: 'Blue',
    colorRed: 'Red',
    colorBlack: 'Black',
    colorCustom: 'Custom',
    colorAutoHint: 'Automatically detects each image’s outer background color (white, green, blue, red, etc.).',
    colorPresetHint: (label) => `Removes ${label} backgrounds while automatically locking to each image’s exact shade.`,
    detectedColorLabel: 'Keyed',
    removalMode: 'Removal Mode',
    edgeFlood: 'Edge Flood-Fill',
    allWhite: 'Global Color',
    edgeFloodDesc: 'Removes connected outer background only; keeps matching colors inside outlines safe.',
    allWhiteDesc: 'Removes matching color pixels everywhere, including enclosed holes inside outlines.',
    colorTolerance: 'Color Tolerance',
    antiHaloDefringe: 'Anti-Halo & De-Spill',
    edgeFeather: 'Edge Smoothness',
    edgeChoke: 'Edge Trim (px)',
    autoCrop: 'Auto-Trim Transparent Margin',
    cropPadding: 'Trim Padding (px)',
    resetSettings: 'Reset Defaults',
    zipExportSection: 'ZIP Folder Output',
    zipFolderName: 'Folder Name Inside ZIP',
    filenameSuffix: 'Filename Suffix (optional)',
    preserveSubfolders: 'Keep original subfolders',
    toolInspect: 'Inspect',
    toolSpotErase: 'Spot Erase',
    toolEyedropper: 'Pick Color',
    spotEraseHint: 'Click any enclosed background gap (e.g. handle or arm loop) to make it transparent.',
    eyedropperHint: 'Click anywhere on the background in the image to sample and remove that exact color.',
    spotsCount: (n) => (n === 1 ? '1 spot erased' : `${n} spots erased`),
    undoSpot: 'Undo',
    clearSpots: 'Clear Spots',
    backdropChecker: 'Checker',
    backdropDark: 'Dark',
    backdropGreen: 'Green',
    backdropSplit: 'Split',
    beforeLabel: 'Original',
    afterLabel: 'Transparent',
    downloadSingle: 'Save PNG',
    bgRemoved: 'removed',
    queueTitle: 'Batch Queue',
    searchPlaceholder: 'Filter by filename...',
    filterAll: 'All',
    filterSpotEdited: 'Spot Edited',
    clearAll: 'Clear All',
    removeItem: 'Remove',
    exportModalTitle: 'Building Transparent ZIP Folder',
    exportProcessing: (done, total) => `Processing ${done} of ${total} images`,
    exportCompleteTitle: 'ZIP Folder Ready',
    exportCompleteDesc: (count, folder, size) =>
      `${count} transparent PNGs saved inside "${folder}/" (${size}).`,
    downloadAgain: 'Download ZIP Again',
    close: 'Done',
    brollStudioTitle: 'B-Roll Highlight & Blotch Animator',
    brollUploadImage: 'Upload Image',
    brollExportVideo: 'Record B-Roll Video',
    brollRecording: (pct) => `Recording ${pct}%`,
    brollEmptyTitle: 'Upload an image to animate highlights & blotches',
    brollEmptySubtitle:
      'Draw outlines around regions to fill them with translucent color, or click different spots to stamp paint blotches along a timeline and export a B-roll video clip.',
    brollTrySample: 'Or start with a built-in sample:',
    brollToolRegion: 'Outline Fill',
    brollToolBlotch: 'Click Blotch',
    brollToolBrush: 'Marker',
    brollToolText: 'Add Text',
    brollToolSelect: 'Select & Move',
    brollHintRegion: 'Drag around any region on the image to draw an outline — releasing closes and fills it with translucent color.',
    brollHintBlotch: 'Click anywhere on the image to stamp organic color blotches; each click auto-schedules onto the timeline.',
    brollHintBrush: 'Drag across text or paths to paint an animated translucent highlighter stroke.',
    brollHintText: 'Click anywhere on the image to place customizable timeline-animated text, then edit its words and style.',
    brollHintSelect: 'Click a timeline clip or mark on the canvas to adjust its color, text, position, or timing.',
    brollColorLabel: 'Highlight Color',
    brollOpacity: 'Transparency / Opacity',
    brollBlotchSize: 'Blotch Size',
    brollBlotchDesign: 'Blotch Design',
    brollStyleRandom: 'Random Mix',
    brollStyleWatercolor: 'Watercolor',
    brollStyleSplatter: 'Ink Splatter',
    brollStyleDab: 'Brush Dab',
    brollStyleBleed: 'Ink Bleed',
    brollOutlineWidth: 'Line Thickness',
    brollShowOutline: 'Show animated border line',
    brollBlendMode: 'Color Blend',
    brollBlendMultiply: 'Multiply (Ink-Safe)',
    brollBlendNormal: 'Normal',
    brollTimelineSection: 'Timeline & Camera',
    brollAutoStagger: 'Auto-stagger new clicks',
    brollStaggerGap: 'Step between marks',
    brollSceneDuration: 'Clip Length',
    brollAspectLabel: 'Video Frame',
    brollKenBurns: 'Slow cinematic zoom',
    brollSelectedLayer: 'Selected Mark',
    brollStartSec: 'Appear At',
    brollAnimSec: 'Anim Speed',
    brollDeleteLayer: 'Delete Mark',
    brollUndoLast: 'Undo',
    brollClearMarks: 'Clear All',
    brollPlay: 'Play',
    brollPause: 'Pause',
    brollLoop: 'Loop',
    brollTracksEmpty: 'Draw an outline or click spots on the image to add cues to the timeline.',
    brollVideoReadyTitle: 'B-Roll Video Exported',
    brollVideoReadyDesc: (sec, size) =>
      `Your ${sec}s timeline B-roll clip has been recorded (${size}).`,
    brollDownloadVideo: 'Download Video Again',
    flowToolSelect: 'Select / Drag',
    flowToolAddFrame: 'Add Frame',
    flowToolConnect: 'Connect Arrow',
    flowToolAddText: 'Add Text',
    flowConnectStep1: 'Step 1: Click the starting image frame on the canvas.',
    flowConnectStep2: 'Step 2: Click the target image frame to connect an animated arrow.',
    flowAddFrameHint: 'Click anywhere on the canvas to place a new image frame on the timeline.',
    flowAddTextHint: 'Click anywhere on the canvas to drop a customizable animated text layer.',
    flowTabEdit: 'Edit',
    flowTabStyle: 'Style',
    flowTabBg: 'Background',
    flowUploadFrameImg: 'Upload Image into Frame',
    flowChangeFrameImg: 'Replace Frame Image',
    flowRemoveFrameImg: 'Remove image (use icon)',
    flowFrameCaption: 'Frame Label / Caption',
    flowFrameShape: 'Frame Shape',
    flowFrameSize: 'Frame Size',
    flowArrowStyleLabel: 'Arrow Line Style',
    flowCurveBend: 'Arrow Curve Bend',
    flowTextLayerTitle: 'Timeline Text Layer',
    flowTextContent: 'Text Content',
    flowTextAnimLabel: 'Text Animation',
    flowFontSize: 'Font Size',
    flowTextColor: 'Text Color',
    flowTextBgBox: 'Label Box',
    flowEmptyInspect: 'Click any image frame, arrow, or text layer on the canvas or timeline to customize it.',
    flowVisualTheme: 'Visual Theme Preset',
    flowAllShapes: 'Apply Frame Shape to All',
    flowAllArrows: 'Apply Line Style to All',
    flowBgModeTitle: 'Video Background Mode',
    flowBgTransparent: 'Remove Background (Transparent WebM)',
    flowBgChroma: 'Chroma Key Green (#00FF00)',
    flowBgSolid: 'Solid Custom Color',
    flowBgGradient: 'Studio Gradient',
    flowBgImage: 'Custom Background Image',
    flowBgTransparentNote: 'Exports with a transparent alpha channel (WebM VP9/VP8) ready to overlay on top of any video.',
    flowUploadBgImg: 'Upload Background Image',
    flowTemplatesBtn: 'Templates',
    flowTemplatesTitle: 'Choose a B-Roll Diagram Template',
    flowTemplatesSubtitle: 'Pick any 2, 3, 4, 5, 6, or 8-image layout—every frame, arrow, and text stays 100% editable.',
    flowFilterCustom: 'Custom Blank',
    flowFilterCount: (n) => `${n} Images`,
    flowFrameCountLabel: 'Images',
    flowBorderWidth: 'Frame Border Width',
    flowArrowThickness: 'Arrow Thickness',
    flowArrowReverse: 'Reverse Arrow Direction',
    flowTextBgColor: 'Box Color',
    t3dUploadImage: 'Upload Image',
    t3dUploadVideo: 'Upload Video',
    t3dAddLayer: 'Add 3D Text',
    t3dExportPng: 'Export PNG',
    t3dExportVideo: 'Export 1080p Video',
    t3dTab3D: '3D & Road',
    t3dTabFonts: 'Fonts & Color',
    t3dTabMotion: 'Timeline',
    t3dNoSelection: 'Click any 3D text on the canvas or timeline to edit its road curve, angle, font, or colors.',
    t3dScenePresets: '3D Surface & Camera Presets',
    t3dCurveBend: 'Road Curve Bend',
    t3dPitch: 'Ground Tilt (Pitch)',
    t3dYaw: 'Side Angle (Yaw)',
    t3dRoll: 'Spin / Direction (Roll)',
    t3dExtrude: '3D Extrusion Depth',
    t3dPerspective: 'Perspective Strength',
    t3dSpacing: 'Spacing',
    t3dShadow: 'Cast Ground Shadow',
    t3dFontFamily: 'Display Font Family',
    t3dColorStyles: 'Color & Material Styles',
    t3dFaceColor: 'Face Color',
    t3dGradient: 'Gradient',
    t3dGradient2: '2nd Color',
    t3dSideColor: '3D Side',
    t3dOutlineColor: 'Outline',
    t3dGlowColor: 'Glow',
    t3dNeonGlow: 'Neon Glow Blur',
    t3dAnimRoad: 'Road Sweep',
    t3dAnimRise: '3D Ground Rise',
    t3dMotionDrift: 'Camera Tracking Drift',
    t3dMotionDriftHint: 'Slowly slides the 3D text across the frame to match moving road or drone video footage.',
    frTemplatesBtn: 'Templates',
    frTemplatesTitle: 'Choose an Animated Screen Frame Template',
    frTemplatesSubtitle: 'Every frame supports custom width, height, duration, images/videos, zoom, and transparent export.',
    frBlankTemplate: 'Blank Custom Canvas',
    frBlankTemplateDesc: 'Start with a single transparent full-screen canvas and add your own custom frames.',
    frAddFrame: 'Add Frame',
    frBgTransparentShort: 'Transparent',
    frBgColorShort: 'Color BG',
    frExportVideo: 'Export Video',
    frTabSize: 'Frame & Size',
    frTabMedia: 'Media & Zoom',
    frTabMotion: 'Motion & BG',
    frNoSelection: 'Click any frame on the canvas or timeline to adjust its size, media zoom, or slide transition.',
    frQuickSizes: 'Quick Frame Sizes',
    frWidth: 'Frame Width',
    frHeight: 'Frame Height',
    frLength: 'Visible Length',
    frFrameStyle: 'Frame Style',
    frRadius: 'Corners',
    frBorder: 'Border',
    frBorderColor: 'Border Color',
    frShadow: 'Shadow',
    frRotation: 'Tilt / Rotate',
    frCaptionToggle: 'Show caption bar inside frame',
    frMediaSource: 'Frame Content (Image or Video)',
    frMediaFit: 'Auto-Fill & Fit Mode',
    frFitAutoFill: 'Auto-Fill',
    frFitInside: 'Fit Inside',
    frFitStretch: 'Stretch',
    frZoomLevel: 'Manual Media Zoom',
    frZoomOutBtn: 'Zoom Out',
    frZoomInBtn: 'Zoom In',
    frZoomMotion: 'Animated Zoom Inside Frame',
    frMotionStatic: 'Static',
    frMotionZoomIn: 'Slow Zoom In',
    frMotionZoomOut: 'Slow Zoom Out',
    frMotionCustom: 'Custom Start→End',
    frFocalPan: 'Select Visible Area (Pan)',
    frVideoControls: 'Video Playback Options',
    frVideoOffset: 'Start Trim Offset',
    frVideoSpeed: 'Playback Speed',
    frVideoLoop: 'Loop video inside frame',
    frTransitionIn: 'Entry Transition',
    frTransLeft: 'Slide from Left',
    frTransRight: 'Slide from Right',
    frTransTop: 'Slide from Top',
    frTransBottom: 'Slide from Bottom',
    frTransSlowFade: 'Slow Smooth Reveal',
    frTransSlowWipe: 'Slow Curtain Wipe',
    frTransZoom: 'Smooth Zoom Pop',
    frAnimInDur: 'Transition Slowness (Duration)',
    frTransitionOut: 'Exit Transition',
    frAddText: 'Add Text',
    frModeMoveFrame: 'Move Frame',
    frModeAdjustMedia: 'Pan / Zoom Media',
    frDropMediaHint: 'Drag image or video directly onto the selected frame, or click a frame above to assign its media.',
    frFlipH: 'Flip H',
    frFlipV: 'Flip V',
    frTextInspectorTitle: 'Custom Text Layer',
    frTextBgOpacity: 'Box Opacity',
    frSelectFrameBarHint: 'Select a frame to set its Image / Video:',
  },
  ur: {
    brand: 'CutoutBatch',
    navAllTools: 'تمام ٹولز',
    navBgTool: 'بیک گراؤنڈ ریمور',
    navBRollTool: 'دھبے بی رول',
    navFlowTool: 'ڈایاگرام بی رول',
    navText3DTool: '3D روڈ ٹیکسٹ',
    navFramesTool: 'اسکرین فریمز',
    backToHub: 'تمام ٹولز',
    hubHeroTitle: 'کارٹون اور ویڈیو کریئیٹرز کے لیے تیز ویب ٹولز۔',
    hubHeroSubtitle:
      'نیچے دیے گئے کسی بھی ٹول کارڈ پر کلک کر کے اسے کھولیں۔ پورے فولڈر سے بیک گراؤنڈ ہٹائیں، رنگ کے دھبے اینیمیٹ کریں، لائف سائیکل بی رول بنائیں، 3D روڈ ٹیکسٹ لگائیں یا ٹرانسپیرنٹ بیک گراؤنڈ پر اینیمیٹڈ اسکرین فریمز تیار کریں۔',
    hubHeroMeta: '100% براؤزر میں پراسیسنگ · کوئی اپ لوڈ نہیں · فوری ڈاؤن لوڈ',
    openToolCta: 'ٹول کھولیں',
    card1Title: 'بلک بیک گراؤنڈ ریمور',
    card1Desc:
      'سفید، گرین، بلو، ریڈ یا کسی بھی مخصوص رنگ کے بیک گراؤنڈ والی کارٹون امیجز کا پورا فولڈر صاف کریں اور تمام ٹرانسپیرنٹ PNG ایک ZIP فولڈر میں ڈاؤن لوڈ کریں۔',
    card1Meta: 'آٹو · وائٹ · گرین · بلو · ریڈ · فولڈر زپ',
    card2Title: 'بی رول ہائی لائٹ اور دھبے اینیمیٹر',
    card2Desc:
      'تصویر اپ لوڈ کریں، گرد لائن لگا کر ٹرانسپیرنٹ رنگ بھریں، کلک پر 4 ریئلسٹک ڈیزائن کے دھبے لگائیں، ٹائم لائن پر ٹیکسٹ لکھیں اور بی رول ویڈیو ریکارڈ کریں۔',
    card2Meta: 'آؤٹ لائن فل · 4 دھبے · ٹائم لائن ٹیکسٹ · ویڈیو',
    card3Title: 'لائف سائیکل اور ڈایاگرام بی رول میکر',
    card3Desc:
      'سرکل لائف سائیکل اور دیگر ٹیمپلیٹس استعمال کریں یا خود فریمز اور ایروز ڈرا کریں۔ ہر فریم میں امیج لگائیں، ٹائم لائن ٹیکسٹ لکھیں اور بیک گراؤنڈ ریموو یا کسٹم سیٹ کر کے ویڈیو نکالیں۔',
    card3Meta: 'ٹیمپلیٹس و کسٹم · ایروز · بیک گراؤنڈ ریموو · ٹیکسٹ',
    card4Title: '3D روڈ اور پرسپیکٹیو ٹیکسٹ اسٹوڈیو',
    card4Desc:
      'تصویر یا ویڈیو میں سڑک کے موڑ کے ساتھ گھومتا ہوا 3D ٹیکسٹ لگائیں یا اوپر سے ڈرون شاٹ میں زمین پر 3D ٹیکسٹ سیٹ کریں۔ 8 ہائی امپیکٹ فونٹس، 10 کلر اسٹائلز اور 1080p ایکسپورٹ کے ساتھ۔',
    card4Meta: 'امیج اور ویڈیو · روڈ موڑ · ڈرون گراؤنڈ · 8 فونٹس',
    card5Title: 'اینیمیٹڈ اسکرین فریمز اسٹوڈیو',
    card5Desc:
      'فل اسکرین پر بائیں، دائیں، اوپر، نیچے یا آہستہ ریویل ٹرانزیشن سے آنے والے امیج اور ویڈیو فریمز بنائیں۔ فریم کی ہائٹ، وڈتھ، لینتھ، ویڈیو زوم ان/آؤٹ، آٹو فل اور ٹرانسپیرنٹ بیک گراؤنڈ کے ساتھ۔',
    card5Meta: 'ٹرانسپیرنٹ ڈیفالٹ · امیج و ویڈیو · زوم/آٹو فل · ٹیمپلیٹس',
    capEyebrow: 'پانچ خاص ویڈیو اور گرافکس ٹولز',
    capTitle: 'بھاری سافٹ ویئر کے بغیر سیدھا براؤزر میں تیز کام کریں۔',
    cap01Title: '01. کسی بھی رنگ کا بلک بیک گراؤنڈ ہٹائیں',
    cap01Body:
      'وائٹ، گرین اسکرین، بلو، ریڈ یا کسٹم کلر پورے فولڈر سے ایک ساتھ صاف کریں اور اندرونی رنگ محفوظ رکھیں۔',
    cap02Title: '02. گرد لائن لگائیں اور ٹرانسپیرنٹ رنگ بھریں',
    cap02Body:
      'نقشے یا تصویر کے کسی بھی حصے کے گرد لائن کھینچیں اور منتخب رنگ کو ٹرانسپیرنٹ ہائی لائٹ کی صورت میں اینیمیٹ کریں۔',
    cap03Title: '03. کلک پر مختلف جگہوں پر رنگ کے دھبے',
    cap03Body:
      'تصویر پر الگ الگ جگہ کلک کریں اور ہر جگہ رنگ کے قدرتی دھبے خودکار ترتیب سے ٹائم لائن پر شامل ہوتے جائیں۔',
    cap04Title: '04. ٹائم لائن کے مطابق بی رول ویڈیو ریکارڈنگ',
    cap04Body:
      'ٹائم لائن پر ہر دھبے یا ہائی لائٹ کا وقت سیٹ کریں، ہلکا سینیما زوم شامل کریں اور مکمل بی رول ویڈیو کلپ ڈاؤن لوڈ کریں۔',
    footerNote: 'تمام امیجز اور ویڈیوز صرف آپ کے براؤزر میں بنتی ہیں اور کہیں اپ لوڈ نہیں ہوتیں۔',
    studioLabel: 'بلک بیک گراؤنڈ ریمور',
    imagesCount: (n) => `${n} امیجز`,
    selectFolder: 'فولڈر منتخب کریں',
    selectImages: 'امیجز منتخب کریں',
    addFolder: 'فولڈر شامل کریں',
    addImages: 'امیجز شامل کریں',
    exportZip: 'زپ فولڈر ڈاؤن لوڈ کریں',
    exportingZip: 'زپ بن رہی ہے...',
    dropHeadline: 'سنگل کلر بیک گراؤنڈ والی کارٹون امیجز کا فولڈر ڈراپ کریں',
    dropSubtitle:
      'وائٹ، گرین، بلو، ریڈ، بلیک یا کسی بھی مخصوص کلر کا بیک گراؤنڈ بلک میں ٹرانسپیرنٹ کریں اور تمام فائلیں ایک فولڈر میں ZIP ڈاؤن لوڈ کریں۔',
    dropHint: 'PNG، JPG، WebP اور SVG · سب فولڈرز محفوظ · براؤزر میں تیز پراسیسنگ',
    loadSamples: '6 ملٹی کلر سیمپل کارٹون آزمائیں',
    loadingSamples: 'سیمپل تیار ہو رہے ہیں...',
    dropActiveOverlay: 'بیچ میں شامل کرنے کے لیے فولڈر یا امیجز یہاں چھوڑیں',
    bgColorTarget: 'کون سا بیک گراؤنڈ رنگ ہٹانا ہے',
    colorAuto: 'آٹو',
    colorWhite: 'وائٹ',
    colorGreen: 'گرین',
    colorBlue: 'بلو',
    colorRed: 'ریڈ',
    colorBlack: 'بلیک',
    colorCustom: 'کسٹم',
    colorAutoHint: 'ہر تصویر کے بیرونی بیک گراؤنڈ رنگ (وائٹ، گرین، بلو، ریڈ وغیرہ) کو خودکار پہچانتا ہے۔',
    colorPresetHint: (label) => `${label} بیک گراؤنڈ ہٹاتا ہے اور ہر تصویر کے اصل شیڈ سے خودکار میچ کرتا ہے۔`,
    detectedColorLabel: 'ہٹایا رنگ',
    removalMode: 'بیک گراؤنڈ ہٹانے کا طریقہ',
    edgeFlood: 'صرف بیرونی حصہ',
    allWhite: 'پوری تصویر سے',
    edgeFloodDesc: 'صرف بیرونی بیک گراؤنڈ ہٹاتا ہے؛ اندرونی آنکھیں اور یکساں رنگ محفوظ رہتے ہیں۔',
    allWhiteDesc: 'تصویر کے اندر اور باہر موجود منتخب رنگ کے تمام حصے ٹرانسپیرنٹ کر دیتا ہے۔',
    colorTolerance: 'کلر ٹالرنس',
    antiHaloDefringe: 'رنگین کناروں کی صفائی',
    edgeFeather: 'کناروں کی نرمی',
    edgeChoke: 'کنارا تراش (px)',
    autoCrop: 'اضافی خالی جگہ خودکار کاٹیں',
    cropPadding: 'کنارے کا فاصلہ (px)',
    resetSettings: 'ڈیفالٹ ری سیٹ',
    zipExportSection: 'زپ فولڈر سیٹنگز',
    zipFolderName: 'زپ کے اندر فولڈر کا نام',
    filenameSuffix: 'فائل کے نام کا اضافہ (اختیاری)',
    preserveSubfolders: 'اصل سب فولڈرز برقرار رکھیں',
    toolInspect: 'معائنہ',
    toolSpotErase: 'اندرونی خلا ہٹائیں',
    toolEyedropper: 'رنگ چنیں',
    spotEraseHint: 'تصویر کے اندر کسی بند خلا (جیسے ہینڈل یا بازو کے بیچ) پر کلک کریں۔',
    eyedropperHint: 'تصویر کے بیک گراؤنڈ پر کسی بھی جگہ کلک کریں تاکہ وہی مخصوص رنگ ہٹ سکے۔',
    spotsCount: (n) => `${n} حصے صاف کیے گئے`,
    undoSpot: 'واپس',
    clearSpots: 'ری سیٹ',
    backdropChecker: 'چیکر',
    backdropDark: 'ڈارک',
    backdropGreen: 'گرین',
    backdropSplit: 'موازنہ',
    beforeLabel: 'اصل تصویر',
    afterLabel: 'ٹرانسپیرنٹ',
    downloadSingle: 'PNG محفوظ کریں',
    bgRemoved: 'ہٹایا گیا',
    queueTitle: 'امیجز کی فہرست',
    searchPlaceholder: 'فائل نام تلاش کریں...',
    filterAll: 'تمام',
    filterSpotEdited: 'اسپاٹ ایڈٹ شدہ',
    clearAll: 'سب صاف کریں',
    removeItem: 'ہٹائیں',
    exportModalTitle: 'ٹرانسپیرنٹ زپ فولڈر تیار ہو رہا ہے',
    exportProcessing: (done, total) => `${total} میں سے ${done} امیجز پراسیس ہو رہی ہیں`,
    exportCompleteTitle: 'زپ فولڈر تیار ہے',
    exportCompleteDesc: (count, folder, size) =>
      `${count} ٹرانسپیرنٹ PNG فائلیں "${folder}/" فولڈر میں محفوظ کر کے زپ بنا دی گئی (${size})۔`,
    downloadAgain: 'زپ دوبارہ ڈاؤن لوڈ کریں',
    close: 'بند کریں',
    brollStudioTitle: 'بی رول ہائی لائٹ اور دھبے اینیمیٹر',
    brollUploadImage: 'تصویر اپ لوڈ کریں',
    brollExportVideo: 'بی رول ویڈیو ریکارڈ کریں',
    brollRecording: (pct) => `ریکارڈنگ ${pct}%`,
    brollEmptyTitle: 'ہائی لائٹ اور دھبے اینیمیٹ کرنے کے لیے تصویر دیں',
    brollEmptySubtitle:
      'تصویر کے کسی حصے کے گرد لائن لگا کر ٹرانسپیرنٹ رنگ بھریں یا مختلف جگہوں پر کلک کر کے رنگ کے دھبے لگائیں، ٹائم لائن سیٹ کریں اور بی رول ویڈیو نکالیں۔',
    brollTrySample: 'یا فوری ٹیسٹ کے لیے سیمپل منتخب کریں:',
    brollToolRegion: 'لائن + رنگ',
    brollToolBlotch: 'کلک دھبے',
    brollToolBrush: 'مارکر',
    brollToolText: 'ٹیکسٹ لکھیں',
    brollToolSelect: 'منتخب / حرکت دیں',
    brollHintRegion: 'تصویر پر کسی حصے کے گرد لائن کھینچیں — چھوڑتے ہی اس میں ٹرانسپیرنٹ رنگ بھر جائے گا۔',
    brollHintBlotch: 'تصویر پر الگ الگ جگہ کلک کریں؛ ہر کلک پر رنگ کا دھبہ لگے گا اور ٹائم لائن پر خود ترتیب سے آجائے گا۔',
    brollHintBrush: 'تحریر یا راستے پر ڈریگ کر کے ٹرانسپیرنٹ ہائی لائٹر لائن لگائیں۔',
    brollHintText: 'تصویر پر جہاں چاہیں کلک کر کے ٹیکسٹ شامل کریں — یہ ٹائم لائن کے مطابق چلے گا۔',
    brollHintSelect: 'ٹائم لائن یا تصویر پر کسی مارک یا ٹیکسٹ کو منتخب کر کے رنگ، الفاظ یا جگہ تبدیل کریں۔',
    brollColorLabel: 'ہائی لائٹ رنگ',
    brollOpacity: 'شفافیت (Opacity)',
    brollBlotchSize: 'دھبے کا سائز',
    brollBlotchDesign: 'دھبے کا ڈیزائن',
    brollStyleRandom: 'رینڈم (مکس)',
    brollStyleWatercolor: 'واٹر کلر',
    brollStyleSplatter: 'انک اسپلیٹر',
    brollStyleDab: 'برش ڈیب',
    brollStyleBleed: 'انک بلیڈ',
    brollOutlineWidth: 'لائن کی موٹائی',
    brollShowOutline: 'اینیمیٹڈ بارڈر لائن دکھائیں',
    brollBlendMode: 'کلر بلینڈ',
    brollBlendMultiply: 'ملٹی پلائی (صاف)',
    brollBlendNormal: 'نارمل',
    brollTimelineSection: 'ٹائم لائن اور کیمرہ',
    brollAutoStagger: 'ہر کلک کو خودکار وقفے سے لگائیں',
    brollStaggerGap: 'دھبوں کے درمیان وقفہ',
    brollSceneDuration: 'ویڈیو کا دورانیہ',
    brollAspectLabel: 'ویڈیو فریم',
    brollKenBurns: 'ہلکا سینیما زوم',
    brollSelectedLayer: 'منتخب کردہ نشان',
    brollStartSec: 'شروع وقت',
    brollAnimSec: 'اینیمیشن رفتار',
    brollDeleteLayer: 'حذف کریں',
    brollUndoLast: 'واپس',
    brollClearMarks: 'سب صاف کریں',
    brollPlay: 'چلائیں',
    brollPause: 'روکیں',
    brollLoop: 'لوپ',
    brollTracksEmpty: 'ٹائم لائن پر کلپس بنانے کے لیے تصویر کے گرد لائن لگائیں یا دھبے کلک کریں۔',
    brollVideoReadyTitle: 'بی رول ویڈیو تیار ہے',
    brollVideoReadyDesc: (sec, size) => `آپ کی ${sec} سیکنڈ کی بی رول ویڈیو ریکارڈ ہو گئی ہے (${size})۔`,
    brollDownloadVideo: 'ویڈیو دوبارہ ڈاؤن لوڈ کریں',
    flowToolSelect: 'منتخب / ڈریگ',
    flowToolAddFrame: 'نیا فریم',
    flowToolConnect: 'ایرو جوڑیں',
    flowToolAddText: 'ٹیکسٹ لکھیں',
    flowConnectStep1: 'مرحلہ 1: کینوس پر پہلے امیج فریم پر کلک کریں۔',
    flowConnectStep2: 'مرحلہ 2: اب اگلے فریم پر کلک کریں تاکہ اینیمیٹڈ ایرو جڑ جائے۔',
    flowAddFrameHint: 'کینوس پر جہاں چاہیں کلک کر کے نیا امیج فریم شامل کریں۔',
    flowAddTextHint: 'کینوس پر کلک کر کے ٹائم لائن ٹیکسٹ لیئر شامل کریں۔',
    flowTabEdit: 'ایڈٹ',
    flowTabStyle: 'اسٹائل',
    flowTabBg: 'بیک گراؤنڈ',
    flowUploadFrameImg: 'فریم میں تصویر اپ لوڈ کریں',
    flowChangeFrameImg: 'فریم کی تصویر تبدیل کریں',
    flowRemoveFrameImg: 'تصویر ہٹائیں (آئیکن رکھیں)',
    flowFrameCaption: 'فریم کے نیچے نام / کیپشن',
    flowFrameShape: 'فریم کی شکل',
    flowFrameSize: 'فریم کا سائز',
    flowArrowStyleLabel: 'ایرو لائن اسٹائل',
    flowCurveBend: 'ایرو کا جھکاؤ (Curve)',
    flowTextLayerTitle: 'ٹائم لائن ٹیکسٹ لیئر',
    flowTextContent: 'ٹیکسٹ لکھیں',
    flowTextAnimLabel: 'ٹیکسٹ اینیمیشن',
    flowFontSize: 'فونٹ سائز',
    flowTextColor: 'ٹیکسٹ کا رنگ',
    flowTextBgBox: 'بیک گراؤنڈ باکس',
    flowEmptyInspect: 'کسی بھی امیج فریم، ایرو یا ٹیکسٹ پر کلک کریں تاکہ اسے کسٹمائز کیا جا سکے۔',
    flowVisualTheme: 'مکمل ڈیزائن تھیم',
    flowAllShapes: 'تمام فریمز کی شکل بدلیں',
    flowAllArrows: 'تمام ایروز کا اسٹائل بدلیں',
    flowBgModeTitle: 'ویڈیو کا بیک گراؤنڈ منتخب کریں',
    flowBgTransparent: 'بیک گراؤنڈ ریموو کریں (ٹرانسپیرنٹ WebM)',
    flowBgChroma: 'گرین اسکرین (Chroma #00FF00)',
    flowBgSolid: 'سنگل کسٹم رنگ',
    flowBgGradient: 'گریڈینٹ بیک گراؤنڈ',
    flowBgImage: 'اپنی تصویر بیک گراؤنڈ لگائیں',
    flowBgTransparentNote: 'یہ ویڈیو ٹرانسپیرنٹ الفا بیک گراؤنڈ (WebM) میں ایکسپورٹ ہوگی جسے کسی بھی ویڈیو پر اوورلے کیا جا سکتا ہے۔',
    flowUploadBgImg: 'بیک گراؤنڈ تصویر اپ لوڈ کریں',
    flowTemplatesBtn: 'ٹیمپلیٹس',
    flowTemplatesTitle: 'ڈایاگرام بی رول ٹیمپلیٹ منتخب کریں',
    flowTemplatesSubtitle: '2، 3، 4، 5، 6 یا 8 امیجز والی کوئی بھی ٹیمپلیٹ چنیں — ہر فریم، ایرو اور ٹیکسٹ مکمل ایڈیٹیبل ہے۔',
    flowFilterCustom: 'خالی کسٹم',
    flowFilterCount: (n) => `${n} امیجز`,
    flowFrameCountLabel: 'امیجز',
    flowBorderWidth: 'فریم بارڈر کی موٹائی',
    flowArrowThickness: 'ایرو لائن کی موٹائی',
    flowArrowReverse: 'ایرو کی سمت الٹیں',
    flowTextBgColor: 'باکس رنگ',
    t3dUploadImage: 'تصویر اپ لوڈ کریں',
    t3dUploadVideo: 'ویڈیو اپ لوڈ کریں',
    t3dAddLayer: 'نیا 3D ٹیکسٹ',
    t3dExportPng: 'PNG محفوظ کریں',
    t3dExportVideo: '1080p ویڈیو بنائیں',
    t3dTab3D: '3D اور موڑ',
    t3dTabFonts: 'فونٹ اور رنگ',
    t3dTabMotion: 'ٹائم لائن',
    t3dNoSelection: 'کینوس یا ٹائم لائن پر کسی 3D ٹیکسٹ پر کلک کریں تاکہ اس کا موڑ، زاویہ، فونٹ یا رنگ بدلا جا سکے۔',
    t3dScenePresets: '3D روڈ اور ڈرون پری سیٹس',
    t3dCurveBend: 'سڑک کا موڑ (Curve)',
    t3dPitch: 'زمین پر جھکاؤ (Pitch)',
    t3dYaw: 'سائیڈ زاویہ (Yaw)',
    t3dRoll: 'سمت گھماؤ (Roll)',
    t3dExtrude: '3D موٹائی (Depth)',
    t3dPerspective: 'پرسپیکٹیو گہرائی',
    t3dSpacing: 'فاصلہ',
    t3dShadow: 'زمینی سایہ (Shadow)',
    t3dFontFamily: 'فونٹ اسٹائل منتخب کریں',
    t3dColorStyles: 'کلر اور میٹیلک اسٹائلز',
    t3dFaceColor: 'سامنے کا رنگ',
    t3dGradient: 'گریڈینٹ',
    t3dGradient2: 'دوسرا رنگ',
    t3dSideColor: '3D سائیڈ',
    t3dOutlineColor: 'بارڈر رنگ',
    t3dGlowColor: 'گلو رنگ',
    t3dNeonGlow: 'نیون گلو چمک',
    t3dAnimRoad: 'روڈ سوئپ',
    t3dAnimRise: 'زمین سے اُبھار',
    t3dMotionDrift: 'چلتی ویڈیو کے ساتھ حرکت',
    t3dMotionDriftHint: 'چلتی سڑک یا ڈرون ویڈیو کے ساتھ میچ کرنے کے لیے 3D ٹیکسٹ کو آہستہ سے حرکت دیں۔',
    frTemplatesBtn: 'ٹیمپلیٹس',
    frTemplatesTitle: 'اینیمیٹڈ اسکرین فریم ٹیمپلیٹ منتخب کریں',
    frTemplatesSubtitle: 'ہر فریم کی وڈتھ، ہائٹ، لینتھ، امیج یا ویڈیو، زوم اور ٹرانسپیرنٹ بیک گراؤنڈ مکمل کسٹمائز کریں۔',
    frBlankTemplate: 'خالی کسٹم اسکرین',
    frBlankTemplateDesc: 'خالی ٹرانسپیرنٹ اسکرین سے شروع کریں اور اپنی مرضی کے فریمز شامل کریں۔',
    frAddFrame: 'نیا فریم',
    frBgTransparentShort: 'ٹرانسپیرنٹ',
    frBgColorShort: 'کلر بیک گراؤنڈ',
    frExportVideo: 'ویڈیو ایکسپورٹ',
    frTabSize: 'فریم اور سائز',
    frTabMedia: 'ویڈیو اور زوم',
    frTabMotion: 'ٹرانزیشن و BG',
    frNoSelection: 'کینوس یا ٹائم لائن پر کسی فریم پر کلک کریں تاکہ اس کا سائز، ویڈیو زوم یا ٹرانزیشن بدلا جا سکے۔',
    frQuickSizes: 'فوری فریم سائز',
    frWidth: 'فریم کی چوڑائی (Width)',
    frHeight: 'فریم کی اونچائی (Height)',
    frLength: 'اسکرین پر دورانیہ (Length)',
    frFrameStyle: 'فریم اسٹائل',
    frRadius: 'گول کنارے',
    frBorder: 'بارڈر',
    frBorderColor: 'بارڈر رنگ',
    frShadow: 'سایہ',
    frRotation: 'جھکاؤ (Rotate)',
    frCaptionToggle: 'فریم کے اندر ٹائٹل دکھائیں',
    frMediaSource: 'فریم میں امیج یا ویڈیو لگائیں',
    frMediaFit: 'آٹو فل اور فٹ موڈ',
    frFitAutoFill: 'آٹو فل',
    frFitInside: 'مکمل فٹ',
    frFitStretch: 'اسٹریچ',
    frZoomLevel: 'مینوئل زوم ان / آؤٹ',
    frZoomOutBtn: 'زوم آؤٹ',
    frZoomInBtn: 'زوم ان',
    frZoomMotion: 'فریم کے اندر اینیمیٹڈ زوم',
    frMotionStatic: 'ساکن',
    frMotionZoomIn: 'آہستہ زوم ان',
    frMotionZoomOut: 'آہستہ زوم آؤٹ',
    frMotionCustom: 'کسٹم شروع→آخر',
    frFocalPan: 'ویڈیو کا حصہ منتخب کریں (Pan)',
    frVideoControls: 'ویڈیو پلے بیک سیٹنگز',
    frVideoOffset: 'شروع کا وقت (Trim)',
    frVideoSpeed: 'ویڈیو رفتار',
    frVideoLoop: 'فریم میں ویڈیو لوپ کریں',
    frTransitionIn: 'فریم آنے کا ٹرانزیشن',
    frTransLeft: 'بائیں سائیڈ سے',
    frTransRight: 'دائیں سائیڈ سے',
    frTransTop: 'اوپر سے نیچے',
    frTransBottom: 'نیچے سے اوپر',
    frTransSlowFade: 'آہستہ سلو ریویل',
    frTransSlowWipe: 'سلو پردہ وائپ',
    frTransZoom: 'زوم پاپ',
    frAnimInDur: 'ٹرانزیشن کی نرمی / رفتار',
    frTransitionOut: 'فریم جانے کا ٹرانزیشن',
    frAddText: 'ٹیکسٹ لکھیں',
    frModeMoveFrame: 'فریم حرکت دیں',
    frModeAdjustMedia: 'تصویر/ویڈیو سیٹ کریں',
    frDropMediaHint: 'کسی بھی فریم کو منتخب کر کے اس میں اپنی تصویر یا ویڈیو ڈراپ یا امپورٹ کریں۔',
    frFlipH: 'اُلٹ (دائیں/بائیں)',
    frFlipV: 'اُلٹ (اوپر/نیچے)',
    frTextInspectorTitle: 'کسٹم ٹیکسٹ لیئر',
    frTextBgOpacity: 'باکس شفافیت',
    frSelectFrameBarHint: 'فریم منتخب کر کے امیج یا ویڈیو لگائیں:',
  },
};
