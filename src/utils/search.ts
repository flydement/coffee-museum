import { TOTAL_CATALOG_COUNT } from '../data/coffeesCore.ts'
import type { AppView, AtlasSection, CoffeeExhibit } from '../types/coffee'
import { getEquipmentGroupForMethod } from './equipment.ts'

export interface MuseumShortcutItem {
  id: string
  kind: 'hall' | 'atlas'
  title: string
  subtitle: string
  keywords: string[]
  view: AppView
  atlasSection?: AtlasSection
}

export const MUSEUM_SHORTCUT_ITEMS: MuseumShortcutItem[] = [
  {
    id: 'hall-curator',
    kind: 'hall',
    title: '风味策展台',
    subtitle: '情境点单 · 四维风味滑块与今日盲盒',
    keywords: ['首页', '策展', '推荐', '盲盒', '滑块', 'curator'],
    view: 'curator',
  },
  {
    id: 'hall-gallery',
    kind: 'hall',
    title: '世界咖啡馆藏展厅',
    subtitle: `${TOTAL_CATALOG_COUNT} 款永久馆藏按器具 / 烘焙度检索与双豆对比`,
    keywords: ['展厅', '全部', '清单', '对比', '器具', 'gallery'],
    view: 'gallery',
  },
  {
    id: 'hall-studio',
    kind: 'hall',
    title: '沉浸式冲煮工坊',
    subtitle: '15 种动态器具实时计时、虚拟秤重与语音播报',
    keywords: ['冲煮', '计时器', '手冲', '拉花', '马克杯', '免滤纸', 'studio', 'brew'],
    view: 'studio',
  },
  {
    id: 'atlas-map',
    kind: 'atlas',
    title: '世界咖啡种植带地图',
    subtitle: '风味博物 · 探索全球产区海拔与风土签名',
    keywords: ['地图', '产区', '咖啡带', 'map', 'origin', 'atlas'],
    view: 'atlas',
    atlasSection: 'map',
  },
  {
    id: 'atlas-wheel',
    kind: 'atlas',
    title: '交互式风味轮与粉水比计算器',
    subtitle: '风味博物 · 六大香气家族与 9 大冲煮品类粉水/咖啡因估算',
    keywords: ['风味轮', '计算器', '粉水比', '咖啡因', '免滤纸', '马克杯', '冰手冲', '爱乐压', '摩卡壶', 'wheel', 'ratio'],
    view: 'atlas',
    atlasSection: 'wheel',
  },
  {
    id: 'atlas-craft',
    kind: 'atlas',
    title: '烘焙度曲线与处理法图鉴',
    subtitle: '风味博物 · 浅烘到深烘演变及水洗/日晒/蜜处理对比',
    keywords: ['烘焙', '处理法', '水洗', '日晒', '蜜处理', 'roast', 'process'],
    view: 'atlas',
    atlasSection: 'craft',
  },
  {
    id: 'atlas-troubleshoot',
    kind: 'atlas',
    title: '冲煮翻车诊断室',
    subtitle: '风味博物 · 过酸/过苦/水感/通道效应一键排错',
    keywords: ['翻车', '诊断', '苦涩', '太酸', '排错', 'troubleshoot'],
    view: 'atlas',
    atlasSection: 'troubleshoot',
  },
  {
    id: 'atlas-quiz',
    kind: 'atlas',
    title: '馆长快问快答挑战',
    subtitle: '风味博物 · 精品咖啡知识问答解锁学者徽章',
    keywords: ['问答', '挑战', '测验', '徽章', 'quiz', 'trivia'],
    view: 'atlas',
    atlasSection: 'quiz',
  },
  {
    id: 'hall-archive',
    kind: 'hall',
    title: '我的个人品鉴馆藏',
    subtitle: '个人风味画像、想喝清单、明信片导出与 JSON 备份',
    keywords: ['馆藏', '记录', '明信片', '备份', '想喝', 'archive'],
    view: 'archive',
  },
]

