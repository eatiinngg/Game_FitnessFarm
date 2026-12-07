export type AnimalCategory = 'food' | 'zoo';
export type ProteinTag = 'poultry' | 'pork' | 'beef_dairy' | 'seafood' | 'plant_protein';
export type RanchZone = 'pasture' | 'pond' | 'field';

export type MilestoneKey =
  | 'meals_2'
  | 'meals_5'
  | 'meals_8'
  | 'meals_12'
  | 'workout_1'
  | 'workout_2'
  | 'workout_3'
  | 'workout_5'
  | 'workout_8'
  | 'weight_1'
  | 'weight_3'
  | 'weight_5'
  | 'balanced_day'
  | 'crops_3'
  | 'crops_5'
  | 'animals_4'
  | 'animals_6'
  | 'animals_10'
  | 'animals_15'
  | 'streak_2'
  | 'streak_5'
  | 'level_3'
  | 'level_4'
  | 'revive_or_level_6';

export interface FarmCreatureSpec {
  id: string;
  name: string;
  category: AnimalCategory;
  sprite: string;
  triggerLabel: string;
  unlockHint: string;
  zone: 'pasture' | 'pond';
  proteinTag?: ProteinTag;
  milestoneKey?: MilestoneKey;
}

export interface CropSpec {
  id: string;
  name: string;
  kind: 'veggie' | 'fruit';
  sprite: string;
}

