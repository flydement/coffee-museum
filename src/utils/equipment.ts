import type { BrewMethod, CoffeeExhibit, EquipmentFilterId } from '../types/coffee'

export type { EquipmentFilterId }

export interface EquipmentFilterGroup {
  id: Exclude<EquipmentFilterId, 'all'>
  label: string
  subtitle: string
  methods: readonly BrewMethod[]
  iconMethod: BrewMethod
  keywords: readonly string[]
}

export const EQUIPMENT_FILTER_GROUPS: readonly EquipmentFilterGroup[] = [
  {
    id: 'mug',
    label: '马克杯直冲',
    subtitle: '免滤纸 · 仅需杯子+热水',
    methods: ['mug'],
    iconMethod: 'mug',
    keywords: [
      '马克杯',
      '马克杯直冲',
      '杯子',
      '杯子直冲',
      '杯泡',
      '免滤纸',
      '无滤纸',
      '不需要滤纸',
      '零器具',
      '懒人',
      '杯测直冲',
      'tubruk',
      'mug',
    ],
  },
  {
    id: 'pourover',
    label: '手冲壶',
    subtitle: 'V60 / Chemex 滤杯',
    methods: ['v60', 'chemex'],
    iconMethod: 'v60',
    keywords: ['手冲壶', '手冲', '滤杯', 'v60', 'chemex', '法兰绒'],
  },
  {
    id: 'espresso-machine',
    label: '意式咖啡机',
    subtitle: '9 Bar 浓缩与奶咖',
    methods: ['espresso', 'milk'],
    iconMethod: 'milk',
    keywords: ['意式咖啡机', '意式机', '半自动', '浓缩机', '拉花', 'espresso'],
  },
  {
    id: 'phin',
    label: '越南滴漏壶',
    subtitle: 'Phin 金属慢滴',
    methods: ['phin'],
    iconMethod: 'phin',
    keywords: ['越南壶', '越南滴漏壶', '滴漏壶', 'phin', '越南', '顺化', '西贡', '河内'],
  },
  {
    id: 'frenchpress',
    label: '法式压滤壶',
    subtitle: '全浸泡金属滤网',
    methods: ['frenchpress'],
    iconMethod: 'frenchpress',
    keywords: ['法式壶', '法压壶', '法式压滤壶', 'french press', '压滤'],
  },
  {
    id: 'cold-bar',
    label: '冰滴 / 特调杯',
    subtitle: '冷萃、Dirty 与冰摇',
    methods: ['coldbrew', 'dirty', 'iced'],
    iconMethod: 'dirty',
    keywords: ['冰滴', '冷萃壶', '雪克壶', '冰摇', '特调', 'dirty'],
  },
  {
    id: 'moka',
    label: '意式摩卡壶',
    subtitle: '经典八角微压',
    methods: ['moka'],
    iconMethod: 'moka',
    keywords: ['摩卡壶', '八角壶', 'moka'],
  },
  {
    id: 'syphon',
    label: '复古虹吸壶',
    subtitle: '真空明火剧场',
    methods: ['syphon'],
    iconMethod: 'syphon',
    keywords: ['虹吸壶', '虹吸', '赛风壶', 'syphon'],
  },
  {
    id: 'clever',
    label: '聪明杯',
    subtitle: '底阀浸泡零翻车',
    methods: ['clever'],
    iconMethod: 'clever',
    keywords: ['聪明杯', 'clever', '底阀'],
  },
  {
    id: 'aeropress',
    label: '爱乐压',
    subtitle: '空气压力快萃',
    methods: ['aeropress'],
    iconMethod: 'aeropress',
    keywords: ['爱乐压', 'aeropress'],
  },
  {
    id: 'turkish',
    label: '土耳其铜壶',
    subtitle: 'Cezve 明火慢煮',
    methods: ['turkish'],
    iconMethod: 'turkish',
    keywords: ['土耳其壶', '土耳其铜壶', '铜壶', 'cezve'],
  },
] as const

const EQUIPMENT_BY_METHOD = new Map<BrewMethod, EquipmentFilterGroup>()
const METHODS_BY_FILTER_ID = new Map<
  Exclude<EquipmentFilterId, 'all'>,
  ReadonlySet<BrewMethod>
>()

for (const group of EQUIPMENT_FILTER_GROUPS) {
  METHODS_BY_FILTER_ID.set(group.id, new Set(group.methods))
  for (const method of group.methods) {
    EQUIPMENT_BY_METHOD.set(method, group)
  }
}

export function getEquipmentGroupForMethod(method: BrewMethod): EquipmentFilterGroup {
  return EQUIPMENT_BY_METHOD.get(method) ?? EQUIPMENT_FILTER_GROUPS[0]
}

export function matchesEquipmentFilter(
  coffee: Pick<CoffeeExhibit, 'method'>,
  filterId: EquipmentFilterId
): boolean {
  if (filterId === 'all') return true
  const methodSet = METHODS_BY_FILTER_ID.get(filterId)
  return methodSet ? methodSet.has(coffee.method) : true
}