const INDEXED_SHORTCUTS = MUSEUM_SHORTCUT_ITEMS.map((item) => ({
  item,
  haystack: `${item.title} ${item.subtitle} ${item.keywords.join(' ')}`.toLowerCase(),
}))

export interface QuickSearchResult {
  exhibits: CoffeeExhibit[]
  totalExhibits: number
  shortcuts: MuseumShortcutItem[]
}

const SEARCH_SYNONYMS: Record<string, string[]> = {
  艺伎: ['瑰夏', 'geisha'],
  瑰夏: ['艺伎', 'geisha'],
  脏咖: ['dirty'],
  dirty: ['脏咖'],
  澳白: ['flat white', '馥芮白'],
  馥芮白: ['澳白', 'flat white'],
  冷萃: ['cold brew', '冰滴'],
  浓缩: ['espresso'],
  拿铁: ['latte'],
  抹茶: ['matcha'],
  蛋咖: ['蛋咖啡', 'phin'],
  百花蜜: ['蜜处理', '野蜜', '普洱'],
  浅中烘: ['中浅烘'],
  浅中烘焙: ['中浅烘', '浅中烘焙'],
  花魁: ['hambela', '古吉'],
  鸳鸯: ['yuanyang', '港式'],
  青提: ['muscat', '葡萄'],
  汤力: ['tonic'],
  玛奇朵: ['macchiato'],
  莫扎特: ['mozart', '葡萄干蜜', '音乐家'],
  天堂庄园: ['el paraiso', '荔枝兰'],
  可纳: ['kona', '夏威夷'],
  夏威夷: ['kona', '可纳'],
  开心果: ['pistachio', '西西里'],
  magic: ['魔法', '墨尔本'],
  魔法: ['magic', '墨尔本'],
  大黄蜂: ['bumble', '蜂蜜橙'],
  bumble: ['大黄蜂', '蜂蜜橙'],
  冰博克: ['eisbock', '厚乳'],
  白桃乌龙: ['peach oolong', '冰摇'],
  炼乳: ['sua da', 'condensed milk'],
  西贡: ['saigon', '越南'],
  黄波旁: ['yellow bourbon', '巴西'],
  圆豆: ['peaberry', 'pb', '乞力马扎罗', '坦桑尼亚'],
  乞力马扎罗: ['kilimanjaro', '坦桑尼亚', '圆豆'],
  黑糖: ['brown sugar', '肉桂'],
  越南壶: ['越南滴漏壶', 'phin', '滴漏'],
  越南滴漏壶: ['越南壶', 'phin', '滴漏'],
  法式壶: ['法压壶', '法式压滤壶', 'french press'],
  法压壶: ['法式壶', '法式压滤壶', 'french press'],
  意式咖啡机: ['意式机', '半自动', '浓缩'],
  意式机: ['意式咖啡机', '半自动', '浓缩'],
  手冲壶: ['v60', 'chemex', '手冲'],
  海盐咖啡: ['顺化', 'muoi', '海盐奶霜'],
  顺化: ['muoi', '海盐奶霜', '越南'],
  椰奶咖啡: ['椰奶冰沙', 'cot dua', '越南'],
  白咖啡: ['bac xiu', '越南'],
  焙茶: ['hojicha', '京都', '炭焙'],
  hojicha: ['焙茶', '京都'],
  可塔朵: ['cortado'],
  cortado: ['可塔朵'],
  果丁丁: ['gedeb', '耶加'],
  薇薇特南果: ['huehuetenango', '危地马拉'],
  罗马人: ['romano', '青柠冰浓缩'],
  雪莉桶: ['sherry', '洪都拉斯', '威士忌'],
  兰姆桶: ['rum', '朗姆桶', '橡木桶'],
  贝多芬: ['beethoven', '音乐家'],
  肖邦: ['chopin', '音乐家'],
  巴赫: ['bach', '音乐家'],
  孟连: ['云南', '蜜处理'],
  希爪: ['sidra', '厄瓜多尔'],
  sidra: ['希爪', '厄瓜多尔'],
  阿里山: ['alishan', '台湾', '乌龙'],
  低因: ['decaf', '甘蔗低因', '无咖啡因'],
  decaf: ['低因', '甘蔗低因'],
  邦邦: ['bombon', '西班牙', '炼乳'],
  欧蕾: ['au lait', '巴黎', '牛奶'],
  比切林: ['bicerin', '都灵', '热巧'],
  拉夫: ['raf', '莫斯科', '香草奶油'],
  黑芝麻: ['black sesame', '竹炭'],
  提拉米苏: ['tiramisu', '马斯卡彭'],
  焦糖布蕾: ['brulee', '脆壳'],
  南瓜: ['pumpkin', '香料'],
  怡保: ['ipoh', '南洋'],
  氮气: ['nitro', '瀑布冷萃'],
  新奥尔良: ['nola', '菊苣'],
  nola: ['新奥尔良', '菊苣'],
  咖啡冻: ['jelly', '布丁'],
  '400次': ['dalgona', '焦糖奶盖'],
  dalgona: ['400次', '焦糖奶盖'],
  酸梅: ['plum', '乌梅'],
  牛油果: ['avocado', '鳄梨'],
  杨枝甘露: ['mango', '芒果柚子'],
  酸奶: ['yogurt', '河内'],
  古巴: ['cubano', '焦糖油脂'],
  热沙: ['sand', '土耳其'],
  新手: ['新手友好', '零翻车', '聪明杯', '马克杯直冲'],
  零失败: ['新手友好', '零翻车', '聪明杯', '马克杯直冲'],
  入门: ['新手友好', '马克杯直冲'],
  简单: ['新手友好', '零翻车', '马克杯直冲'],
  冰饮: ['冷饮', '冰'],
  免滤纸: ['无滤纸', '不需要滤纸', '马克杯直冲', '杯泡'],
  无滤纸: ['免滤纸', '不需要滤纸', '马克杯直冲', '杯泡'],
  不需要滤纸: ['免滤纸', '无滤纸', '马克杯直冲', '杯泡'],
  杯子: ['马克杯直冲', '杯子直冲', '杯泡', '免滤纸'],
  杯子冲: ['马克杯直冲', '杯泡', '免滤纸'],
  杯泡: ['马克杯直冲', 'tubruk', '免滤纸'],
  马克杯: ['马克杯直冲', '免滤纸', '杯泡'],
  杯测: ['杯测法', 'cupping', '免滤纸'],
  懒人: ['马克杯直冲', '免滤纸', '新手友好', '聪明杯'],
  零器具: ['马克杯直冲', '免滤纸'],
  临沧: ['云南', '红蜜'],
  爪哇: ['印尼', '印度尼西亚', 'tubruk', '古法杯泡'],
  tubruk: ['爪哇', '古法杯泡', '免滤纸'],
}

