import { BgMode, Layer, TemplateId } from '../types/studio';
import { createLayer } from './studioMath';

export interface TemplateBgConfig {
  canvasW: number;
  canvasH: number;
  presetValue: string;
  bgMode: BgMode;
  bgTransparent?: boolean;
  bgSolid?: string;
  bgAngle?: number;
  bgC1: string;
  bgC2: string;
  bgC3: string;
  bgUseC3: boolean;
}

export interface TemplateBuildResult extends TemplateBgConfig {
  layers: Layer[];
  nextId: number;
  toastKey: string;
}

export const GRADIENT_PRESETS: { titleKey: string; angle: number; c1: string; c2: string; c3: string }[] = [
  { titleKey: 'gradNight', angle: 135, c1: '#0f0c29', c2: '#302b63', c3: '#0e7490' },
  { titleKey: 'gradRoyalGold', angle: 135, c1: '#1c1917', c2: '#451a03', c3: '#b45309' },
  { titleKey: 'gradWarmSunset', angle: 135, c1: '#4c1d95', c2: '#be185d', c3: '#f97316' },
  { titleKey: 'gradEmerald', angle: 135, c1: '#022c22', c2: '#065f46', c3: '#10b981' },
  { titleKey: 'gradCharcoal', angle: 135, c1: '#09090b', c2: '#27272a', c3: '#52525b' },
  { titleKey: 'gradMint', angle: 135, c1: '#ecfdf5', c2: '#d1fae5', c3: '#9ee6cf' },
  { titleKey: 'gradCalmSea', angle: 135, c1: '#0f172a', c2: '#0369a1', c3: '#38bdf8' },
  { titleKey: 'gradSoftPeach', angle: 135, c1: '#fff1f2', c2: '#fecdd3', c3: '#fed7aa' },
  { titleKey: 'gradRoyalPurple', angle: 135, c1: '#1e1b4b', c2: '#581c87', c3: '#a855f7' },
  { titleKey: 'gradClassicIvory', angle: 135, c1: '#fafaf9', c2: '#e7e5e4', c3: '#d6d3d1' },
];

