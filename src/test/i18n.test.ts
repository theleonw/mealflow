import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { es } from "@/lib/i18n/es";
import { setLang, t } from "@/lib/i18n";
import { recipes } from "@/lib/recipes";
import { commonAllergens } from "@/lib/nutrition-plan";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return /(^|\/)(ui|generated|test|i18n)$/.test(path) ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

/** Every literal passed to t("...") or tk("...") in the app. */
function wrappedTexts() {
  const found = new Map<string, string>();
  const pattern = /\btk?\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
  for (const file of sourceFiles("src")) {
    for (const m of readFileSync(file, "utf8").matchAll(pattern)) {
      const raw = m[1]!;
      const text = raw.startsWith("'")
        ? JSON.parse(`"${raw.slice(1, -1).replace(/\\'/g, "'").replace(/"/g, '\\"')}"`)
        : JSON.parse(raw);
      if (!found.has(text)) found.set(text, file);
    }
  }
  return found;
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("Spanish translation", () => {
  afterEach(() => setLang("en", false));

  it("has a Spanish version of every text shown in the app", () => {
    const missing = [...wrappedTexts()].filter(([text]) => !(text in es));
    expect(missing.map(([text, file]) => `${file}: ${text}`)).toEqual([]);
  });

  it("translates every recipe and allergen", () => {
    const texts = new Set<string>(commonAllergens);
    for (const r of recipes) {
      texts.add(r.title);
      texts.add(r.tag);
      r.ingredients.forEach((x) => texts.add(x));
      r.steps.forEach((x) => texts.add(x));
    }
    expect([...texts].filter((x) => !(x in es))).toEqual([]);
  });

  it("keeps the same {placeholders} in both languages", () => {
    const broken = Object.entries(es).filter(
      ([en, sp]) => placeholders(en).join() !== placeholders(sp).join(),
    );
    expect(broken).toEqual([]);
  });

  it("switches language and fills placeholders", () => {
    expect(t("Settings")).toBe("Settings");
    setLang("es", false);
    expect(t("Settings")).toBe("Configuración");
    expect(t("{n} items", { n: 3 })).toBe("3 productos");
    expect(t("A text that has no translation")).toBe("A text that has no translation");
  });
});
