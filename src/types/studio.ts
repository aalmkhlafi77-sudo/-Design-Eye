export type LayerType =
  | 'card'
  | 'image'
  | 'text'
  | 'menu-item'
  | 'divider'
  | 'icon'
  | 'geo-shape';

export type ShapeMask = 'rect' | 'circle' | 'oval' | 'hexagon' | 'diamond';

export type GeoShapeType =
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'star'
  | 'heart'
  | 'arrow';

export type BgMode = 'solid' | 'linear' | 'radial';

export type TabId =
  | 'tab-layers'
  | 'tab-elements'
  | 'tab-frame'
  | 'tab-filters'
  | 'tab-bg'
  | 'tab-text';

export type Language = 'ar' | 'en' | 'tr';

export type AlignMode = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';

export type TemplateCategory = 'all' | 'business' | 'events' | 'marketing';

export type TemplateId =
  | 'business-card'
  | 'cv'
  | 'certificate'
  | 'cover'
  | 'invitation'
  | 'greeting'
  | 'menu'
  | 'cafe-menu'
  | 'product-card'
  | 'brochure';

export type RetouchMode = 'smooth' | 'brighten' | 'heal';

export type BgRemoveBrushMode = 'keep' | 'erase' | 'pick';

export interface Layer {
  id: string;
  type: LayerType;
  name: string;
  groupId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotateZ: number;
  rotateX: number;
  rotateY: number;
  perspective: number;
  opacity: number;
  blendMode: string;
  shape: ShapeMask;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  glassCard: boolean;
  glassBlur: number;
  glossEnabled: boolean;
  glossOpacity: number;
  shadowEnabled: boolean;
  shadowIntensity: number;
  glowIntensity: number;
  glowColor: string;
  shadowBlur: number;
  shadowSpread: number;
  offsetX: number;
  offsetY: number;
  // Image properties
  src?: string;
  objectFit?: 'cover' | 'contain';
  objPosX?: number;
  objPosY?: number;
  brightness: number;
  contrast: number;
  saturate: number;
  filterBlur: number;
  grayscale: number;
  sepia: number;
  hueRotate: number;
  // Text properties
  text?: string;
  fontFamily: string;
  fontWeight: string;
  fontSize: number;
  textColor: string;
  textGradient?: boolean;
  textGradC1?: string;
  textGradC2?: string;
  textCurved?: boolean;
  textCurve?: number;
  textCurveRadius?: number;
  letterSpacing: number;
  lineHeight: number;
  textAlign: 'left' | 'center' | 'right';
  floatingText: boolean;
  textBgColor: string;
  textBgOpacity: number;
  textShadowEnabled: boolean;
  textShadowStrength: number;
  // Menu item properties
  menuTitle?: string;
  menuDesc?: string;
  menuPrice?: string;
  menuPriceColor?: string;
  // Divider properties
  dividerStyle?: 'solid' | 'glow';
  // Icon properties
  iconClass?: string;
  // Geometric shape properties
  geoType?: GeoShapeType;
  fillColor?: string;
  // Flags
  visible: boolean;
  locked: boolean;
}

export interface PageSnapshot {
  layers: Layer[];
  bgMode: BgMode;
  bgTransparent: boolean;
  bgSolid: string;
  bgAngle: number;
  bgC1: string;
  bgC2: string;
  bgC3: string;
  bgUseC3: boolean;
  bgNoise: number;
}

export interface StudioState {
  layers: Layer[];
  selectedId: string | null;
  nextId: number;
  canvasW: number;
  canvasH: number;
  bgMode: BgMode;
  bgTransparent: boolean;
  bgSolid: string;
  bgAngle: number;
  bgC1: string;
  bgC2: string;
  bgC3: string;
  bgUseC3: boolean;
  bgNoise: number;
  pages: PageSnapshot[];
  activePageIdx: number;
}

export interface CustomCanvasPreset {
  id: string;
  name: string;
  width: number;
  height: number;
}

export interface SavedProjectRecord {
  id: string;
  name: string;
  updatedAt: number;
  canvasW: number;
  canvasH: number;
  pagesCount: number;
  thumbnail?: string;
  state: StudioState;
}

export interface ToastMessage {
  id: number;
  text: string;
}
