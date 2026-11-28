import { fitsDiet, hasAllergen, type Recipe } from "./recipes";

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Five recipes for Home: safe for the allergies, right for the diet, with a photo, new each day. */
export function dailyPicks(
  all: Recipe[],
  allergies: string[],
  diet: string | null | undefined,
  day: string,
  n = 5,
) {
  const safe = all.filter((r) => !r.custom && !hasAllergen(r, allergies) && fitsDiet(r, diet));
  const pool = safe.some((r) => r.credit)
    ? safe.filter((r) => r.credit || r.image.startsWith("/"))
    : safe;
  const ranked = [...pool].sort((a, b) => hash(day + a.id) - hash(day + b.id));
  // One per section first, so the five feel varied.
  const out: Recipe[] = [];
  const seen = new Set<string>();
  for (const r of ranked) {
    if (out.length >= n) break;
    const s = r.section ?? "";
    if (!seen.has(s)) {
      seen.add(s);
      out.push(r);
    }
  }
  for (const r of ranked) if (out.length < n && !out.includes(r)) out.push(r);
  return out;
}
