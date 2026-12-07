import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  CreditCard,
  Coins,
  ImageIcon,
  LayoutDashboard,
  Mail,
  Receipt,
  Settings,
  Users,
  Layers,
} from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const ADMIN_NAV: { section: string; items: AdminNavItem[] }[] = [
  {
    section: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    section: "User management",
    items: [{ href: "/admin/users", label: "All users", icon: Users }],
  },
  {
    section: "Plans & subscriptions",
    items: [
      { href: "/admin/plans", label: "Plans", icon: Layers },
      { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
      { href: "/admin/payments", label: "Payments", icon: Receipt },
      { href: "/admin/credits", label: "Credits", icon: Coins },
    ],
  },
  {
    section: "Platform",
    items: [
      { href: "/admin/content", label: "Content", icon: ImageIcon },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/contacts", label: "Contacts", icon: Mail },
      { href: "/admin/activity", label: "Activity logs", icon: Activity },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];
