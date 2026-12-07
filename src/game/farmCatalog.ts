export type AnimalCategory = 'food' | 'zoo';
export type ProteinTag = 'poultry' | 'pork' | 'beef_dairy' | 'seafood' | 'plant_protein';
export type RanchZone = 'pasture' | 'pond' | 'field';

export interface FarmCreatureSpec {
  id: string;
  name: string;
  category: AnimalCategory;
  sprite: string;
  triggerLabel: string;
  unlockHint: string;
  zone: 'pasture' | 'pond';
  proteinTag?: ProteinTag;
  milestoneKey?:
    | 'meals_2'
    | 'meals_5'
    | 'workout_1'
    | 'workout_2'
    | 'weight_1'
    | 'weight_3'
    | 'balanced_day'
    | 'crops_3'
    | 'animals_4'
    | 'animals_6'
    | 'level_3';
}

export interface CropSpec {
  id: string;
  name: string;
  kind: 'veggie' | 'fruit';
  sprite: string;
}

export const FARM_CREATURE_CATALOG: FarmCreatureSpec[] = [
  // === 健康食物召喚動物（吃健康原型食物入住牧場） ===
  {
    id: 'chick',
    name: '元氣小雞',
    category: 'food',
    sprite: '/assets/animals/chick.png',
    triggerLabel: '雞胸肉 / 雞蛋',
    unlockHint: '記錄雞胸肉、雞腿、水煮蛋或茶葉蛋即可召喚到牧場',
    zone: 'pasture',
    proteinTag: 'poultry',
  },
  {
    id: 'pig',
    name: '粉紅小豬',
    category: 'food',
    sprite: '/assets/animals/pig.png',
    triggerLabel: '豬肉 / 里肌',
    unlockHint: '記錄瘦豬肉或里肌料理即可召喚粉紅小豬入住草地',
    zone: 'pasture',
    proteinTag: 'pork',
  },
  {
    id: 'cow',
    name: '花斑乳牛',
    category: 'food',
    sprite: '/assets/animals/cow.png',
    triggerLabel: '牛肉 / 牛奶 / 優格',
    unlockHint: '記錄牛肉、希臘優格、起司或乳清蛋白即可召喚乳牛',
    zone: 'pasture',
    proteinTag: 'beef_dairy',
  },
  {
    id: 'duck',
    name: '池塘小鴨',
    category: 'food',
    sprite: '/assets/animals/duck.png',
    triggerLabel: '魚肉 / 海鮮',
    unlockHint: '記錄鮭魚、鯖魚或海鮮料理即可召喚小鴨在池塘悠游',
    zone: 'pond',
    proteinTag: 'seafood',
  },
  {
    id: 'rabbit',
    name: '奶油小兔',
    category: 'food',
    sprite: '/assets/animals/rabbit.png',
    triggerLabel: '豆腐 / 豆漿 / 毛豆',
    unlockHint: '記錄豆腐、豆漿、毛豆、納豆或鷹嘴豆等植物蛋白召喚',
    zone: 'pasture',
    proteinTag: 'plant_protein',
  },
  {
    id: 'sheep',
    name: '黑臉綿羊',
    category: 'food',
    sprite: '/assets/animals/sheep.png',
    triggerLabel: '乳製品 / 牛肉',
    unlockHint: '多次攝取優格、起司或牛肉有機會召喚毛茸茸綿羊',
    zone: 'pasture',
    proteinTag: 'beef_dairy',
  },
  {
    id: 'swan',
    name: '優雅白天鵝',
    category: 'food',
    sprite: '/assets/animals/swan.png',
    triggerLabel: '魚類 / 海鮮',
    unlockHint: '多次記錄魚類與海鮮料理會吸引白天鵝來到池塘',
    zone: 'pond',
    proteinTag: 'seafood',
  },
  {
    id: 'cockatiel',
    name: '玄鳳鸚鵡',
    category: 'food',
    sprite: '/assets/animals/cockatiel.png',
    triggerLabel: '禽肉 / 蛋類',
    unlockHint: '持續攝取雞胸肉與雞蛋有機會吸引玄鳳鸚鵡來作客',
    zone: 'pasture',
    proteinTag: 'poultry',
  },
  {
    id: 'shiba-inu',
    name: '微笑柴犬',
    category: 'food',
    sprite: '/assets/animals/shiba-inu.png',
    triggerLabel: '植物蛋白',
    unlockHint: '常吃豆漿、毛豆與豆腐等清爽植物蛋白會吸引柴犬',
    zone: 'pasture',
    proteinTag: 'plant_protein',
  },
  {
    id: 'otter',
    name: '抱貝殼海獺',
    category: 'food',
    sprite: '/assets/animals/otter.png',
    triggerLabel: '海鮮 / 魚類',
    unlockHint: '常吃富含 Omega-3 的鮭魚或鯖魚會吸引海獺來池塘',
    zone: 'pond',
    proteinTag: 'seafood',
  },

  // === 達成健康里程碑解鎖：稀有動物園獎勵動物 ===
  {
    id: 'capybara',
    name: '頂橘子水豚君',
    category: 'zoo',
    sprite: '/assets/animals/capybara.png',
    triggerLabel: '累計記錄 2 餐',
    unlockHint: '誠實記錄 2 筆飲食（不論熱量高低）即可邀請水豚君泡澡',
    zone: 'pond',
    milestoneKey: 'meals_2',
  },
  {
    id: 'penguin',
    name: '灰毛小企鵝',
    category: 'zoo',
    sprite: '/assets/animals/penguin.png',
    triggerLabel: '完成運動 1 次',
    unlockHint: '完成 1 次運動或達標步數打卡即可迎來活力小企鵝',
    zone: 'pond',
    milestoneKey: 'workout_1',
  },
  {
    id: 'fennec-fox',
    name: '大耳耳廓狐',
    category: 'zoo',
    sprite: '/assets/animals/fennec-fox.png',
    triggerLabel: '記錄體重 1 次',
    unlockHint: '誠實記錄今日體重 1 次（無論增減）即可結交耳廓狐',
    zone: 'pasture',
    milestoneKey: 'weight_1',
  },
  {
    id: 'alpaca',
    name: '蓬蓬羊駝',
    category: 'zoo',
    sprite: '/assets/animals/alpaca.png',
    triggerLabel: '蛋白質＋蔬果均衡',
    unlockHint: '今日同時攝取優質蛋白質與蔬菜／水果即可解鎖羊駝',
    zone: 'pasture',
    milestoneKey: 'balanced_day',
  },
  {
    id: 'koala',
    name: '抱樹無尾熊',
    category: 'zoo',
    sprite: '/assets/animals/koala.png',
    triggerLabel: '種出 3 種蔬果',
    unlockHint: '透過吃蔬菜水果在左側農田種出 3 種作物即可解鎖無尾熊',
    zone: 'pasture',
    milestoneKey: 'crops_3',
  },
  {
    id: 'red-panda',
    name: '紅熊貓',
    category: 'zoo',
    sprite: '/assets/animals/red-panda.png',
    triggerLabel: '完成運動 2 次',
    unlockHint: '累計完成 2 次運動或達標步數即可邀請紅熊貓入住',
    zone: 'pasture',
    milestoneKey: 'workout_2',
  },
  {
    id: 'panda',
    name: '圓滾滾大熊貓',
    category: 'zoo',
    sprite: '/assets/animals/panda.png',
    triggerLabel: '收集 4 種動物',
    unlockHint: '牧場累積擁有 4 種不同動物即可迎來國寶大熊貓',
    zone: 'pasture',
    milestoneKey: 'animals_4',
  },
  {
    id: 'flamingo',
    name: '粉紅紅鶴',
    category: 'zoo',
    sprite: '/assets/animals/flamingo.png',
    triggerLabel: '累計記錄 5 餐',
    unlockHint: '誠實記錄 5 筆飲食即可讓優雅的粉紅紅鶴降臨池畔',
    zone: 'pond',
    milestoneKey: 'meals_5',
  },
  {
    id: 'quokka',
    name: '微笑短尾矮袋鼠',
    category: 'zoo',
    sprite: '/assets/animals/quokka.png',
    triggerLabel: '收集 6 種動物',
    unlockHint: '牧場累積擁有 6 種不同動物即可迎來全世界最愛笑的矮袋鼠',
    zone: 'pasture',
    milestoneKey: 'animals_6',
  },
  {
    id: 'peacock',
    name: '開屏孔雀',
    category: 'zoo',
    sprite: '/assets/animals/peacock.png',
    triggerLabel: '牧場達 Lv.3',
    unlockHint: '持續打卡讓牧場升級到 Lv.3 即可解鎖華麗的開屏孔雀',
    zone: 'pasture',
    milestoneKey: 'level_3',
  },
];

