import {
  Briefcase,
  Home,
  ShieldAlert,
  ShoppingCart,
  Users,
  Scale,
  MapPin,
  Heart,
  Building2,
  Receipt,
  type LucideIcon,
} from 'lucide-react';

export interface Category {
  id: string;
  key: string;
  en: string;
  ne: string;
  icon: LucideIcon;
}

export const CATEGORIES: Category[] = [
  { id: 'labour', key: 'labour', en: 'Labour Rights', ne: 'श्रम अधिकार', icon: Briefcase },
  { id: 'property', key: 'property', en: 'Property & Land', ne: 'सम्पत्ति र भूमि', icon: Home },
  { id: 'criminal', key: 'criminal', en: 'Criminal Law', ne: 'फौजदारी कानून', icon: ShieldAlert },
  { id: 'consumer', key: 'consumer', en: 'Consumer Rights', ne: 'उपभोक्ता अधिकार', icon: ShoppingCart },
  { id: 'women', key: 'women', en: "Women & Children Rights", ne: 'महिला तथा बालबालिका अधिकार', icon: Users },
  { id: 'constitution', key: 'constitution', en: 'Constitutional Rights', ne: 'संवैधानिक अधिकार', icon: Scale },
  { id: 'government', key: 'government', en: 'Government Procedures', ne: 'सरकारी प्रक्रियाहरू', icon: MapPin },
  { id: 'family', key: 'family', en: 'Family Law', ne: 'पारिवारिक कानून', icon: Heart },
  { id: 'business', key: 'business', en: 'Business Law', ne: 'व्यवसाय कानून', icon: Building2 },
  { id: 'tax', key: 'tax', en: 'Tax Law', ne: 'कर कानून', icon: Receipt },
];
