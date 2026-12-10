import {
  Bot,
  Compass,
  FileText,
  Globe,
  Layout,
  Mail,
  Megaphone,
  MessageCircle,
  MousePointerClick,
  Palette,
  PenTool,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Target,
} from 'lucide-react';

const ICON_MAP = {
  Layout,
  ShoppingBag,
  Search,
  Share2,
  Target,
  Megaphone,
  PenTool,
  Compass,
  FileText,
  ShieldCheck,
  MousePointerClick,
  Globe,
  MessageCircle,
  Smartphone,
  Bot,
  Mail,
  Palette,
  SlidersHorizontal,
};

export function ServiceIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] || Globe;
  return <Icon className={className} aria-hidden="true" />;
}
