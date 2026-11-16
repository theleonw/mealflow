import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import type { Tables } from '@/integrations/supabase/types';
import { toast } from 'sonner';

type Store={user:User|null;ready:boolean;pantry:Tables<'pantry_items'>[];groceries:Tables<'grocery_items'>[];meals:Tables<'meal_entries'>[];water:Tables<'hydration_logs'>[];expenses:Tables<'expenses'>[];nutrition:Tables<'nutrition_logs'>[];saved:Tables<'saved_recipes'>[];preferences:Tables<'preferences'>|null;refresh:()=>Promise<void>;requireUser:()=>User|null};
const Context=createContext<Store|null>(null);
export function MealFlowProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null),[ready,setReady]=useState(false);
 const [pantry,setPantry]=useState<Store['pantry']>([]),[groceries,setGroceries]=useState<Store['groceries']>([]),[meals,setMeals]=useState<Store['meals']>([]),[water,setWater]=useState<Store['water']>([]),[expenses,setExpenses]=useState<Store['expenses']>([]),[nutrition,setNutrition]=useState<Store['nutrition']>([]),[saved,setSaved]=useState<Store['saved']>([]),[preferences,setPreferences]=useState<Store['preferences']>(null);
 async function refresh(){
  const {data:{user:u}}=await supabase.auth.getUser();setUser(u);setReady(true);
  if(!u){setPantry([]);setGroceries([]);setMeals([]);setWater([]);setExpenses([]);setNutrition([]);setSaved([]);setPreferences(null);return;}
  const results=await Promise.all([supabase.from('pantry_items').select('*').eq('user_id',u.id),supabase.from('grocery_items').select('*').eq('user_id',u.id),supabase.from('meal_entries').select('*').eq('user_id',u.id),supabase.from('hydration_logs').select('*').eq('user_id',u.id),supabase.from('expenses').select('*').eq('user_id',u.id),supabase.from('nutrition_logs').select('*').eq('user_id',u.id),supabase.from('saved_recipes').select('*').eq('user_id',u.id),supabase.from('preferences').select('*').eq('user_id',u.id).maybeSingle()]);
  if(results.some(r=>r.error)){toast.error('Some saved data could not be loaded.');return;}
  setPantry(results[0].data||[]);setGroceries(results[1].data||[]);setMeals(results[2].data||[]);setWater(results[3].data||[]);setExpenses(results[4].data||[]);setNutrition(results[5].data||[]);setSaved(results[6].data||[]);setPreferences(results[7].data);
 }
 useEffect(()=>{void refresh();const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{if(['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))setTimeout(()=>void refresh(),0);});return()=>subscription.unsubscribe();},[]);
 function requireUser(){if(!user)toast('Sign in from your profile to save your food routine.');return user;}
 return <Context.Provider value={{user,ready,pantry,groceries,meals,water,expenses,nutrition,saved,preferences,refresh,requireUser}}>{children}</Context.Provider>;
}
export function useMealFlow(){const context=useContext(Context);if(!context)throw new Error('MealFlow provider missing');return context;}