import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Calendar,
  CalendarClock,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Settings,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { normalizePanelPathname } from "./panel-routes";

export type DashboardNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
};

export type DashboardNavGroup = {
  id: string;
  label: string;
  items: DashboardNavItem[];
};

export const DASHBOARD_NAV_GROUPS: DashboardNavGroup[] = [
  {
    id: "workspace",
    label: "WORKSPACE",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/appointments", label: "Appointments", icon: Calendar },
      { href: "/patients", label: "Patients", icon: Users },
      {
        href: "/prescriptions",
        label: "Prescriptions",
        icon: FileText,
      },
    ],
  },
  {
    id: "management",
    label: "MANAGEMENT",
    items: [
      {
        href: "/schedule",
        label: "Schedule & Availability",
        icon: CalendarClock,
      },
      { href: "/earnings", label: "Earnings", icon: Wallet },
      {
        href: "/notifications",
        label: "Notifications",
        icon: Bell,
        badge: 3,
      },
    ],
  },
  {
    id: "account",
    label: "ACCOUNT",
    items: [
      { href: "/profile", label: "My Profile", icon: UserRound },
      { href: "/settings", label: "Settings", icon: Settings },
      {
        href: "/help",
        label: "Help & Support",
        icon: HelpCircle,
      },
    ],
  },
];

export type DashboardCrumb = {
  label: string;
  href?: string;
};

export function getDashboardNavMeta(pathname: string): {
  breadcrumb: DashboardCrumb[];
  pageTitle: string;
} {
  const path = normalizePanelPathname(pathname);

  if (path === "/") {
    return {
      breadcrumb: [{ label: "Workspace" }, { label: "Overview" }],
      pageTitle: "Overview",
    };
  }

  const segments = path.replace(/^\//, "").split("/").filter(Boolean);

  if (segments[0] === "appointments") {
    if (segments[1]) {
      return {
        breadcrumb: [
          { label: "Workspace", href: "/" },
          { label: "Appointments", href: "/appointments" },
          { label: "Details" },
        ],
        pageTitle: "Appointment Details",
      };
    }
    return {
      breadcrumb: [{ label: "Workspace" }, { label: "Appointments" }],
      pageTitle: "Appointments",
    };
  }

  if (segments[0] === "patients") {
    if (segments[1]) {
      return {
        breadcrumb: [
          { label: "Workspace", href: "/" },
          { label: "Patients", href: "/patients" },
          { label: "Profile" },
        ],
        pageTitle: "Patient Profile",
      };
    }
    return {
      breadcrumb: [{ label: "Workspace" }, { label: "Patients" }],
      pageTitle: "Patients",
    };
  }

  const titles: Record<string, string> = {
    prescriptions: "Prescriptions",
    schedule: "Schedule & Availability",
    earnings: "Earnings & Payments",
    notifications: "Notifications",
    profile: "My Profile",
    settings: "Settings",
    help: "Help & Support",
  };

  const key = segments[0] ?? "";
  const pageTitle = titles[key] ?? "Dashboard";

  return {
    breadcrumb: [{ label: "Workspace" }, { label: pageTitle }],
    pageTitle,
  };
}