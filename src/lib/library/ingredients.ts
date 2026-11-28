// Ingredient table for the recipe library. Values are per 100 g, from standard food tables
// (USDA FoodData Central, rounded): protein, carbs, fat. Raw weight for meat and fish, dry weight
// for grains and pasta, cooked or canned weight for beans.
// Allergen codes: m milk, e eggs, f fish, s shellfish, t tree nuts, p peanuts, w wheat (and gluten),
// y soy, z sesame. Animal: M meat, F fish, V vegetarian (dairy or eggs), "" vegan.

export type Ingredient = {
  en: string;
  es: string;
  p: number;
  c: number;
  f: number;
  a: string;
  k: "M" | "F" | "V" | "";
};

const rows = `
chicken|Chicken breast|pechuga de pollo|23|0|2.6||M
thigh|Chicken thighs|muslos de pollo|19|0|7||M
turkey|Ground turkey|pavo molido|19|0|7||M
turkeyslice|Sliced turkey breast|pechuga de pavo en lonchas|17|2|1||M
beef|Lean ground beef|carne molida magra|20|0|10||M
steak|Sirloin steak|lomo de res|21|0|6||M
pork|Pork loin|lomo de cerdo|21|0|5||M
ham|Ham|jamón|17|1.5|5||M
bacon|Bacon|tocineta|13|1|37||M
chorizo|Chorizo|chorizo|24|2|38||M
broth|Chicken broth|caldo de pollo|1|0.4|0.3||M
salmon|Salmon|salmón|20|0|13|f|F
tuna|Canned tuna in water|atún en agua|25|0|1|f|F
whitefish|White fish|pescado blanco|19|0|1.5|f|F
shrimp|Shrimp|camarones|20|0.5|0.5|s|F
sardines|Canned sardines|sardinas en lata|25|0|11|f|F
egg|Eggs|huevos|12.6|0.7|9.5|e|V
eggwhite|Egg whites|claras de huevo|11|0.7|0.2|e|V
tofu|Firm tofu|tofu firme|15|2|8|y|
tempeh|Tempeh|tempeh|19|9|11|y|
greek|Nonfat Greek yogurt|yogur griego sin grasa|10|3.6|0.4|m|V
yogurt|Plain yogurt|yogur natural|3.5|4.7|3.3|m|V
cottage|Low-fat cottage cheese|queso cottage bajo en grasa|11|3.4|2.3|m|V
milk|Milk|leche|3.3|4.8|2|m|V
almondmilk|Unsweetened almond milk|leche de almendras sin azúcar|0.6|0.3|1.1|t|
oatmilk|Oat milk|leche de avena|1|6.7|1.5||
soymilk|Soy milk|leche de soya|3.3|1.8|1.8|y|
whey|Whey protein|proteína whey|80|8|6|m|V
plantprotein|Plant protein powder|proteína vegetal en polvo|75|8|7||
pbpowder|Powdered peanut butter|mantequilla de maní en polvo|50|30|13|p|
cheddar|Cheddar cheese|queso cheddar|25|1.3|33|m|V
mozzarella|Mozzarella|mozzarella|22|2.2|22|m|V
feta|Feta cheese|queso feta|14|4|21|m|V
parmesan|Parmesan|parmesano|36|3|29|m|V
ricotta|Ricotta|ricotta|11|3|10|m|V
creamcheese|Light cream cheese|queso crema light|8|8|15|m|V
quesofresco|Queso fresco|queso fresco|18|3|20|m|V
butter|Butter|mantequilla|0.9|0.1|81|m|V
condensed|Sweetened condensed milk|leche condensada|8|54|8.7|m|V
lentils|Cooked lentils|lentejas cocidas|9|20|0.4||
blackbeans|Black beans|frijoles negros|8.9|23.7|0.5||
chickpeas|Chickpeas|garbanzos|8.9|27|2.6||
kidney|Red kidney beans|frijoles rojos|8.7|22.8|0.5||
whitebeans|White beans|frijoles blancos|9.7|25|0.4||
edamame|Edamame|edamame|11|9|5|y|
peas|Green peas|arvejas|5.4|14|0.4||
hummus|Hummus|hummus|8|14|10|z|
oats|Rolled oats|avena en hojuelas|13|67|6.5||
oatflour|Oat flour|harina de avena|13|66|7||
rice|White rice|arroz blanco|7|80|0.6||
brownrice|Brown rice|arroz integral|7.5|76|2.7||
quinoa|Quinoa|quinua|14|64|6||
pasta|Pasta|pasta|13|75|1.5|w|
wwpasta|Whole-wheat pasta|pasta integral|14|72|2.5|w|
bread|Whole-wheat bread|pan integral|13|41|3.4|w|
tortilla|Flour tortilla|tortilla de harina|8|50|7.5|w|
corntortilla|Corn tortillas|tortillas de maíz|5.7|45|2.9||
pita|Pita bread|pan pita|9|56|1.2|w|
couscous|Couscous|cuscús|13|77|0.6|w|
ricenoodles|Rice noodles|fideos de arroz|6|80|0.6||
soba|Soba noodles|fideos soba|14|75|0.7|w|
flour|Wheat flour|harina de trigo|10|76|1|w|
granola|Granola|granola|10|64|15|t|
ricecakes|Rice cakes|tortitas de arroz|8|81|3||
potato|Potatoes|papas|2|17|0.1||
sweetpotato|Sweet potato|batata|1.6|20|0.1||
corn|Sweet corn|maíz dulce|3.3|19|1.4||
arepaflour|Precooked corn flour|harina de maíz precocida|7|78|1.8||
plantain|Ripe plantain|plátano maduro|1.3|32|0.4||
yuca|Cassava|yuca|1.4|38|0.3||
breadcrumbs|Breadcrumbs|pan rallado|13|72|5|w|
ricepaper|Rice paper|papel de arroz|6|84|0.6||
cornmeal|Cornmeal|harina de maíz|8|77|3.5||
popcorn|Popcorn kernels|maíz pira|12|74|4.5||
cornstarch|Cornstarch|fécula de maíz|0.3|91|0.1||
banana|Banana|banano|1.1|23|0.3||
berries|Mixed berries|frutos rojos|0.7|12|0.3||
strawberries|Strawberries|fresas|0.7|7.7|0.3||
blueberries|Blueberries|arándanos|0.7|14|0.3||
mango|Mango|mango|0.8|15|0.4||
pineapple|Pineapple|piña|0.5|13|0.1||
apple|Apple|manzana|0.3|14|0.2||
pear|Pear|pera|0.4|15|0.1||
orange|Orange|naranja|0.9|12|0.1||
lemon|Lemon|limón|0.4|7|0.2||
lime|Lime|lima|0.4|7|0.2||
avocado|Avocado|aguacate|2|8.5|15||
dates|Dates|dátiles|2.5|75|0.4||
raisins|Raisins|uvas pasas|3|79|0.5||
peach|Peach|durazno|0.9|10|0.3||
kiwi|Kiwi|kiwi|1.1|15|0.5||
papaya|Papaya|papaya|0.5|11|0.3||
watermelon|Watermelon|sandía|0.6|7.6|0.2||
grapes|Grapes|uvas|0.7|18|0.2||
cherries|Cherries|cerezas|1|16|0.2||
passionfruit|Passion fruit|maracuyá|2.2|23|0.7||
guava|Guava|guayaba|2.6|14|1||
coconut|Unsweetened shredded coconut|coco rallado sin azúcar|7|24|65||
cocoa|Cocoa powder|cacao en polvo|20|58|14||
chocolate|Dark chocolate|chocolate oscuro|8|46|43|m|V
chocchips|Chocolate chips|chispas de chocolate|5|63|30|m|V
spinach|Spinach|espinaca|2.9|3.6|0.4||
kale|Kale|kale|4.3|9|0.9||
lettuce|Romaine lettuce|lechuga romana|1.2|3.3|0.3||
greens|Mixed greens|mezcla de hojas verdes|1.5|3.5|0.3||
arugula|Arugula|rúgula|2.6|3.7|0.7||
tomato|Tomatoes|tomates|0.9|3.9|0.2||
cherrytomato|Cherry tomatoes|tomates cherry|0.9|3.9|0.2||
cucumber|Cucumber|pepino|0.7|3.6|0.1||
pepper|Bell pepper|pimentón|1|6|0.3||
onion|Onion|cebolla|1.1|9.3|0.1||
redonion|Red onion|cebolla morada|1.1|9.3|0.1||
garlic|Garlic|ajo|6.4|33|0.5||
carrot|Carrots|zanahoria|0.9|9.6|0.2||
broccoli|Broccoli|brócoli|2.8|7|0.4||
cauliflower|Cauliflower|coliflor|1.9|5|0.3||
zucchini|Zucchini|calabacín|1.2|3.1|0.3||
eggplant|Eggplant|berenjena|1|6|0.2||
mushrooms|Mushrooms|champiñones|3.1|3.3|0.3||
greenbeans|Green beans|habichuelas|1.8|7|0.2||
asparagus|Asparagus|espárragos|2.2|3.9|0.1||
celery|Celery|apio|0.7|3|0.2||
cabbage|Cabbage|repollo|1.3|5.8|0.1||
squash|Butternut squash|ahuyama|1|11.7|0.1||
beet|Beets|remolacha|1.6|9.6|0.2||
bokchoy|Bok choy|bok choy|1.5|2.2|0.2||
snappeas|Snap peas|arvejas dulces|2.8|7.6|0.2||
leek|Leek|puerro|1.5|14|0.3||
olives|Olives|aceitunas|0.8|6|11||
salsa|Salsa|salsa fresca|1.5|7|0.2||
passata|Tomato sauce|salsa de tomate|1.6|7|0.2||
cannedtomato|Canned tomatoes|tomates en lata|1|4|0.2||
tomatopaste|Tomato paste|pasta de tomate|4.3|19|0.5||
vegbroth|Vegetable broth|caldo de verduras|0.2|0.6|0.1||
cilantro|Cilantro|cilantro|2|4|0.5||
parsley|Parsley|perejil|3|6|0.8||
basil|Basil|albahaca|3|2.7|0.6||
mint|Mint|hierbabuena|3.8|15|0.9||
ginger|Ginger|jengibre|1.8|18|0.8||
jalapeno|Jalapeño|jalapeño|0.9|6.5|0.4||
oliveoil|Olive oil|aceite de oliva|0|0|100||
coconutoil|Coconut oil|aceite de coco|0|0|100||
sesameoil|Sesame oil|aceite de ajonjolí|0|0|100|z|
pb|Peanut butter|mantequilla de maní|25|20|50|p|
almondbutter|Almond butter|mantequilla de almendras|21|19|56|t|
almonds|Almonds|almendras|21|22|50|t|
walnuts|Walnuts|nueces|15|14|65|t|
cashews|Cashews|marañones|18|30|44|t|
peanuts|Peanuts|maní|26|16|49|p|
pistachios|Pistachios|pistachos|20|28|45|t|
chia|Chia seeds|semillas de chía|17|42|31||
flax|Ground flaxseed|linaza molida|18|29|42||
sesame|Sesame seeds|ajonjolí|18|23|50|z|
pumpkinseeds|Pumpkin seeds|semillas de calabaza|30|11|49||
tahini|Tahini|tahini|17|21|54|z|
pesto|Pesto|pesto|5|6|45|mt|V
honey|Honey|miel|0.3|82|0||V
maple|Maple syrup|sirope de arce|0|67|0||
brownsugar|Brown sugar|azúcar morena|0|98|0||
soysauce|Soy sauce|salsa de soya|8|5|0.6|yw|
miso|Miso paste|pasta de miso|12|26|6|y|
currypaste|Curry paste|pasta de curry|2|12|8||
coconutmilk|Light coconut milk|leche de coco light|1|3|7||
vinegar|Vinegar|vinagre|0|0.6|0||
balsamic|Balsamic vinegar|vinagre balsámico|0.5|17|0||
mustard|Mustard|mostaza|4|6|3||
sriracha|Hot sauce|salsa picante|1|5|0.5||
coffee|Cold brewed coffee|café frío|0.1|0|0||
matcha|Matcha powder|té matcha en polvo|30|39|5||
vanilla|Vanilla extract|esencia de vainilla|0|13|0||
cinnamon|Cinnamon|canela|4|81|1.2||
spices|Spices|especias|0|0|0||
bakingpowder|Baking powder|polvo de hornear|0|28|0||
ice|Ice|hielo|0|0|0||
water|Water|agua|0|0|0||
nori|Nori seaweed|alga nori|6|5|0.3||
gelatin|Unflavored gelatin|gelatina sin sabor|86|0|0||M
stevia|Zero-calorie sweetener|endulzante sin calorías|0|0|0||
`;

export const ingredients: Record<string, Ingredient> = {};
for (const line of rows.trim().split("\n")) {
  const [key = "", en = "", es = "", p = "", c = "", f = "", a = "", k = ""] = line.split("|");
  ingredients[key] = { en, es, p: +p, c: +c, f: +f, a, k: k as Ingredient["k"] };
}

export const allergenCodes: Record<string, string[]> = {
  m: ["milk"],
  e: ["eggs"],
  f: ["fish"],
  s: ["shellfish"],
  t: ["treenuts"],
  p: ["peanuts"],
  w: ["wheat", "gluten"],
  y: ["soy"],
  z: ["sesame"],
};
