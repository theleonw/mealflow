import type { User } from "@supabase/supabase-js";
import type { WeightEntry } from "./check-in";

export type Member = { id: string; name: string; allergies: string[] };

type Meta = { household?: Member[]; weight_log?: WeightEntry[] };

export function householdOf(user: User | null | undefined): Member[] {
  const list = (user?.user_metadata as Meta | undefined)?.household;
  return Array.isArray(list) ? list.slice(0, 8) : [];
}

export function weightLogOf(user: User | null | undefined): WeightEntry[] {
  const list = (user?.user_metadata as Meta | undefined)?.weight_log;
  return Array.isArray(list)
    ? list.filter((e) => e && typeof e.kg === "number" && typeof e.date === "string")
    : [];
}

/** The account owner's allergies plus every household member's: all are strict exclusions. */
export function combinedAllergies(own: string[] | null | undefined, members: Member[]) {
  return [
    ...new Set(
      [...(own ?? []), ...members.flatMap((m) => m.allergies)]
        .map((a) => a.toLowerCase().trim())
        .filter(Boolean),
    ),
  ];
}

// Kept short: user_metadata travels inside the session token.
export function upsertWeight(log: WeightEntry[], entry: WeightEntry, keep = 60) {
  return [...log.filter((e) => e.date !== entry.date), entry]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-keep);
}
