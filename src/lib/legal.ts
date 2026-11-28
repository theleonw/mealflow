// Fill these in before publishing: the stores show them, and the privacy policy needs a real
// contact. Until then the pages fall back to the support address listed in the store.
export const LEGAL_OWNER = "Alejandro León";
export const LEGAL_CONTACT_EMAIL = "prometi2008u@gmail.com";
export const LEGAL_UPDATED = "28 de noviembre de 2026";

export function contactText(): string {
  return LEGAL_CONTACT_EMAIL
    ? LEGAL_CONTACT_EMAIL
    : "el correo de soporte que aparece en la ficha de MealFlow en App Store o Google Play";
}