export function buildTemplate(kind: TemplateId, qrDataUrl?: string): TemplateBuildResult {
  let seq = 1;
  const mk = (type: Layer['type'], overrides: Partial<Layer>) =>
    createLayer(`layer_${seq++}`, type, overrides);

  const qrFallback =
    qrDataUrl ||
    'data:image/svg+xml,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><rect x="10" y="10" width="26" height="26" fill="#0f172a"/><rect x="64" y="10" width="26" height="26" fill="#0f172a"/><rect x="10" y="64" width="26" height="26" fill="#0f172a"/><rect x="46" y="46" width="12" height="12" fill="#0f172a"/><rect x="66" y="66" width="20" height="20" fill="#0f172a"/></svg>`
      );

  if (kind === 'business-card') {
    return {
      canvasW: 720,
      canvasH: 400,
      presetValue: '1280x720',
      bgMode: 'linear',
      bgAngle: 125,
      bgC1: '#0f172a',
      bgC2: '#1e293b',
      bgC3: '#0f766e',
      bgUseC3: true,
      layers: [
        mk('geo-shape', { name: 'إطار خارجي', geoType: 'rect', fillColor: 'transparent', borderColor: '#5eead4', borderWidth: 2, x: 24, y: 24, width: 672, height: 352, shadowEnabled: false }),
        mk('geo-shape', { name: 'شكل زخرفي', geoType: 'circle', fillColor: '#2dd4bf', borderWidth: 0, x: -70, y: -70, width: 230, height: 230, opacity: 18, shadowEnabled: false }),
        mk('icon', { name: 'أيقونة شعار', iconClass: 'fa-solid fa-crown', textColor: '#5eead4', fontSize: 38, x: 590, y: 60, width: 70, height: 70 }),
        mk('text', { name: 'الاسم الكامل', text: 'عبدالله المخلافي', x: 260, y: 72, width: 320, height: 55, fontSize: 30, fontWeight: '800', textAlign: 'right', floatingText: true, textColor: '#ffffff', textShadowEnabled: false }),
        mk('text', { name: 'المسمى الوظيفي', text: 'مصمم جرافيك وهويات بصرية', x: 260, y: 125, width: 320, height: 40, fontSize: 16, fontWeight: '600', textAlign: 'right', floatingText: true, textColor: '#5eead4', textShadowEnabled: false }),
        mk('divider', { name: 'فاصل', x: 300, y: 175, width: 340, height: 10, dividerStyle: 'glow', glowColor: '#5eead4', shadowEnabled: true, glowIntensity: 55 }),
        mk('text', { name: 'بيانات التواصل', text: '050 000 0000  |  info@example.com\nالرياض، المملكة العربية السعودية', x: 240, y: 215, width: 410, height: 85, fontSize: 15, fontWeight: '500', lineHeight: 2, textAlign: 'right', floatingText: true, textColor: '#e2e8f0', textShadowEnabled: false }),
        mk('image', { name: 'QR التواصل', src: qrFallback, x: 56, y: 238, width: 104, height: 104, borderRadius: 12, borderWidth: 3, borderColor: '#ffffff', glassCard: false, glossEnabled: false, shadowEnabled: true, shadowBlur: 18 }),
      ],
      nextId: seq,
      toastKey: 'tplBusinessCard',
    };
  }

  if (kind === 'cv') {
    return {
      canvasW: 636,
      canvasH: 900,
      presetValue: '794x1123',
      bgMode: 'solid',
      bgSolid: '#f8fafc',
      bgC1: '#f8fafc',
      bgC2: '#e2e8f0',
      bgC3: '#cbd5e1',
      bgUseC3: false,
      layers: [
        mk('geo-shape', { name: 'العمود الجانبي', geoType: 'rect', fillColor: '#0f172a', borderWidth: 0, x: 420, y: 0, width: 216, height: 900, shadowEnabled: false }),
        mk('card', { name: 'الصورة الشخصية', x: 463, y: 42, width: 130, height: 130, shape: 'circle', borderRadius: 999, borderWidth: 3, borderColor: '#22d3ee', glassCard: true, glassBlur: 10, glowColor: '#22d3ee', glowIntensity: 35, shadowBlur: 22 }),
        mk('text', { name: 'معلومات التواصل', text: 'التواصل\n\n050 000 0000\nname@email.com\nالرياض - السعودية', x: 435, y: 205, width: 185, height: 160, fontSize: 13, fontWeight: '600', lineHeight: 1.7, textAlign: 'right', floatingText: true, textColor: '#e2e8f0', textShadowEnabled: false }),
        mk('divider', { name: 'فاصل جانبي', x: 445, y: 385, width: 165, height: 8, dividerStyle: 'glow', glowColor: '#22d3ee', shadowEnabled: true, glowIntensity: 45 }),
        mk('text', { name: 'المهارات', text: 'المهارات\n\n• تصميم الجرافيك\n• UI / UX Design\n• إدارة المشاريع\n• تحليل البيانات', x: 435, y: 415, width: 185, height: 190, fontSize: 13, fontWeight: '600', lineHeight: 1.85, textAlign: 'right', floatingText: true, textColor: '#cbd5e1', textShadowEnabled: false }),
        mk('text', { name: 'الاسم الكامل', text: 'أحمد محمد العتيبي', x: 30, y: 46, width: 365, height: 55, fontSize: 28, fontWeight: '800', textAlign: 'right', floatingText: true, textColor: '#0f172a', textShadowEnabled: false }),
        mk('text', { name: 'المسمى الوظيفي', text: 'مصمم منتجات رقمية وهويات بصرية', x: 30, y: 100, width: 365, height: 36, fontSize: 15, fontWeight: '700', textAlign: 'right', floatingText: true, textColor: '#0891b2', textShadowEnabled: false }),
        mk('divider', { name: 'فاصل رئيسي', x: 30, y: 152, width: 365, height: 8, dividerStyle: 'solid', borderColor: '#cbd5e1', shadowEnabled: false }),
        mk('text', { name: 'نبذة شخصية', text: 'نبذة عني\nمصمم شغوف بخبرة تزيد عن 5 سنوات في ابتكار تجارب مستخدم سهلة وجذابة وبناء هويات بصرية متكاملة للشركات والمنصات الرقمية.', x: 30, y: 180, width: 365, height: 120, fontSize: 13, fontWeight: '500', lineHeight: 1.8, textAlign: 'right', floatingText: true, textColor: '#334155', textShadowEnabled: false }),
        mk('text', { name: 'الخبرات العملية', text: 'الخبرات العملية\n\nمصمم أول — شركة الإبداع الرقمي\n2023 - حتى الآن\nقيادة فريق التصميم وتطوير أنظمة التصميم للمنصات.\n\nمصمم جرافيك — استوديو الرؤية\n2020 - 2023\nتصميم الهويات التجارية والمطبوعات الإعلانية.', x: 30, y: 330, width: 365, height: 270, fontSize: 13, fontWeight: '500', lineHeight: 1.8, textAlign: 'right', floatingText: true, textColor: '#1e293b', textShadowEnabled: false }),
        mk('text', { name: 'التعليم', text: 'التعليم والشهادات\n\nبكالوريوس تصميم جرافيك — جامعة الملك سعود\n2016 - 2020', x: 30, y: 630, width: 365, height: 120, fontSize: 13, fontWeight: '600', lineHeight: 1.8, textAlign: 'right', floatingText: true, textColor: '#1e293b', textShadowEnabled: false }),
      ],
      nextId: seq,
      toastKey: 'tplCv',
    };
  }

  if (kind === 'certificate') {
    return {
      canvasW: 860,
      canvasH: 608,
      presetValue: '1123x794',
      bgMode: 'linear',
      bgAngle: 135,
      bgC1: '#0f172a',
      bgC2: '#1e1b4b',
      bgC3: '#0f172a',
      bgUseC3: true,
      layers: [
        mk('geo-shape', { name: 'إطار ذهبي خارجي', geoType: 'rect', fillColor: 'transparent', borderColor: '#f59e0b', borderWidth: 4, x: 24, y: 24, width: 812, height: 560, shadowEnabled: true, glowColor: '#fbbf24', glowIntensity: 25, shadowBlur: 24 }),
        mk('geo-shape', { name: 'إطار داخلي', geoType: 'rect', fillColor: 'transparent', borderColor: '#fde68a', borderWidth: 1, x: 38, y: 38, width: 784, height: 532, shadowEnabled: false }),
        mk('icon', { name: 'وسام الشهادة', iconClass: 'fa-solid fa-award', textColor: '#fbbf24', fontSize: 64, x: 390, y: 66, width: 80, height: 80 }),
        mk('text', { name: 'عنوان الشهادة', text: 'شهادة شكر وتقدير', x: 180, y: 158, width: 500, height: 70, fontSize: 44, fontWeight: '800', floatingText: true, textColor: '#fde68a', textShadowEnabled: true, textShadowStrength: 16 }),
        mk('text', { name: 'مقدمة', text: 'تتشرف إدارة الأكاديمية بمنح هذه الشهادة إلى', x: 180, y: 238, width: 500, height: 40, fontSize: 18, fontWeight: '500', floatingText: true, textColor: '#e2e8f0', textShadowEnabled: false }),
        mk('text', { name: 'اسم المكرم', text: 'الاسم الكامل للمُكرَّم', x: 150, y: 288, width: 560, height: 65, fontSize: 36, fontWeight: '800', floatingText: true, textColor: '#ffffff', textShadowEnabled: true, textShadowStrength: 14 }),
        mk('divider', { name: 'فاصل ذهبي', x: 255, y: 362, width: 350, height: 10, dividerStyle: 'glow', glowColor: '#fbbf24', shadowEnabled: true, glowIntensity: 60 }),
        mk('text', { name: 'نص التقدير', text: 'وذلك تقديراً لجهوده المتميزة ومشاركته الفاعلة وإنجازاته المشرفة\nمتمنين له دوام التوفيق والنجاح.', x: 130, y: 386, width: 600, height: 80, fontSize: 17, fontWeight: '400', lineHeight: 1.8, floatingText: true, textColor: '#cbd5e1', textShadowEnabled: false }),
        mk('text', { name: 'التوقيع والتاريخ', text: 'المدير العام: _______________          التاريخ: 2026 / 12 / 24', x: 120, y: 492, width: 620, height: 46, fontSize: 15, fontWeight: '700', floatingText: true, textColor: '#fde68a', textShadowEnabled: false }),
      ],
      nextId: seq,
      toastKey: 'tplCertificate',
    };
  }

  if (kind === 'invitation') {
    return {
      canvasW: 636,
      canvasH: 900,
      presetValue: '794x1123',
      bgMode: 'radial',
      bgC1: '#3b0764',
      bgC2: '#1e1b4b',
      bgC3: '#09090b',
      bgUseC3: true,
      layers: [
        mk('geo-shape', { name: 'إطار دعوة', geoType: 'rect', fillColor: 'transparent', borderColor: '#f5d0fe', borderWidth: 2, x: 38, y: 38, width: 560, height: 824, shadowEnabled: true, glowColor: '#e879f9', glowIntensity: 30, shadowBlur: 28 }),
        mk('geo-shape', { name: 'معيّن زخرفي', geoType: 'diamond', fillColor: 'transparent', borderColor: '#fbbf24', borderWidth: 2, x: 268, y: 80, width: 100, height: 100, shadowEnabled: false }),
        mk('icon', { name: 'قلب', iconClass: 'fa-solid fa-heart', textColor: '#f472b6', fontSize: 34, x: 283, y: 95, width: 70, height: 70 }),
        mk('text', { name: 'نوع الدعوة', text: 'دعوة خاصة', x: 118, y: 210, width: 400, height: 60, fontSize: 38, fontWeight: '800', floatingText: true, textColor: '#fde68a', textShadowEnabled: true, textShadowStrength: 16 }),
        mk('text', { name: 'نص الدعوة', text: 'يسرنا ويشرفنا دعوتكم لحضور\nحفل الزواج / التخرج / الفعالية', x: 88, y: 295, width: 460, height: 95, fontSize: 22, fontWeight: '600', lineHeight: 1.8, floatingText: true, textColor: '#ffffff', textShadowEnabled: false }),
        mk('divider', { name: 'فاصل', x: 168, y: 420, width: 300, height: 10, dividerStyle: 'glow', glowColor: '#f472b6', shadowEnabled: true, glowIntensity: 60 }),
        mk('text', { name: 'التفاصيل', text: 'يوم الخميس  |  الموافق 24 ديسمبر 2026\nالساعة 8:00 مساءً\nقاعة الماسة للاحتفالات — الرياض', x: 88, y: 460, width: 460, height: 130, fontSize: 19, fontWeight: '600', lineHeight: 2, floatingText: true, textColor: '#f5d0fe', textShadowEnabled: false }),
        mk('image', { name: 'QR الموقع', src: qrFallback, x: 258, y: 635, width: 120, height: 120, borderRadius: 14, borderWidth: 3, borderColor: '#fde68a', glassCard: false, glossEnabled: false, shadowEnabled: true, shadowBlur: 18 }),
        mk('text', { name: 'ختام', text: 'حضوركم يسعدنا ويزيد حفلنا بهجة', x: 118, y: 775, width: 400, height: 48, fontSize: 16, fontWeight: '600', floatingText: true, textColor: '#fde68a', textShadowEnabled: false }),
      ],
      nextId: seq,
      toastKey: 'tplInvitation',
    };
  }

  if (kind === 'greeting') {
    return {
      canvasW: 620,
      canvasH: 620,
      presetValue: '1080x1080',
      bgMode: 'radial',
      bgC1: '#065f46',
      bgC2: '#064e3b',
      bgC3: '#022c22',
      bgUseC3: true,
      layers: [
        mk('geo-shape', { name: 'إطار خارجي', geoType: 'rect', fillColor: 'transparent', borderColor: '#fbbf24', borderWidth: 3, x: 26, y: 26, width: 568, height: 568, shadowEnabled: true, glowColor: '#fbbf24', glowIntensity: 25, shadowBlur: 24 }),
        mk('geo-shape', { name: 'نجمة زخرفية', geoType: 'star', fillColor: '#fde68a', borderWidth: 0, x: 265, y: 80, width: 90, height: 90, shadowEnabled: true, glowColor: '#fbbf24', glowIntensity: 65, shadowBlur: 28 }),
        mk('text', { name: 'عنوان التهنئة', text: 'مبارك عليكم\nعيد الفطر السعيد', x: 80, y: 200, width: 460, height: 130, fontSize: 40, fontWeight: '800', lineHeight: 1.4, floatingText: true, textColor: '#fde68a', textShadowEnabled: true, textShadowStrength: 18 }),
        mk('divider', { name: 'فاصل', x: 180, y: 355, width: 260, height: 10, dividerStyle: 'glow', glowColor: '#fbbf24', shadowEnabled: true, glowIntensity: 60 }),
        mk('text', { name: 'رسالة التهنئة', text: 'تقبل الله منا ومنكم صالح الأعمال\nوكل عام وأنتم بخير وصحة وسعادة', x: 80, y: 390, width: 460, height: 100, fontSize: 20, fontWeight: '600', lineHeight: 1.9, floatingText: true, textColor: '#ecfdf5', textShadowEnabled: false }),
        mk('text', { name: 'المرسل', text: 'مع أطيب التحيات — اسمك أو اسم العائلة', x: 80, y: 520, width: 460, height: 42, fontSize: 15, fontWeight: '700', floatingText: true, textColor: '#6ee7b7', textShadowEnabled: false }),
      ],
      nextId: seq,
      toastKey: 'tplGreeting',
    };
  }

  if (kind === 'cafe-menu') {
    return {
      canvasW: 636,
      canvasH: 900,
      presetValue: '794x1123',
      bgMode: 'linear',
      bgAngle: 155,
      bgC1: '#1c120c',
      bgC2: '#3b2416',
      bgC3: '#1c120c',
      bgUseC3: true,
      layers: [
        mk('icon', { name: 'أيقونة قهوة', iconClass: 'fa-solid fa-mug-hot', textColor: '#fbbf24', fontSize: 52, x: 278, y: 36, width: 80, height: 80 }),
        mk('text', { name: 'اسم الكافيه', text: 'مقهى رشفة\nقائمة المشروبات والحلويات', x: 68, y: 112, width: 500, height: 95, fontSize: 32, fontWeight: '800', floatingText: true, textColor: '#fef3c7', textShadowEnabled: true, textShadowStrength: 16 }),
        mk('divider', { name: 'فاصل علوي', x: 118, y: 218, width: 400, height: 10, dividerStyle: 'glow', glowColor: '#f59e0b', shadowEnabled: true, glowIntensity: 65 }),
        mk('text', { name: 'قسم المشروبات', text: 'القهوة المختصة', x: 68, y: 244, width: 500, height: 40, fontSize: 22, fontWeight: '800', floatingText: true, textColor: '#fbbf24', textShadowEnabled: false }),
        mk('menu-item', { name: 'مشروب 1', x: 68, y: 298, width: 500, height: 92, borderRadius: 18, glassCard: true, glassBlur: 12, borderWidth: 1, borderColor: 'rgba(251,191,36,0.28)', menuTitle: 'سبانش لاتيه بارد / ساخن', menuDesc: 'إسبريسو فاخر مع حليب مبخر ولمسة حليب مكثف محلى', menuPrice: '22 ر.س', menuPriceColor: '#fbbf24', glowIntensity: 18, shadowBlur: 20 }),
        mk('menu-item', { name: 'مشروب 2', x: 68, y: 408, width: 500, height: 92, borderRadius: 18, glassCard: true, glassBlur: 12, borderWidth: 1, borderColor: 'rgba(251,191,36,0.28)', menuTitle: 'قهوة V60 مقطرة', menuDesc: 'محصول إثيوبي مختص بإيحاءات الفواكه والشوكولاتة', menuPrice: '24 ر.س', menuPriceColor: '#fbbf24', glowIntensity: 18, shadowBlur: 20 }),
        mk('menu-item', { name: 'مشروب 3', x: 68, y: 518, width: 500, height: 92, borderRadius: 18, glassCard: true, glassBlur: 12, borderWidth: 1, borderColor: 'rgba(251,191,36,0.28)', menuTitle: 'كورتادو كلاسيك', menuDesc: 'توازن مثالي بين جرعتين إسبريسو ورغوة الحليب المخملية', menuPrice: '18 ر.س', menuPriceColor: '#fbbf24', glowIntensity: 18, shadowBlur: 20 }),
        mk('menu-item', { name: 'حلى', x: 68, y: 628, width: 500, height: 92, borderRadius: 18, glassCard: true, glassBlur: 12, borderWidth: 1, borderColor: 'rgba(251,191,36,0.28)', menuTitle: 'سان سباستيان تشيزكيك', menuDesc: 'يقدم دافئاً مع صوص الشوكولاتة البلجيكية الفاخرة', menuPrice: '30 ر.س', menuPriceColor: '#fbbf24', glowIntensity: 18, shadowBlur: 20 }),
        mk('text', { name: 'ساعات العمل', text: 'مفتوح يومياً من 7:00 صباحاً حتى 12:00 منتصف الليل', x: 68, y: 785, width: 500, height: 48, fontSize: 15, fontWeight: '600', floatingText: true, textColor: '#fde68a', textShadowEnabled: false }),
      ],
      nextId: seq,
      toastKey: 'tplCafeMenu',
    };
  }

  if (kind === 'product-card') {
    return {
      canvasW: 620,
      canvasH: 620,
      presetValue: '1080x1080',
      bgMode: 'linear',
      bgAngle: 140,
      bgC1: '#0f172a',
      bgC2: '#1e293b',
      bgC3: '#0891b2',
      bgUseC3: true,
      layers: [
        mk('text', { name: 'شارة منتج', text: 'الأكثر مبيعاً', x: 440, y: 36, width: 140, height: 40, fontSize: 14, fontWeight: '800', floatingText: false, textBgColor: '#10b981', textBgOpacity: 95, borderRadius: 999, textShadowEnabled: false, shadowEnabled: true, glowColor: '#10b981', glowIntensity: 45, shadowBlur: 20 }),
        mk('card', { name: 'صورة المنتج', x: 110, y: 78, width: 400, height: 290, borderRadius: 28, glassCard: true, glassBlur: 18, borderWidth: 2, borderColor: 'rgba(255,255,255,0.28)', glowColor: '#22d3ee', glowIntensity: 48, shadowBlur: 44 }),
        mk('text', { name: 'اسم المنتج', text: 'ساعة ذكية ألترا برو', x: 60, y: 396, width: 500, height: 50, fontSize: 30, fontWeight: '800', floatingText: true, textColor: '#ffffff', textShadowEnabled: true, textShadowStrength: 14 }),
        mk('text', { name: 'المميزات', text: 'مقاومة للماء  •  بطارية 14 يوماً  •  شاشة AMOLED عالية الوضوح', x: 60, y: 448, width: 500, height: 40, fontSize: 15, fontWeight: '500', floatingText: true, textColor: '#cbd5e1', textShadowEnabled: false }),
        mk('text', { name: 'السعر', text: '299 ر.س', x: 350, y: 515, width: 210, height: 58, fontSize: 30, fontWeight: '800', floatingText: false, textBgColor: '#06b6d4', textBgOpacity: 25, borderRadius: 16, textColor: '#67e8f9', textShadowEnabled: false }),
        mk('text', { name: 'زر الطلب', text: 'اطلب الآن عبر واتساب', x: 60, y: 515, width: 260, height: 58, fontSize: 17, fontWeight: '800', floatingText: false, textBgColor: '#22c55e', textBgOpacity: 95, borderRadius: 16, textColor: '#ffffff', textShadowEnabled: false, shadowEnabled: true, glowColor: '#22c55e', glowIntensity: 45, shadowBlur: 22 }),
      ],
      nextId: seq,
      toastKey: 'tplProductCard',
    };
  }

  if (kind === 'cover') {
    return {
      canvasW: 636,
      canvasH: 900,
      presetValue: '794x1123',
      bgMode: 'linear',
      bgAngle: 155,
      bgC1: '#020617',
      bgC2: '#1e1b4b',
      bgC3: '#0f766e',
      bgUseC3: true,
      layers: [
        mk('geo-shape', { name: 'شكل هندسي علوي', geoType: 'hexagon', fillColor: '#2dd4bf', borderWidth: 0, x: 420, y: -60, width: 280, height: 280, opacity: 22, shadowEnabled: false }),
        mk('geo-shape', { name: 'إطار الغلاف', geoType: 'rect', fillColor: 'transparent', borderColor: '#5eead4', borderWidth: 2, x: 36, y: 36, width: 564, height: 828, shadowEnabled: false }),
        mk('text', { name: 'التصنيف', text: 'التقرير السنوي  |  2026', x: 118, y: 120, width: 400, height: 42, fontSize: 17, fontWeight: '700', floatingText: true, textColor: '#5eead4', textShadowEnabled: false }),
        mk('text', { name: 'عنوان الغلاف', text: 'استراتيجية النمو\nوالابتكار الرقمي', x: 68, y: 185, width: 500, height: 150, fontSize: 44, fontWeight: '800', lineHeight: 1.35, floatingText: true, textColor: '#ffffff', textShadowEnabled: true, textShadowStrength: 18 }),
        mk('divider', { name: 'فاصل الغلاف', x: 168, y: 360, width: 300, height: 12, dividerStyle: 'glow', glowColor: '#2dd4bf', shadowEnabled: true, glowIntensity: 70 }),
        mk('card', { name: 'صورة الغلاف', x: 98, y: 410, width: 440, height: 250, borderRadius: 26, glassCard: true, glassBlur: 18, borderWidth: 2, borderColor: 'rgba(94,234,212,0.35)', glowColor: '#2dd4bf', glowIntensity: 40, shadowBlur: 38 }),
        mk('text', { name: 'المؤلف / الجهة', text: 'إعداد: قسم التطوير الإبداعي', x: 88, y: 745, width: 460, height: 46, fontSize: 19, fontWeight: '700', floatingText: true, textColor: '#e2e8f0', textShadowEnabled: false }),
        mk('text', { name: 'الإصدار', text: 'الإصدار الأول  •  ديسمبر 2026', x: 88, y: 795, width: 460, height: 36, fontSize: 14, fontWeight: '500', floatingText: true, textColor: '#94a3b8', textShadowEnabled: false }),
      ],
      nextId: seq,
      toastKey: 'tplCover',
    };
  }

  if (kind === 'menu') {
    return {
      canvasW: 636,
      canvasH: 900,
      presetValue: '794x1123',
      bgMode: 'linear',
      bgC1: '#0b081d',
      bgC2: '#1e1640',
      bgC3: '#083344',
      bgUseC3: true,
      layers: [
        mk('text', { name: 'عنوان المنيو', text: 'مطعم ليالي زجاج\nقائمة الطعام', x: 68, y: 42, width: 500, height: 110, fontSize: 36, fontWeight: '800', floatingText: true, textColor: '#ffffff', textShadowEnabled: true, textShadowStrength: 18 }),
        mk('divider', { name: 'فاصل علوي', x: 118, y: 162, width: 400, height: 12, dividerStyle: 'glow', glowColor: '#22d3ee', shadowEnabled: true, glowIntensity: 70 }),
        mk('text', { name: 'قسم الأطباق', text: 'الأطباق الرئيسية', x: 68, y: 190, width: 500, height: 46, fontSize: 22, fontWeight: '800', floatingText: true, textColor: '#fbbf24', textShadowEnabled: false }),
        mk('menu-item', { name: 'صنف 1', x: 68, y: 250, width: 500, height: 96, borderRadius: 18, glassCard: true, glassBlur: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', menuTitle: 'مشويات مشكلة فاخرة', menuDesc: 'تشكيلة كباب وأوصال وشيش طاووق مع خبز طازج وصلصة الثوم', menuPrice: '68 ر.س', menuPriceColor: '#22d3ee', glowIntensity: 18, shadowBlur: 20 }),
        mk('menu-item', { name: 'صنف 2', x: 68, y: 366, width: 500, height: 96, borderRadius: 18, glassCard: true, glassBlur: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', menuTitle: 'سلمون مشوي بالليمون', menuDesc: 'فيليه سلمون نرويجي يقدم مع خضار سوتيه وبطاطا مهروسة', menuPrice: '74 ر.س', menuPriceColor: '#22d3ee', glowIntensity: 18, shadowBlur: 20 }),
        mk('menu-item', { name: 'صنف 3', x: 68, y: 482, width: 500, height: 96, borderRadius: 18, glassCard: true, glassBlur: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', menuTitle: 'باستا ترافل كريمية', menuDesc: 'مكرونة فطريات برية مع كريمة غنية وجبن البارميزان المعتق', menuPrice: '52 ر.س', menuPriceColor: '#22d3ee', glowIntensity: 18, shadowBlur: 20 }),
        mk('divider', { name: 'فاصل سفلي', x: 118, y: 610, width: 400, height: 12, dividerStyle: 'solid', borderColor: 'rgba(255,255,255,0.25)', shadowEnabled: false }),
        mk('text', { name: 'معلومات التواصل', text: 'الرياض - طريق الملك فهد  |  للحجز: 0500000000', x: 68, y: 780, width: 380, height: 50, fontSize: 14, fontWeight: '600', floatingText: true, textColor: '#cbd5e1', textShadowEnabled: false }),
        mk('image', { name: 'QR المنيو', src: qrFallback, x: 470, y: 740, width: 100, height: 100, borderRadius: 14, borderWidth: 3, borderColor: '#ffffff', glassCard: false, glossEnabled: false, shadowEnabled: true, shadowBlur: 16 }),
      ],
      nextId: seq,
      toastKey: 'tplMenu',
    };
  }

  return {
    canvasW: 636,
    canvasH: 900,
    presetValue: '794x1123',
    bgMode: 'linear',
    bgC1: '#090717',
    bgC2: '#312e81',
    bgC3: '#0891b2',
    bgUseC3: true,
    layers: [
      mk('text', { name: 'شارة عرض', text: 'عرض خاص', x: 253, y: 48, width: 130, height: 42, fontSize: 15, fontWeight: '800', floatingText: false, textBgColor: '#ec4899', textBgOpacity: 95, borderRadius: 999, textShadowEnabled: false, shadowEnabled: true, glowColor: '#ec4899', glowIntensity: 55, shadowBlur: 22 }),
      mk('text', { name: 'عنوان البروشور', text: 'ارتقِ بعلامتك التجارية\nبتصميم عصري ومبتكر', x: 58, y: 110, width: 520, height: 110, fontSize: 34, fontWeight: '800', floatingText: true, textColor: '#ffffff', textShadowEnabled: true, textShadowStrength: 18 }),
      mk('card', { name: 'صورة العرض الرئيسية', x: 68, y: 245, width: 500, height: 270, borderRadius: 28, glassCard: true, glassBlur: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.28)', glowColor: '#22d3ee', glowIntensity: 48, shadowBlur: 44 }),
      mk('text', { name: 'وصف البروشور', text: 'نقدم حلولاً إبداعية متكاملة في التصميم والهوية البصرية والتسويق الرقمي، لمساعدة مشروعك على التميز والوصول إلى جمهورك بأسلوب احترافي لا يُنسى.', x: 68, y: 550, width: 500, height: 130, fontSize: 18, fontWeight: '400', lineHeight: 1.8, floatingText: true, textColor: '#e2e8f0', textShadowEnabled: false }),
      mk('divider', { name: 'فاصل', x: 118, y: 710, width: 400, height: 12, dividerStyle: 'glow', glowColor: '#a855f7', shadowEnabled: true, glowIntensity: 65 }),
      mk('text', { name: 'تواصل معنا', text: 'تواصل معنا اليوم  |  www.example.com  |  0500000000', x: 58, y: 755, width: 520, height: 60, fontSize: 16, fontWeight: '700', floatingText: true, textColor: '#67e8f9', textShadowEnabled: false }),
    ],
    nextId: seq,
    toastKey: 'tplBrochure',
  };
}