/** 完整收錄全部 45 隻 16-bit 像素動物（21 隻健康食物召喚 + 24 隻稀有動物園獎勵） */
export const FARM_CREATURE_CATALOG: FarmCreatureSpec[] = [
  // === 一、健康食物召喚動物（21 隻） ===
  // 禽肉與雞蛋 (5)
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
    id: 'cockatiel',
    name: '玄鳳鸚鵡',
    category: 'food',
    sprite: '/assets/animals/cockatiel.png',
    triggerLabel: '禽肉 / 蛋類',
    unlockHint: '持續攝取雞胸肉與雞蛋會吸引腮紅超萌的玄鳳鸚鵡',
    zone: 'pasture',
    proteinTag: 'poultry',
  },
  {
    id: 'long-tailed-tit',
    name: '銀喉長尾山雀',
    category: 'food',
    sprite: '/assets/animals/long-tailed-tit.png',
    triggerLabel: '禽肉 / 蛋類',
    unlockHint: '常吃低脂雞胸肉與水煮蛋就能遇見圓滾滾雪之妖精',
    zone: 'pasture',
    proteinTag: 'poultry',
  },
  {
    id: 'robin',
    name: '暖胸知更鳥',
    category: 'food',
    sprite: '/assets/animals/robin.png',
    triggerLabel: '禽肉 / 蛋類',
    unlockHint: '記錄清爽禽肉與蛋料理有機會召喚知更鳥來唱歌',
    zone: 'pasture',
    proteinTag: 'poultry',
  },
  {
    id: 'sparrow',
    name: '胖胖小麻雀',
    category: 'food',
    sprite: '/assets/animals/sparrow.png',
    triggerLabel: '禽肉 / 蛋類',
    unlockHint: '吃雞肉與蛋類餐點時會蹦蹦跳跳飛進牧場的小麻雀',
    zone: 'pasture',
    proteinTag: 'poultry',
  },

  // 豬肉 (2)
  {
    id: 'pig',
    name: '粉紅小豬',
    category: 'food',
    sprite: '/assets/animals/pig.png',
    triggerLabel: '豬肉 / 里肌',
    unlockHint: '記錄瘦豬肉或豬里肌料理即可召喚粉紅小豬入住草地',
    zone: 'pasture',
    proteinTag: 'pork',
  },
  {
    id: 'hedgehog',
    name: '害羞小刺蝟',
    category: 'food',
    sprite: '/assets/animals/hedgehog.png',
    triggerLabel: '豬肉 / 里肌',
    unlockHint: '多次記錄優質豬肉料理時會吸引小刺蝟在草地探險',
    zone: 'pasture',
    proteinTag: 'pork',
  },

  // 牛肉與乳製品 (4)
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
    id: 'sheep',
    name: '黑臉綿羊',
    category: 'food',
    sprite: '/assets/animals/sheep.png',
    triggerLabel: '乳製品 / 牛肉',
    unlockHint: '多次攝取優格、鮮奶或牛肉有機會召喚毛茸茸綿羊',
    zone: 'pasture',
    proteinTag: 'beef_dairy',
  },
  {
    id: 'goat',
    name: '白色小山羊',
    category: 'food',
    sprite: '/assets/animals/goat.png',
    triggerLabel: '乳製品 / 牛肉',
    unlockHint: '補充優質乳清、起司或牛肉料理會迎來活潑小山羊',
    zone: 'pasture',
    proteinTag: 'beef_dairy',
  },
  {
    id: 'horse',
    name: '棕色小馬',
    category: 'food',
    sprite: '/assets/animals/horse.png',
    triggerLabel: '牛肉 / 乳製品',
    unlockHint: '攝取牛肉或高蛋白乳製品讓帥氣小馬在草地奔跑',
    zone: 'pasture',
    proteinTag: 'beef_dairy',
  },

  // 魚肉與海鮮 (5)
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
    id: 'swan',
    name: '優雅白天鵝',
    category: 'food',
    sprite: '/assets/animals/swan.png',
    triggerLabel: '魚肉 / 海鮮',
    unlockHint: '多次記錄魚類與海鮮料理會吸引優雅白天鵝來到池塘',
    zone: 'pond',
    proteinTag: 'seafood',
  },
  {
    id: 'goose',
    name: '大白鵝',
    category: 'food',
    sprite: '/assets/animals/goose.png',
    triggerLabel: '魚肉 / 海鮮',
    unlockHint: '吃鮮魚與海鮮會讓精神滿滿的大白鵝巡邏池畔',
    zone: 'pond',
    proteinTag: 'seafood',
  },
  {
    id: 'otter',
    name: '抱貝殼海獺',
    category: 'food',
    sprite: '/assets/animals/otter.png',
    triggerLabel: '魚肉 / 海鮮',
    unlockHint: '常吃富含 Omega-3 的鮭魚或鯖魚會吸引海獺仰泳',
    zone: 'pond',
    proteinTag: 'seafood',
  },
  {
    id: 'kingfisher',
    name: '藍羽翠鳥',
    category: 'food',
    sprite: '/assets/animals/kingfisher.png',
    triggerLabel: '魚肉 / 海鮮',
    unlockHint: '持續攝取新鮮魚貝海鮮會迎來閃耀藍羽的翠鳥',
    zone: 'pond',
    proteinTag: 'seafood',
  },

  // 植物性蛋白 (5)
  {
    id: 'rabbit',
    name: '奶油小兔',
    category: 'food',
    sprite: '/assets/animals/rabbit.png',
    triggerLabel: '豆腐 / 豆漿 / 毛豆',
    unlockHint: '記錄豆腐、無糖豆漿、毛豆、納豆或鷹嘴豆即可召喚',
    zone: 'pasture',
    proteinTag: 'plant_protein',
  },
  {
    id: 'shiba-inu',
    name: '微笑柴犬',
    category: 'food',
    sprite: '/assets/animals/shiba-inu.png',
    triggerLabel: '植物蛋白',
    unlockHint: '常吃無糖豆漿與豆腐等清爽植物蛋白會吸引柴犬',
    zone: 'pasture',
    proteinTag: 'plant_protein',
  },
  {
    id: 'corgi',
    name: '活力柯基犬',
    category: 'food',
    sprite: '/assets/animals/corgi.png',
    triggerLabel: '植物蛋白',
    unlockHint: '補充毛豆、鷹嘴豆或豆製品會召喚短腿小柯基',
    zone: 'pasture',
    proteinTag: 'plant_protein',
  },
  {
    id: 'calico-cat',
    name: '胖胖三花貓',
    category: 'food',
    sprite: '/assets/animals/calico-cat.png',
    triggerLabel: '植物蛋白',
    unlockHint: '吃溫和的豆腐與豆漿料理會吸引圓滾滾三花貓來曬太陽',
    zone: 'pasture',
    proteinTag: 'plant_protein',
  },
  {
    id: 'pigeon',
    name: '散步小鴿子',
    category: 'food',
    sprite: '/assets/animals/pigeon.png',
    triggerLabel: '植物蛋白',
    unlockHint: '記錄豆類與植物蛋白點心會引來悠閒散步的小鴿子',
    zone: 'pasture',
    proteinTag: 'plant_protein',
  },

  // === 二、達成健康里程碑解鎖：稀有動物園獎勵動物（24 隻） ===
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
    unlockHint: '同一天同時攝取優質蛋白質與蔬菜／水果即可解鎖羊駝',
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
    triggerLabel: '累計運動 2 次',
    unlockHint: '累計完成 2 次運動或達標步數即可邀請紅熊貓入住',
    zone: 'pasture',
    milestoneKey: 'workout_2',
  },
  {
    id: 'sloth',
    name: '佛系樹懶',
    category: 'zoo',
    sprite: '/assets/animals/sloth.png',
    triggerLabel: '連續打卡 2 天',
    unlockHint: '連續 2 天打開牧場記錄飲食、體重或運動即可結交樹懶',
    zone: 'pasture',
    milestoneKey: 'streak_2',
  },
  {
    id: 'panda',
    name: '圓滾滾大熊貓',
    category: 'zoo',
    sprite: '/assets/animals/panda.png',
    triggerLabel: '圖鑑收集 4 種',
    unlockHint: '圖鑑累積解鎖 4 種不同動物即可迎來國寶大熊貓',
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
    id: 'harp-seal',
    name: '豎琴小海豹',
    category: 'zoo',
    sprite: '/assets/animals/harp-seal.png',
    triggerLabel: '累計運動 3 次',
    unlockHint: '累計完成 3 次運動打卡即可邀請白呼呼的豎琴小海豹',
    zone: 'pond',
    milestoneKey: 'workout_3',
  },
  {
    id: 'meerkat',
    name: '哨兵狐獴',
    category: 'zoo',
    sprite: '/assets/animals/meerkat.png',
    triggerLabel: '記錄體重 3 次',
    unlockHint: '累計記錄體重 3 次（不看數字高低）即可結交狐獴小哨兵',
    zone: 'pasture',
    milestoneKey: 'weight_3',
  },
  {
    id: 'quokka',
    name: '微笑短尾矮袋鼠',
    category: 'zoo',
    sprite: '/assets/animals/quokka.png',
    triggerLabel: '圖鑑收集 6 種',
    unlockHint: '圖鑑累積解鎖 6 種不同動物即可迎來最愛笑的矮袋鼠',
    zone: 'pasture',
    milestoneKey: 'animals_6',
  },
  {
    id: 'peacock',
    name: '開屏孔雀',
    category: 'zoo',
    sprite: '/assets/animals/peacock.png',
    triggerLabel: '牧場達 Lv.3',
    unlockHint: '持續打卡讓牧場升級到 Lv.3 即可解鎖華麗開屏孔雀',
    zone: 'pasture',
    milestoneKey: 'level_3',
  },
  {
    id: 'sugar-glider',
    name: '蜜袋鼯',
    category: 'zoo',
    sprite: '/assets/animals/sugar-glider.png',
    triggerLabel: '種出 5 種蔬果',
    unlockHint: '在左側農田同時種出 5 種不同蔬菜水果即可吸引蜜袋鼯',
    zone: 'pasture',
    milestoneKey: 'crops_5',
  },
  {
    id: 'budgie',
    name: '虎皮鸚鵡',
    category: 'zoo',
    sprite: '/assets/animals/budgie.png',
    triggerLabel: '累計記錄 8 餐',
    unlockHint: '累計誠實記錄 8 筆飲食即可迎來翠綠活潑的虎皮鸚鵡',
    zone: 'pasture',
    milestoneKey: 'meals_8',
  },
  {
    id: 'ferret',
    name: '好奇雪貂',
    category: 'zoo',
    sprite: '/assets/animals/ferret.png',
    triggerLabel: '圖鑑收集 10 種',
    unlockHint: '圖鑑累積解鎖 10 種不同動物即可邀請可愛長條雪貂',
    zone: 'pasture',
    milestoneKey: 'animals_10',
  },
  {
    id: 'owl',
    name: '夜語貓頭鷹',
    category: 'zoo',
    sprite: '/assets/animals/owl.png',
    triggerLabel: '牧場達 Lv.4',
    unlockHint: '持續累積經驗讓牧場升級到 Lv.4 即可解鎖守護貓頭鷹',
    zone: 'pasture',
    milestoneKey: 'level_4',
  },
  {
    id: 'puffin',
    name: '彩喙海鸚',
    category: 'zoo',
    sprite: '/assets/animals/puffin.png',
    triggerLabel: '累計運動 5 次',
    unlockHint: '累計完成 5 次運動打卡即可邀請超萌彩喙海鸚入住池畔',
    zone: 'pond',
    milestoneKey: 'workout_5',
  },
  {
    id: 'platypus',
    name: '呆萌鴨嘴獸',
    category: 'zoo',
    sprite: '/assets/animals/platypus.png',
    triggerLabel: '記錄體重 5 次',
    unlockHint: '累計記錄體重 5 次即可在池塘遇見稀有的鴨嘴獸夥伴',
    zone: 'pond',
    milestoneKey: 'weight_5',
  },
  {
    id: 'dolphin',
    name: '藍海豚',
    category: 'zoo',
    sprite: '/assets/animals/dolphin.png',
    triggerLabel: '累計記錄 12 餐',
    unlockHint: '累計誠實記錄 12 筆飲食即可邀請藍海豚來到牧場池塘',
    zone: 'pond',
    milestoneKey: 'meals_12',
  },
  {
    id: 'toucan',
    name: '熱帶巨嘴鳥',
    category: 'zoo',
    sprite: '/assets/animals/toucan.png',
    triggerLabel: '圖鑑收集 15 種',
    unlockHint: '圖鑑累積解鎖 15 種不同動物即可解鎖繽紛熱帶巨嘴鳥',
    zone: 'pasture',
    milestoneKey: 'animals_15',
  },
  {
    id: 'kiwi',
    name: '紐西蘭奇異鳥',
    category: 'zoo',
    sprite: '/assets/animals/kiwi.png',
    triggerLabel: '連續打卡 5 天',
    unlockHint: '連續 5 天造訪並打卡照顧牧場即可迎來超稀有奇異鳥',
    zone: 'pasture',
    milestoneKey: 'streak_5',
  },
  {
    id: 'beluga',
    name: '微笑小白鯨',
    category: 'zoo',
    sprite: '/assets/animals/beluga.png',
    triggerLabel: '累計運動 8 次',
    unlockHint: '累計完成 8 次運動打卡即可邀請溫柔微笑的小白鯨',
    zone: 'pond',
    milestoneKey: 'workout_8',
  },
  {
    id: 'calico-cat-sitting',
    name: '守護坐姿三花貓',
    category: 'zoo',
    sprite: '/assets/animals/calico-cat-sitting.png',
    triggerLabel: '復活夥伴 / Lv.6',
    unlockHint: '透過運動成功復活 1 隻生靈區夥伴，或牧場達 Lv.6 即可解鎖',
    zone: 'pasture',
    milestoneKey: 'revive_or_level_6',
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
  alreadyDiscovered: Set<string>,
): FarmCreatureSpec | null {
  const candidates = FOOD_CREATURES.filter((c) => c.proteinTag === tag);
  if (candidates.length === 0) return null;
  // Always prioritize an undiscovered animal first so players steadily collect all 21 food animals!
  const unseen = candidates.find((c) => !alreadyDiscovered.has(c.id));
  if (unseen) return unseen;
  // Once all in this category are discovered, pick one randomly to keep the ranch lively
  return candidates[Math.floor(Math.random() * candidates.length)];
}
