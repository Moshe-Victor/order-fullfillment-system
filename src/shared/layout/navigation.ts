import {
  ArrowLeftRight,
  Boxes,
  FlaskConical,
  LayoutDashboard,
  type LucideIcon,
  Shirt,
  ShoppingCart,
  Users,
} from "lucide-react";

export interface NavigationItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

export const mainNavigation: NavigationItem[] = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard },
  { title: "Orders", href: "/orders", icon: ShoppingCart },
  { title: "Products", href: "/products", icon: Shirt },
  { title: "Customers", href: "/customers", icon: Users },
  { title: "Stock", href: "/stock", icon: Boxes },
  { title: "Transfers", href: "/transfers", icon: ArrowLeftRight },
];

export const developerNavigation: NavigationItem[] = [
  { title: "Sandbox", href: "/sandbox", icon: FlaskConical },
];
