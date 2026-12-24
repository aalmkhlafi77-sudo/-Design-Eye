import React from 'react';
import {
  Award,
  Bolt,
  Check,
  Clock,
  Coffee,
  Crown,
  Flame,
  Globe,
  Heart,
  Instagram,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sandwich,
  Star,
  Tag,
  Truck,
  Utensils,
} from 'lucide-react';

export interface IconLibraryEntry {
  key: string;
  color: string;
  label: { ar: string; en: string; tr: string };
}

export const ICON_LIBRARY: IconLibraryEntry[] = [
  { key: 'fa-utensils', color: '#fbbf24', label: { ar: 'مطعم', en: 'Restaurant', tr: 'Restoran' } },
  { key: 'fa-mug-hot', color: '#f59e0b', label: { ar: 'قهوة', en: 'Coffee', tr: 'Kahve' } },
  { key: 'fa-burger', color: '#fb923c', label: { ar: 'برجر', en: 'Burger', tr: 'Burger' } },
  { key: 'fa-fire', color: '#ef4444', label: { ar: 'حار', en: 'Spicy', tr: 'Acı' } },
  { key: 'fa-leaf', color: '#22c55e', label: { ar: 'نباتي', en: 'Vegan', tr: 'Vegan' } },
  { key: 'fa-phone', color: '#22d3ee', label: { ar: 'هاتف', en: 'Phone', tr: 'Telefon' } },
  { key: 'fa-brands fa-whatsapp', color: '#22c55e', label: { ar: 'واتساب', en: 'WhatsApp', tr: 'WhatsApp' } },
  { key: 'fa-location-dot', color: '#f43f5e', label: { ar: 'الموقع', en: 'Location', tr: 'Konum' } },
  { key: 'fa-brands fa-instagram', color: '#e879f9', label: { ar: 'إنستغرام', en: 'Instagram', tr: 'Instagram' } },
  { key: 'fa-globe', color: '#38bdf8', label: { ar: 'موقع إلكتروني', en: 'Website', tr: 'Web Sitesi' } },
  { key: 'fa-star', color: '#facc15', label: { ar: 'الأكثر مبيعاً', en: 'Bestseller', tr: 'Çok Satan' } },
  { key: 'fa-heart', color: '#fb7185', label: { ar: 'مفضل', en: 'Favorite', tr: 'Favori' } },
  { key: 'fa-crown', color: '#fbbf24', label: { ar: 'VIP', en: 'VIP', tr: 'VIP' } },
  { key: 'fa-award', color: '#c084fc', label: { ar: 'جودة', en: 'Quality', tr: 'Kalite' } },
  { key: 'fa-clock', color: '#94a3b8', label: { ar: 'أوقات العمل', en: 'Hours', tr: 'Saatler' } },
  { key: 'fa-tag', color: '#f472b6', label: { ar: 'عرض', en: 'Offer', tr: 'Teklif' } },
  { key: 'fa-bolt', color: '#facc15', label: { ar: 'سريع', en: 'Fast', tr: 'Hızlı' } },
  { key: 'fa-truck-fast', color: '#34d399', label: { ar: 'توصيل', en: 'Delivery', tr: 'Teslimat' } },
  { key: 'fa-check', color: '#22c55e', label: { ar: 'صح', en: 'Check', tr: 'Onay' } },
  { key: 'fa-envelope', color: '#60a5fa', label: { ar: 'بريد', en: 'Email', tr: 'E-posta' } },
];

interface IconGlyphProps {
  iconClass?: string;
  color?: string;
  size?: number;
  shadow?: string;
}

export const IconGlyph: React.FC<IconGlyphProps> = ({
  iconClass = 'fa-star',
  color = '#ffffff',
  size = 44,
  shadow,
}) => {
  const style: React.CSSProperties = {
    color,
    width: size,
    height: size,
    filter: shadow ? `drop-shadow(${shadow})` : undefined,
  };
  const norm = iconClass.toLowerCase();
  if (norm.includes('utensils')) return <Utensils style={style} strokeWidth={2} />;
  if (norm.includes('mug-hot') || norm.includes('coffee')) return <Coffee style={style} strokeWidth={2} />;
  if (norm.includes('burger')) return <Sandwich style={style} strokeWidth={2} />;
  if (norm.includes('fire')) return <Flame style={style} strokeWidth={2} />;
  if (norm.includes('leaf')) return <Leaf style={style} strokeWidth={2} />;
  if (norm.includes('phone')) return <Phone style={style} strokeWidth={2} />;
  if (norm.includes('whatsapp')) return <MessageCircle style={style} strokeWidth={2} />;
  if (norm.includes('location-dot')) return <MapPin style={style} strokeWidth={2} />;
  if (norm.includes('instagram')) return <Instagram style={style} strokeWidth={2} />;
  if (norm.includes('globe')) return <Globe style={style} strokeWidth={2} />;
  if (norm.includes('heart')) return <Heart style={style} strokeWidth={2} fill={color} />;
  if (norm.includes('crown')) return <Crown style={style} strokeWidth={2} />;
  if (norm.includes('award')) return <Award style={style} strokeWidth={2} />;
  if (norm.includes('clock')) return <Clock style={style} strokeWidth={2} />;
  if (norm.includes('tag')) return <Tag style={style} strokeWidth={2} />;
  if (norm.includes('bolt')) return <Bolt style={style} strokeWidth={2} />;
  if (norm.includes('truck')) return <Truck style={style} strokeWidth={2} />;
  if (norm.includes('check')) return <Check style={style} strokeWidth={2.6} />;
  if (norm.includes('envelope')) return <Mail style={style} strokeWidth={2} />;
  return <Star style={style} strokeWidth={2} fill={color} />;
};
