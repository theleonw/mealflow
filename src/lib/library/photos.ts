import type { PhotoCredit } from "../recipes";
// Recipe photos from Wikimedia Commons: [image URL, author, license, file page].
// Every picture is CC0, public domain, CC BY or CC BY-SA, and the recipe shows its credit.
export type Photo = [string, PhotoCredit["author"], PhotoCredit["license"], PhotoCredit["page"]];
export const photos: Record<string, Photo> = {};
