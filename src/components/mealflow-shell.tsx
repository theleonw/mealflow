import { Link, useLocation } from "@tanstack/react-router";
import {
  Home,
  ChefHat,
  CalendarDays,
  ScanLine,
  Refrigerator,
  ShoppingBasket,
  Wallet,
  ChartNoAxesCombined,
  UtensilsCrossed,
  Compass,
  UserRound,
  Leaf,
  Bell,
  Sparkles,
  Menu,
  Moon,
  Sun,
  X,
  PlayCircle,
  Crown,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import { useMealFlow } from "./mealflow-provider";
import { IntroVideo } from "./intro-video";
import { isPremium } from "@/lib/premium";
import { isDark, setDark as saveDark, replayIntro } from "@/lib/appearance";
import type { ReactNode } from "react";

export const navigation = [
  { name: "Home", path: "/", icon: Home, group: "Today" },
  { name: "Tracker", path: "/tracker", icon: ChartNoAxesCombined, group: "Today" },
  { name: "Meal Planner", path: "/meal-planner", icon: CalendarDays, group: "Plan" },
  { name: "Meal Prep", path: "/meal-prep", icon: UtensilsCrossed, group: "Plan" },
  { name: "Grocery List", path: "/grocery-list", icon: ShoppingBasket, group: "Plan" },
  { name: "Pantry", path: "/pantry", icon: Refrigerator, group: "Plan" },
  { name: "Budget", path: "/budget", icon: Wallet, group: "Plan" },
  { name: "AI Chef", path: "/ai-chef", icon: ChefHat, group: "Cook & discover" },
  { name: "Food Scanner", path: "/food-scanner", icon: ScanLine, group: "Cook & discover" },
  { name: "Discover", path: "/discover", icon: Compass, group: "Cook & discover" },
  { name: "Notifications", path: "/notifications", icon: Bell, group: "You" },
  { name: "Profile", path: "/profile", icon: UserRound, group: "You" },
] as const;
const groups = ["Today", "Plan", "Cook & discover", "You"] as const;
/** Pages that draw their own full screen, without the menu. */
const bare = ["/login", "/onboarding", "/premium", "/reset-password"];

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" className="brand" onClick={onClick}>
      <span className="brand-icon">
        <Leaf size={19} />
      </span>
      <span>
        mealflow<span className="text-fresh">.</span>
      </span>
    </Link>
  );
}

export function MealFlowShell({ children }: { children: ReactNode }) {
  const path = useLocation().pathname;
  const { user } = useMealFlow();
  const [menu, setMenu] = useState(false),
    [dark, setDark] = useState(false),
    [intro, setIntro] = useState(0);
  useEffect(() => setDark(isDark()), []);
  useEffect(() => setMenu(false), [path]);
  const title = navigation.find((n) => n.path === path)?.name || "MealFlow";
  const plan = user ? (isPremium(user) ? "Premium" : "Free plan") : "Guest";
  const initial = user?.email?.slice(0, 1).toUpperCase() || "M";
  const toggleDark = () => {
    saveDark(!dark);
    setDark(!dark);
  };
  const close = () => setMenu(false);

  const nav = (
    <nav className="nav-groups" aria-label="Sections">
      {groups.map((g) => (
        <div key={g} className="nav-group">
          <div className="nav-label">{g}</div>
          {navigation
            .filter((n) => n.group === g)
            .map((n) => (
              <Link
                key={n.path}
                to={n.path}
                className={`nav-item ${path === n.path ? "active" : ""}`}
                onClick={close}
              >
                <span className="nav-icon">
                  <n.icon />
                </span>
                <span>{n.name}</span>
                {n.name === "AI Chef" && <Sparkles className="ml-auto text-fresh" />}
              </Link>
            ))}
        </div>
      ))}
    </nav>
  );
  const account = (
    <Link to="/profile" className="nav-account" onClick={close}>
      <span className="nav-avatar">{initial}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold truncate">
          {user ? (user.email ?? "Your account") : "Welcome, food lover"}
        </span>
        <span className="block subtle text-xs">{plan}</span>
      </span>
      <ChevronRight size={16} className="text-muted-foreground" />
    </Link>
  );
  const premium = (
    <Link to="/premium" className="nav-premium" onClick={close}>
      <Crown size={18} />
      <span className="flex-1">
        <strong className="block text-sm">MealFlow Premium</strong>
        <span className="text-xs opacity-80">Plans for the whole family</span>
      </span>
      <ChevronRight size={16} />
    </Link>
  );

  if (bare.includes(path))
    return (
      <>
        {children}
        <IntroVideo key={intro} />
      </>
    );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="px-2">
          <Brand />
        </div>
        {nav}
        <div className="mt-auto pt-6 grid gap-3">
          {premium}
          {account}
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Open menu"
              aria-expanded={menu}
              onClick={() => setMenu(true)}
            >
              <Menu />
            </Button>
            <span className="topbar-title">{title}</span>
            <span className="topbar-brand">
              <Brand />
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              title={dark ? "Light appearance" : "Dark appearance"}
              aria-label="Change appearance"
              onClick={toggleDark}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              asChild
              title="Notifications"
              className="topbar-bell"
            >
              <Link to="/notifications" aria-label="Notifications">
                <Bell />
              </Link>
            </Button>
            <Link to="/profile" className="nav-avatar ml-1" aria-label="Profile">
              {initial}
            </Link>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="drawer [&>button]:hidden">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">All MealFlow sections</SheetDescription>
          <div className="drawer-head">
            <Brand onClick={close} />
            <button type="button" className="drawer-close" aria-label="Close menu" onClick={close}>
              <X size={20} />
            </button>
          </div>
          {account}
          <div className="drawer-scroll">{nav}</div>
          <div className="drawer-foot">
            {premium}
            <div className="flex gap-2">
              <button type="button" className="drawer-chip" onClick={toggleDark}>
                {dark ? <Sun size={16} /> : <Moon size={16} />}
                {dark ? "Light mode" : "Dark mode"}
              </button>
              <button
                type="button"
                className="drawer-chip"
                onClick={() => {
                  close();
                  replayIntro();
                  setIntro((i) => i + 1);
                }}
              >
                <PlayCircle size={16} />
                Watch intro
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      <IntroVideo key={intro} />
    </div>
  );
}
