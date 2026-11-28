import { recipes, hasAllergen, type Recipe } from './recipes';

export { recipes, type Recipe };
export function safeRecipes(allergies: string[], list: Recipe[] = recipes) { return list.filter(r => !hasAllergen(r, allergies)); }
export function groceryTotal(items: {quantity:number;price:number}[]) { return items.reduce((n,i)=>n+i.quantity*i.price,0); }
export function nutritionTotal(items:{calories:number;servings:number}[]) { return items.reduce((n,i)=>n+i.calories*i.servings,0); }
export function expiryStatus(date: string | null, today: string) { if (!date) return 'No expiry date'; const days = Math.round((Date.parse(date)-Date.parse(today))/86400000); return days < 0 ? 'Expired' : days <= 3 ? 'Use soon' : 'Fresh'; }
export function todayKey() { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export const pageMeta = (title:string, description:string) => ({meta:[{title:`${title} · MealFlow`},{name:'description',content:description},{property:'og:title',content:`${title} · MealFlow`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]});