function expandTokenAliases(token: string): string[] {
  const aliases = SEARCH_SYNONYMS[token]
  return aliases ? [token, ...aliases] : [token]
}

/**
 * Shared multi-token AND + synonym matcher used by MuseumGallery & TastingArchive inline search bars.
 */
export function matchesCatalogQuery(haystack: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return true
  const lower = haystack.toLowerCase()
  const tokens = q.split(/\s+/).filter(Boolean)
  return tokens.every((token) =>
    expandTokenAliases(token).some((alias) => lower.includes(alias))
  )
}

interface IndexedExhibit {
  coffee: CoffeeExhibit
  name: string
  en: string
  no: string
  origin: string
  method: string
  roast: string
  process: string
  difficulty: string
  temperature: string
  notes: string
  haystack: string
}

const exhibitIndexCache = new WeakMap<readonly CoffeeExhibit[], IndexedExhibit[]>()

function getIndexedExhibits(exhibits: readonly CoffeeExhibit[]): IndexedExhibit[] {
  const cached = exhibitIndexCache.get(exhibits)
  if (cached) return cached

  const indexed = exhibits.map((coffee) => {
    const equipGroup = getEquipmentGroupForMethod(coffee.method)
    const name = coffee.name.toLowerCase()
    const en = coffee.englishName.toLowerCase()
    const no = coffee.exhibitNo.toLowerCase()
    const origin = coffee.origin.toLowerCase()
    const method = `${coffee.methodLabel} ${equipGroup.label} ${equipGroup.keywords.join(' ')}`.toLowerCase()
    const category = coffee.category.toLowerCase()
    const roast = coffee.roast.toLowerCase()
    const process = coffee.process.toLowerCase()
    const difficulty = coffee.recipe.difficulty.toLowerCase()
    const temperature = coffee.temperature.toLowerCase()
    const notes = coffee.flavorNotes.join(' ').toLowerCase()
    const subtitle = coffee.subtitle.toLowerCase()
    const haystack = `${name} ${en} ${no} ${origin} ${method} ${category} ${roast} ${process} ${difficulty} ${temperature} ${notes} ${subtitle}`
    return {
      coffee,
      name,
      en,
      no,
      origin,
      method,
      roast,
      process,
      difficulty,
      temperature,
      notes,
      haystack,
    }
  })

  exhibitIndexCache.set(exhibits, indexed)
  return indexed
}

