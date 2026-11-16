import bowl from '@/assets/meal-bowl.jpg';
import salmon from '@/assets/salmon.jpg';
import toast from '@/assets/toast.jpg';

export const recipes = [
  { id: 'bowl', title: 'Mediterranean chicken bowl', image: bowl, tag: 'High protein', time: 25, calories: 520, protein: 38, carbs: 45, fat: 21, ingredients: ['Chicken', 'Quinoa', 'Avocado', 'Tomatoes', 'Cucumber', 'Feta'], allergens: ['milk'], steps: ['Cook quinoa according to the package instructions.', 'Cook chicken until its internal temperature reaches 74°C / 165°F.', 'Chop vegetables and avocado. Assemble with quinoa and chicken, then top with feta.'] },
  { id: 'salmon', title: 'Lemon herb salmon & rice', image: salmon, tag: 'Balanced & nourishing', time: 30, calories: 610, protein: 42, carbs: 55, fat: 24, ingredients: ['Salmon', 'Brown rice', 'Broccoli', 'Lemon'], allergens: ['fish'], steps: ['Cook brown rice according to package instructions.', 'Roast salmon until its internal temperature reaches 63°C / 145°F.', 'Steam broccoli and serve with rice, salmon and lemon.'] },
  { id: 'toast', title: 'Avocado & poached egg toast', image: toast, tag: 'Vegetarian', time: 15, calories: 380, protein: 17, carbs: 32, fat: 22, ingredients: ['Sourdough', 'Eggs', 'Avocado', 'Tomatoes'], allergens: ['eggs', 'wheat', 'gluten'], steps: ['Toast the sourdough and mash the avocado.', 'Cook eggs until whites and yolks are firm for safer handling.', 'Top toast with avocado, eggs, tomatoes and herbs.'] },
];
export type Recipe = typeof recipes[number];
export function safeRecipes(allergies: string[]) { return recipes.filter(r => !r.allergens.some(a => allergies.map(v => v.toLowerCase().trim()).includes(a))); }
export function groceryTotal(items: {quantity:number;price:number}[]) { return items.reduce((n,i)=>n+i.quantity*i.price,0); }
export function nutritionTotal(items:{calories:number;servings:number}[]) { return items.reduce((n,i)=>n+i.calories*i.servings,0); }
export function expiryStatus(date: string | null, today: string) { if (!date) return 'No expiry date'; const days = Math.round((Date.parse(date)-Date.parse(today))/86400000); return days < 0 ? 'Expired' : days <= 3 ? 'Use soon' : 'Fresh'; }
export function todayKey() { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export const pageMeta = (title:string, description:string) => ({meta:[{title:`${title} · MealFlow`},{name:'description',content:description},{property:'og:title',content:`${title} · MealFlow`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]});