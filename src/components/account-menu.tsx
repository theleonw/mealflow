import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Crown, LogIn, LogOut, Settings, Timer, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { isPremium } from "@/lib/premium";
import { useMealFlow } from "./mealflow-provider";
import { t } from "@/lib/i18n";

/** The avatar in the top bar: profile, settings and the session in one menu. */
export function AccountMenu({ initial }: { initial: string }) {
  const { user } = useMealFlow();
  const navigate = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="nav-avatar ml-1" aria-label={t("Account menu")}>
        {initial}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="account-menu">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-sm font-semibold truncate">
            {user ? (user.email ?? t("Your account")) : t("Welcome, food lover")}
          </span>
          <span className="block subtle text-xs">
            {user ? (isPremium(user) ? t("Premium") : t("Free plan")) : t("Not signed in")}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings" className="account-menu-settings">
            <span className="account-menu-icon">
              <Settings size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block text-sm">{t("Settings")}</strong>
              <span className="block subtle text-xs">
                {t("Subscription, sound, theme, privacy and help")}
              </span>
            </span>
            <ChevronRight size={16} className="text-muted-foreground" />
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserRound size={16} />
            {t("Profile and goals")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/meal-prep">
            <Timer size={16} />
            {t("Cooking timer")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/premium">
            <Crown size={16} />
            {t("MealFlow Premium")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {user ? (
          <DropdownMenuItem
            onSelect={() => {
              void supabase.auth.signOut();
              void navigate({ to: "/" });
            }}
          >
            <LogOut size={16} />
            {t("Sign out")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link to="/login">
              <LogIn size={16} />
              {t("Sign in")}
            </Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