export function searchMuseumCatalog(
  query: string,
  exhibits: readonly CoffeeExhibit[],
  limit = 8
): QuickSearchResult {
  const q = query.trim().toLowerCase()
  if (!q) {
    return {
      exhibits: exhibits.slice(0, 6),
      totalExhibits: exhibits.length,
      shortcuts: MUSEUM_SHORTCUT_ITEMS,
    }
  }

  const tokens = q.split(/\s+/).filter(Boolean)
  const tokenAliases = tokens.map((token) => ({
    token,
    aliases: expandTokenAliases(token),
  }))

  const indexedExhibits = getIndexedExhibits(exhibits)
  const allScored: { coffee: CoffeeExhibit; score: number }[] = []

  for (const entry of indexedExhibits) {
    if (
      !tokenAliases.every(({ aliases }) =>
        aliases.some((alias) => entry.haystack.includes(alias))
      )
    ) {
      continue
    }

    let score = 10
    for (const { token, aliases } of tokenAliases) {
      if (entry.no === token || entry.name.startsWith(token)) score += 65
      else if (entry.name.includes(token)) score += 48
      else if (aliases.some((term) => entry.name.includes(term))) score += 32

      if (entry.en.includes(token)) score += 28
      else if (aliases.some((term) => entry.en.includes(term))) score += 18

      if (entry.notes.includes(token)) score += 26
      else if (aliases.some((term) => entry.notes.includes(term))) score += 14

      if (entry.origin.includes(token)) score += 22
      else if (aliases.some((term) => entry.origin.includes(term))) score += 12

      if (entry.method.includes(token)) score += 22
      else if (aliases.some((term) => entry.method.includes(term))) score += 14

      if (entry.process.includes(token) || entry.roast.includes(token)) score += 16
      else if (aliases.some((term) => entry.process.includes(term) || entry.roast.includes(term))) score += 10

      if (entry.difficulty.includes(token) || entry.temperature.includes(token)) score += 18
      else if (aliases.some((term) => entry.difficulty.includes(term) || entry.temperature.includes(term))) {
        score += 12
      }
    }
    allScored.push({ coffee: entry.coffee, score })
  }

  allScored.sort((a, b) => b.score - a.score)
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 0
  const scoredExhibits = allScored.slice(0, safeLimit).map((item) => item.coffee)

  const matchedShortcuts = INDEXED_SHORTCUTS.filter(({ haystack }) =>
    tokenAliases.every(({ aliases }) =>
      aliases.some((alias) => haystack.includes(alias))
    )
  ).map(({ item }) => item)

  return {
    exhibits: scoredExhibits,
    totalExhibits: allScored.length,
    shortcuts: matchedShortcuts,
  }
}
