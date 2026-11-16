import { describe,it,expect } from 'vitest';
import { safeRecipes,groceryTotal,nutritionTotal,expiryStatus } from '../lib/mealflow';
describe('MealFlow food and calculation rules',()=>{
 it('strictly excludes milk allergens',()=>expect(safeRecipes(['milk']).map(r=>r.id)).not.toContain('bowl'));
 it('strictly excludes fish allergens',()=>expect(safeRecipes(['fish']).map(r=>r.id)).not.toContain('salmon'));
 it('multiplies shopping quantities by unit prices',()=>expect(groceryTotal([{quantity:3,price:2.5},{quantity:2,price:4}])).toBe(15.5));
 it('scales nutrition by serving size',()=>expect(nutritionTotal([{calories:520,servings:2}])).toBe(1040));
 it('marks past dates expired',()=>expect(expiryStatus('2026-11-15','2026-11-16')).toBe('Expired'));
});