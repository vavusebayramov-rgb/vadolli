import {
  Car, Scissors, Pill, ShoppingBasket, Shirt, UtensilsCrossed, Store, type LucideIcon,
} from 'lucide-react';

/** Backend kateqoriya ikon açarları (Material adları) → veb ikonları. Flutter eyni açarları Icons.* ilə xəritələyir. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  restaurant: UtensilsCrossed,
  content_cut: Scissors,
  local_pharmacy: Pill,
  shopping_basket: ShoppingBasket,
  checkroom: Shirt,
  directions_car: Car,
};

export function CategoryIcon({ icon, ...rest }: { icon?: string } & React.SVGProps<SVGSVGElement>) {
  const Cmp = (icon && CATEGORY_ICONS[icon]) || Store;
  return <Cmp aria-hidden {...(rest as object)} />;
}

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--brand-500)" />
      <path d="M32 12c-8.3 0-15 6.5-15 14.6C17 37.5 32 52 32 52s15-14.5 15-25.4C47 18.5 40.3 12 32 12Z" fill="#fff" />
      <path d="m25.5 24 6.5 13 6.5-13" fill="none" stroke="var(--brand-500)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
