import {
  Baby, BookOpen, Briefcase, Car, Clapperboard, Coffee, Dumbbell, Ellipsis, Fuel, Gift, GraduationCap, HeartPulse, House,
  Laptop, PawPrint, Plane, Receipt, Repeat, Shirt, ShoppingBag, ShoppingCart, Smartphone, TrendingUp, Utensils, Wallet, Zap,
  type LucideIcon,
} from 'lucide-react'
import type { Category, IconKey } from '../../types'

export const ICONS: Record<IconKey, LucideIcon> = {
  utensils: Utensils, cart: ShoppingCart, car: Car, bag: ShoppingBag, home: House, receipt: Receipt, film: Clapperboard,
  heart: HeartPulse, plane: Plane, grad: GraduationCap, repeat: Repeat, dots: Ellipsis, briefcase: Briefcase, laptop: Laptop,
  trending: TrendingUp, gift: Gift, wallet: Wallet, coffee: Coffee, dumbbell: Dumbbell, paw: PawPrint, baby: Baby, fuel: Fuel,
  phone: Smartphone, zap: Zap, shirt: Shirt, book: BookOpen,
}

export function CategoryIcon({ category, size = 40 }: { category?: Category; size?: number }) {
  const Icon = ICONS[category?.icon ?? 'dots'] ?? Ellipsis
  const color = category?.color ?? '#94a3b8'
  return (
    <span className="grid place-items-center rounded-xl shrink-0" style={{ width: size, height: size, background: `${color}22`, color }}>
      <Icon size={Math.round(size * 0.48)} strokeWidth={2} />
    </span>
  )
}