export const CROP_CATALOG: CropSpec[] = [
  // 蔬菜農作物
  { id: 'broccoli', name: '綠花椰菜', kind: 'veggie', sprite: '/assets/crops/broccoli.png' },
  { id: 'bok-choy', name: '青江菜', kind: 'veggie', sprite: '/assets/crops/bok-choy.png' },
  { id: 'lettuce', name: '生菜萵苣', kind: 'veggie', sprite: '/assets/crops/lettuce.png' },
  { id: 'napa-cabbage', name: '大白菜', kind: 'veggie', sprite: '/assets/crops/napa-cabbage.png' },
  { id: 'spinach', name: '菠菜', kind: 'veggie', sprite: '/assets/crops/spinach.png' },
  { id: 'cabbage', name: '高麗菜', kind: 'veggie', sprite: '/assets/crops/cabbage.png' },
  { id: 'baby-corn', name: '玉米筍', kind: 'veggie', sprite: '/assets/crops/baby-corn.png' },
  { id: 'asparagus', name: '蘆筍', kind: 'veggie', sprite: '/assets/crops/asparagus.png' },
  { id: 'green-beans', name: '四季豆', kind: 'veggie', sprite: '/assets/crops/green-beans.png' },
  { id: 'sweet-potato', name: '地瓜', kind: 'veggie', sprite: '/assets/crops/sweet-potato.png' },
  { id: 'pumpkin', name: '南瓜', kind: 'veggie', sprite: '/assets/crops/pumpkin.png' },
  { id: 'daikon', name: '白蘿蔔', kind: 'veggie', sprite: '/assets/crops/daikon.png' },
  { id: 'tomato', name: '番茄', kind: 'veggie', sprite: '/assets/crops/tomato.png' },
  { id: 'cucumber', name: '小黃瓜', kind: 'veggie', sprite: '/assets/crops/cucumber.png' },
  { id: 'yellow-pepper', name: '黃甜椒', kind: 'veggie', sprite: '/assets/crops/yellow-pepper.png' },
  { id: 'enoki', name: '金針菇', kind: 'veggie', sprite: '/assets/crops/enoki.png' },
  { id: 'king-oyster', name: '杏鮑菇', kind: 'veggie', sprite: '/assets/crops/king-oyster.png' },
  { id: 'shiitake', name: '香菇', kind: 'veggie', sprite: '/assets/crops/shiitake.png' },
  { id: 'carrot', name: '紅蘿蔔', kind: 'veggie', sprite: '/assets/icons/carrot.png' },

  // 水果農作物
  { id: 'strawberry', name: '草莓', kind: 'fruit', sprite: '/assets/icons/strawberry.png' },
  { id: 'red-apple', name: '蘋果', kind: 'fruit', sprite: '/assets/fruits/red-apple.png' },
  { id: 'blueberry', name: '藍莓', kind: 'fruit', sprite: '/assets/fruits/blueberry.png' },
  { id: 'kiwi-fruit', name: '奇異果', kind: 'fruit', sprite: '/assets/fruits/kiwi-fruit.png' },
  { id: 'guava', name: '芭樂', kind: 'fruit', sprite: '/assets/fruits/guava.png' },
  { id: 'cherry-tomatoes', name: '小番茄', kind: 'fruit', sprite: '/assets/fruits/cherry-tomatoes.png' },
  { id: 'grapefruit', name: '葡萄柚', kind: 'fruit', sprite: '/assets/fruits/grapefruit.png' },
  { id: 'pear', name: '水梨', kind: 'fruit', sprite: '/assets/fruits/pear.png' },
  { id: 'papaya', name: '木瓜', kind: 'fruit', sprite: '/assets/fruits/papaya.png' },
  { id: 'avocado', name: '酪梨', kind: 'fruit', sprite: '/assets/fruits/avocado.png' },
  { id: 'banana', name: '香蕉', kind: 'fruit', sprite: '/assets/fruits/banana.png' },
  { id: 'tangerine', name: '橘子', kind: 'fruit', sprite: '/assets/fruits/tangerine.png' },
  { id: 'peach', name: '水蜜桃', kind: 'fruit', sprite: '/assets/fruits/peach.png' },
  { id: 'watermelon', name: '西瓜', kind: 'fruit', sprite: '/assets/fruits/watermelon.png' },
  { id: 'pineapple', name: '鳳梨', kind: 'fruit', sprite: '/assets/fruits/pineapple.png' },
  { id: 'grapes', name: '葡萄', kind: 'fruit', sprite: '/assets/fruits/grapes.png' },
  { id: 'cherries', name: '櫻桃', kind: 'fruit', sprite: '/assets/fruits/cherries.png' },
  { id: 'mango', name: '芒果', kind: 'fruit', sprite: '/assets/fruits/mango.png' },
  { id: 'dragon-fruit', name: '火龍果', kind: 'fruit', sprite: '/assets/fruits/dragon-fruit.png' },
];

export const FOOD_CREATURES = FARM_CREATURE_CATALOG.filter((c) => c.category === 'food');
export const ZOO_CREATURES = FARM_CREATURE_CATALOG.filter((c) => c.category === 'zoo');

export const CREATURE_BY_ID: Record<string, FarmCreatureSpec> = Object.fromEntries(
  FARM_CREATURE_CATALOG.map((c) => [c.id, c]),
);

export const CROP_BY_ID: Record<string, CropSpec> = Object.fromEntries(
  CROP_CATALOG.map((c) => [c.id, c]),
);

export function pickCreatureForProtein(
  tag: ProteinTag,
  alreadyUnlocked: Set<string>,
): FarmCreatureSpec | null {
  const candidates = FOOD_CREATURES.filter((c) => c.proteinTag === tag);
  if (candidates.length === 0) return null;
  // Prefer an animal not yet unlocked, otherwise return the primary animal of this category
  const unseen = candidates.find((c) => !alreadyUnlocked.has(c.id));
  return unseen ?? candidates[0];
}
