import {
  ArrowLeftRight,
  Boxes,
  FlaskConical,
  LayoutDashboard,
  type LucideIcon,
  Shirt,
  ShoppingCart,
  UserCog,
  Users,
} from "lucide-react";

export interface NavigationItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

// `area` is what a role must be allowed to open before the item is shown.
export const mainNavigation = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard, area: "dashboard" },
  { title: "Orders", href: "/orders", icon: ShoppingCart, area: "orders" },
  { title: "Products", href: "/products", icon: Shirt, area: "products" },
  { title: "Customers", href: "/customers", icon: Users, area: "customers" },
  { title: "Stock", href: "/stock", icon: Boxes, area: "stock" },
  {
    title: "Transfers",
    href: "/transfers",
    icon: ArrowLeftRight,
    area: "transfers",
  },
  { title: "Users", href: "/users", icon: UserCog, area: "users" },
] as const satisfies (NavigationItem & { area: string })[];

export type NavigationArea = (typeof mainNavigation)[number]["area"];

export const developerNavigation: NavigationItem[] = [
  { title: "Sandbox", href: "/sandbox", icon: FlaskConical },
];
