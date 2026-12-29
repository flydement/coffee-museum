export interface OriginRegion {
  id: string
  name: string
  englishName: string
  continent: '非洲' | '亚洲' | '中美洲与加勒比' | '南美洲' | '欧洲与地中海' | '太平洋与大洋洲'
  x: number // SVG map x (0..900)
  y: number // SVG map y (0..420)
  labelDx: number // Horizontal offset from pin center for collision-free label
  labelDy: number // Vertical offset from pin center for collision-free label
  labelAnchor: 'start' | 'middle' | 'end'
  altitudeMidM?: number // Representative numeric altitude (meters) for altitude ruler
  altitude: string
  climate: string
  varieties: string
  signatureFlavor: string
  story: string
  matchKeywords: string[]
}

export interface ProcessGuide {
  id: string
  name: string
  englishName: string
  tagline: string
  sweetness: number
  clarity: number
  body: number
  description: string
  matchKeywords: string[]
}

export interface RoastStage {
  level: number
  name: string
  tempRange: string
  milestone: string
  beanColor: string
  flavorSummary: string
  brewTip: string
}

export interface CoffeeTriviaQuestion {
  id: string
  question: string
  options: string[]
  correctIndex: number
  explanation: string
  category: string
}

export interface BrewTroubleshootCase {
  id: string
  symptom: string
  englishTag: string
  diagnosis: string
  rootCause: string
  fixes: {
    lever: string
    action: string
  }[]
  practiceExhibitId: string
}

export interface FlavorWheelFamily {
  id: string
  name: string
  englishName: string
  color: string
  lightColor: string
  subNotes: string[]
  description: string
  matchKeywords: string[]
}

export const COFFEE_ORIGINS: OriginRegion[] = [
  {
    id: 'ethiopia',
    name: '埃塞俄比亚 · 耶加雪菲',
    englishName: 'Ethiopia · Yirgacheffe',
    continent: '非洲',
    x: 525,
    y: 204,
    labelDx: 18,
    labelDy: -3,
    labelAnchor: 'start',
    altitudeMidM: 2000,
    altitude: '1,800 – 2,200 m',
    climate: '东非高地昼夜温差大',
    varieties: '埃塞原生种 (Heirloom)',
    signatureFlavor: '茉莉白花 · 柑橘 · 白桃 · 乌龙茶韵',
    story:
      '阿拉比卡咖啡的基因故乡，拥有数千种未完全命名的野生原生种。高海拔冷凉气候让咖啡樱桃缓慢成熟，积累出令人惊叹的清透花香。',
    matchKeywords: ['埃塞'],
  },
  {
    id: 'kenya',
    name: '东非高地 · 肯尼亚、坦桑尼亚与乌干达',
    englishName: 'Kenya · Tanzania · Uganda Rwenzori',
    continent: '非洲',
    x: 522,
    y: 229,
    labelDx: 18,
    labelDy: 10,
    labelAnchor: 'start',
    altitudeMidM: 1850,
    altitude: '1,650 – 2,050 m',
    climate: '赤道火山红土、乞力马扎罗雪山与鲁文佐里月亮山',
    varieties: 'SL28 / SL34 / 乞力马扎罗 PB 圆豆 / 鲁文佐里原生种',
    signatureFlavor: '黑加仑 · 黑醋栗 · 黑莓酒韵 · 红西柚汁感',
    story:
      '肯尼亚独有的 72 小时双重水洗工艺赋予 SL28 炸裂浆果酸质；坦桑尼亚乞力马扎罗珍稀 PB 圆豆与乌干达“月亮山”鲁文佐里高海拔日晒豆，共同绘出东非最浓烈的莓果风暴。',
    matchKeywords: ['肯尼亚', '坦桑尼亚', '乌干达'],
  },
  {
    id: 'rwanda',
    name: '大湖区 · 卢旺达、布隆迪与刚果（金）',
    englishName: 'Rwanda · Burundi · DR Congo Kivu',
    continent: '非洲',
    x: 500,
    y: 235,
    labelDx: -16,
    labelDy: 10,
    labelAnchor: 'end',
    altitudeMidM: 1875,
    altitude: '1,750 – 2,000 m',
    climate: '东非火山千丘湖岸高地',
    varieties: '高海拔红波旁 (Red Bourbon)',
    signatureFlavor: '血橙红茶 · 红醋栗 · 黑糖甜尾',
    story:
      '肥沃火山土壤与充沛湖风孕育出极具优雅红茶感与明亮浆果酸质的红波旁，是近年精品手冲与聪明杯的宝藏产区。湖对岸的刚果（金）与南邻布隆迪共享同一片火山高地。',
    matchKeywords: ['卢旺达', '布隆迪', '刚果'],
  },
  {
    id: 'india',
    name: '印度 · 马拉巴尔海岸',
    englishName: 'India · Malabar Coast',
    continent: '亚洲',
    x: 622,
    y: 196,
    labelDx: 0,
    labelDy: 20,
    labelAnchor: 'middle',
    altitudeMidM: 1275,
    altitude: '1,100 – 1,450 m',
    climate: '西南季风湿润海洋季风带',
    varieties: '肯特 (Kent) / S795 季风豆',
    signatureFlavor: '烤腰果 · 暖肉豆蔻 · 极低酸黑巧',
    story:
      '十九世纪帆船季风意外成就了独一无二的“季风风渍处理法”，使豆体金黄膨大、酸度归零、香料醇厚度惊艳。',
    matchKeywords: ['印度'],
  },
  {
    id: 'yemen',
    name: '也门 · 巴尼马塔里梯田',
    englishName: 'Yemen · Bani Mattar',
    continent: '亚洲',
    x: 556,
    y: 174,
    labelDx: 12,
    labelDy: -12,
    labelAnchor: 'start',
    altitudeMidM: 2200,
    altitude: '2,000 – 2,400 m',
    climate: '干旱高海拔石造梯田',
    varieties: '古老也门原生种 (Mattari)',
    signatureFlavor: '天然黑可可 · 无花果干 · 红酒肉桂',
    story:
      '十五世纪起便经红海摩卡港销往欧洲与奥斯曼帝国的咖啡圣地，“摩卡”一词正是源自也门摩卡港对天然黑巧风味豆的美称。',
    matchKeywords: ['也门'],
  },
  {
    id: 'vietnam',
    name: '中南半岛与南洋 · 越南、泰国与新加坡',
    englishName: 'Vietnam · Thailand · Singapore Nanyang',
    continent: '亚洲',
    x: 702,
    y: 190,
    labelDx: 16,
    labelDy: 4,
    labelAnchor: 'start',
    altitudeMidM: 1250,
    altitude: '800 – 1,650 m',
    climate: '中南半岛高原与南洋炭焙咖啡馆文化交融',
    varieties: '大叻阿拉比卡 × 邦美蜀精品罗布斯塔 / 清迈高地豆',
    signatureFlavor: '海盐奶霜 · 椰奶冰沙 · 提拉米苏蛋霜 · 南洋炭焙炼乳',
    story:
      '一只金属 Phin 滴漏壶串联起河内蛋咖啡、顺化海盐奶霜、西贡冰炼乳与酸奶滴漏，更延伸至曼谷泰式手标与新加坡 Kopi-C 等风情万种的南洋咖啡江湖。',
    matchKeywords: ['越南', '泰国', '曼谷', '新加坡', '怡保'],
  },
  {
    id: 'yunnan',
    name: '中国云南、台湾与海南 · 普洱、阿里山与兴隆',
    englishName: 'China · Yunnan · Taiwan · Hainan',
    continent: '亚洲',
    x: 682,
    y: 162,
    labelDx: 0,
    labelDy: -15,
    labelAnchor: 'middle',
    altitudeMidM: 1575,
    altitude: '1,200 – 1,750 m',
    climate: '北纬 23°–25° 云雾高山茶区与干热河谷',
    varieties: '铁皮卡 / 卡蒂姆精选 / 阿里山高山瑰夏',
    signatureFlavor: '百花野蜜 · 熟黄桃 · 乌龙滇红蜜茶回甘',
    story:
      '云南普洱百花蜜处理、孟连与临沧红蜜叠加中国台湾阿里山高山茶区孕育的乌龙蜜香瑰夏，共同勾勒出亚洲最具东方茶韵与野蜜甘甜的精品产区版图；海南兴隆则留着南洋归侨带回的糖炒罗布斯塔与布袋咖啡。',
    matchKeywords: ['云南', '普洱', '台湾', '阿里山', '海南'],
  },
  {
    id: 'sumatra',
    name: '马来群岛与巴新 · 苏门答腊、东帝汶与天堂鸟',
    englishName: 'Indonesia · Timor-Leste · Papua New Guinea',
    continent: '亚洲',
    x: 690,
    y: 234,
    labelDx: 0,
    labelDy: 21,
    labelAnchor: 'middle',
    altitudeMidM: 1500,
    altitude: '1,350 – 1,750 m',
    climate: '赤道火山雨林与瓦吉谷云雾高地',
    varieties: '铁皮卡 / Ateng / 巴新蓝山系铁皮卡',
    signatureFlavor: '75% 黑巧 · 雪松草本 · 焦糖蜜桃 · 丝绒醇厚',
    story:
      '苏门答腊标志性的“湿刨法 (Giling Basah)”赋予黄金曼特宁如红酒丝绒般的醇厚汤体，而东邻巴布亚新几内亚瓦吉谷西格里庄园则以干净焦糖草本韵闻名。',
    matchKeywords: ['苏门答腊', '印度尼西亚', '印尼', '爪哇', '巴布亚新几内亚', '东帝汶'],
  },
  {
    id: 'hawaii',
    name: '夏威夷 · 可纳火山岛',
    englishName: 'USA · Hawaii Kona Coast',
    continent: '太平洋与大洋洲',
    x: 92,
    y: 174,
    labelDx: 0,
    labelDy: -15,
    labelAnchor: 'middle',
    altitudeMidM: 650,
    altitude: '450 – 850 m',
    climate: '晨光晴朗、午后云雾遮荫的海岛火山斜坡',
    varieties: '可纳铁皮卡 (Kona Typica)',
    signatureFlavor: '烤夏威夷果 · 牛奶巧克力 · 红糖丝滑甜',
    story:
      '太平洋火山岛得天独厚的富矿熔岩土壤与“上午日照、下午云雾”的微气候，让可纳铁皮卡无需极高海拔也能绽放奶油坚果般的极度顺滑甘甜。',
    matchKeywords: ['夏威夷', '可纳'],
  },
  {
    id: 'panama',
    name: '巴拿马 · 波奎特火山谷',
    englishName: 'Panama · Boquete',
    continent: '中美洲与加勒比',
    x: 245,
    y: 202,
    labelDx: 30,
    labelDy: -4,
    labelAnchor: 'start',
    altitudeMidM: 1800,
    altitude: '1,650 – 1,950 m',
    climate: '巴鲁火山云雾微气候',
    varieties: '瑰夏 (Geisha)',
    signatureFlavor: '佛手柑 · 橙花 · 槐花蜜 · 香槟质感',
    story:
      '2004 年翡翠庄园在最佳巴拿马杯测赛中以瑰夏震惊世界，自此开创了全球精品咖啡对高海拔花香品种的极致追求。',
    matchKeywords: ['巴拿马'],
  },
  {
    id: 'costa-rica',
    name: '哥斯达黎加 · 塔拉珠',
    englishName: 'Costa Rica · Tarrazú',
    continent: '中美洲与加勒比',
    x: 234,
    y: 196,
    labelDx: -22,
    labelDy: 24,
    labelAnchor: 'end',
    altitudeMidM: 1700,
    altitude: '1,550 – 1,850 m',
    climate: '太平洋干湿季分明火山带',
    varieties: '卡杜拉 / 卡杜艾 / 莫扎特音乐家系列',
    signatureFlavor: '玫瑰葡萄干蜜 · 红糖果脯 · 烤杏仁脂香',
    story:
      '精妙绝伦的微型水洗处理厂发源地，擅长通过精确控制留存果胶比例与风靡全球的“莫扎特葡萄干蜜处理”雕琢如蜂蜜果脯般的圆润甜感。',
    matchKeywords: ['哥斯达黎加'],
  },
  {
    id: 'guatemala',
    name: '中美洲火山带 · 危地马拉、洪都拉斯与墨西哥',
    englishName: 'Guatemala · Honduras · Mexico · Nicaragua',
    continent: '中美洲与加勒比',
    x: 215,
    y: 182,
    labelDx: -16,
    labelDy: -22,
    labelAnchor: 'end',
    altitudeMidM: 1675,
    altitude: '1,400 – 1,900 m',
    climate: '活火山环抱的富矿中美洲高山云雾带',
    varieties: '波旁 / 萨尔瓦多帕卡马拉 / 洪都拉斯雪莉桶 / 墨西哥象豆',
    signatureFlavor: '牛奶可可 · 雪莉酒香 · 蜜渍甜橙 · 柔和榛果',
    story:
      '中美洲火山浮石土壤既排水良好又富含矿物质，孕育出危地马拉安提瓜、洪都拉斯雪莉酒桶过桶豆、墨西哥恰帕斯象豆与尼加拉瓜爪哇尼卡等百花齐放的火山风味。',
    matchKeywords: ['危地马拉', '萨尔瓦多', '洪都拉斯', '墨西哥', '尼加拉瓜'],
  },
  {
    id: 'jamaica',
    name: '加勒比 · 牙买加蓝山与多米尼加',
    englishName: 'Jamaica Blue Mountain · Dominican Republic',
    continent: '中美洲与加勒比',
    x: 264,
    y: 176,
    labelDx: 18,
    labelDy: -18,
    labelAnchor: 'start',
    altitudeMidM: 1650,
    altitude: '1,500 – 1,800 m',
    climate: '加勒比海雾常年缭绕的陡坡',
    varieties: '传统蓝山铁皮卡',
    signatureFlavor: '绸缎般极度平衡 · 坚果奶油 · 熟苹果',
    story:
      '全世界唯一坚持用传统木桶封装出口的顶级法定产区。酸、甜、苦、香四维毫无棱角，是虹吸壶与吃茶馆的梦幻珍品。隔海相望的多米尼加中央山脉，则以柔和坚果甜感见长。',
    matchKeywords: ['牙买加', '多米尼加'],
  },
  {
    id: 'colombia',
    name: '安第斯云雾山脉 · 哥伦比亚、厄瓜多尔与秘鲁',
    englishName: 'Colombia · Ecuador Sidra · Peru · Bolivia',
    continent: '南美洲',
    x: 263,
    y: 222,
    labelDx: 22,
    labelDy: 10,
    labelAnchor: 'start',
    altitudeMidM: 1775,
    altitude: '1,600 – 2,050 m',
    climate: '安第斯山脉高海拔峡谷与云雾森林',
    varieties: '粉红波旁 / 厄瓜多尔希爪 Sidra / 秘鲁有机铁皮卡 / 甘蔗低因',
    signatureFlavor: '血橙红樱桃 · 覆盆子 · 安第斯蜜梨 · 太妃糖平衡',
    story:
      '绵延南美西岸的安第斯山脉以高海拔冷凉气候闻名：哥伦比亚粉红波旁与甘蔗低因、厄瓜多尔洛哈稀有希爪、秘鲁卡哈马卡与玻利维亚爪哇种皆绽放出水晶般甜润的果香。',
    matchKeywords: ['哥伦比亚', '厄瓜多尔', '秘鲁', '玻利维亚'],
  },
  {
    id: 'brazil',
    name: '巴西 · 喜拉多与米纳斯',
    englishName: 'Brazil · Cerrado & Minas',
    continent: '南美洲',
    x: 332,
    y: 268,
    labelDx: 0,
    labelDy: 20,
    labelAnchor: 'middle',
    altitudeMidM: 1175,
    altitude: '1,000 – 1,350 m',
    climate: '干燥晴朗的南美高原',
    varieties: '黄波旁 / 新世界',
    signatureFlavor: '烤榛果 · 黑可可 · 焦糖奶油 · 丰厚油脂',
    story:
      '世界第一大咖啡生产国，也是经典意式拼配不可或缺的基石。充足的日照晒出温暖圆润的坚果与巧克力基调。',
    matchKeywords: ['巴西'],
  },
  {
    id: 'mediterranean',
    name: '欧洲与地中海 · 咖啡器具摇篮',
    englishName: 'Italy · Vienna · Istanbul · Athens',
    continent: '欧洲与地中海',
    x: 492,
    y: 122,
    labelDx: 0,
    labelDy: -15,
    labelAnchor: 'middle',
    altitude: '咖啡文化与器具发源地',
    climate: '意式蒸汽 · 维也纳雪顶 · 奥斯曼铜壶',
    varieties: '浓缩拼配 / 土耳其超细粉 / 欧陆馆藏特调',
    signatureFlavor: '黄金虎斑油脂 · 绿豆蔻香料 · 都灵黑巧奶霜',
    story:
      '虽然不生长咖啡树，但伊斯坦布尔的铜壶、米兰的 9 Bar 意式浓缩与摩卡壶、都灵比切林与维也纳的奶油雪顶，共同塑造了人类近五百年的咖啡馆浪漫。',
    matchKeywords: ['意大利', '西班牙', '希腊', '爱尔兰', '维也纳', '巴黎', '土耳其', '雅典', '葡萄牙', '伦敦', '都灵', '北欧', '萨拉热窝'],
  },
  {
    id: 'malawi',
    name: '南部非洲 · 马拉维米苏库山',
    englishName: 'Malawi · Misuku Hills',
    continent: '非洲',
    x: 520,
    y: 262,
    labelDx: 18,
    labelDy: 8,
    labelAnchor: 'start',
    altitudeMidM: 1750,
    altitude: '1,500 – 2,000 m',
    climate: '东非大裂谷南端的凉爽山地',
    varieties: '瑰夏 (Geisha) / Agaro / 卡蒂姆',
    signatureFlavor: '蜜柑 · 伯爵红茶 · 白花 · 甘蔗甜',
    story:
      '马拉维北部的小农合作社种着一支与巴拿马瑰夏不同源流的瑰夏，花香更含蓄，像加了蜜的红茶，是用亲切价格认识这个品种的好去处。',
    matchKeywords: ['马拉维'],
  },
  {
    id: 'philippines',
    name: '菲律宾 · 八打雁利帕',
    englishName: 'Philippines · Lipa, Batangas',
    continent: '亚洲',
    x: 736,
    y: 206,
    labelDx: 16,
    labelDy: 6,
    labelAnchor: 'start',
    altitudeMidM: 450,
    altitude: '300 – 600 m',
    climate: '吕宋岛南部火山平原的湿热气候',
    varieties: '利比里卡 (Liberica) · 当地称 Barako',
    signatureFlavor: '熟菠萝蜜 · 烟熏木质 · 黑巧克力',
    story:
      '这里种的是少见的第三种咖啡利比里卡：树高、豆大、耐热。19 世纪利帕曾靠它繁荣一时，后来毁于叶锈病，如今小农正慢慢把老树种回来。',
    matchKeywords: ['菲律宾'],
  },
]

export const PROCESS_GUIDES: ProcessGuide[] = [
  {
    id: 'washed',
    name: '传统水洗法',
    englishName: 'Washed / Wet Process',
    tagline: '极高干净度 · 忠实呈现高海拔风土与明亮花酸',
    sweetness: 76,
    clarity: 96,
    body: 52,
    description:
      '去皮后经水槽发酵分解果胶再彻底洗净晾干。风味纯净通透如高山清泉，最适合展现瑰夏、肯尼亚与粉红波旁的优雅花果酸质。',
    matchKeywords: ['水洗'],
  },
  {
    id: 'natural',
    name: '全红果日晒',
    englishName: 'Natural / Dry Process',
    tagline: '浓郁热带果酱甜 · 饱满醇厚与微醺花蜜香',
    sweetness: 92,
    clarity: 74,
    body: 78,
    description:
      '保留完整咖啡果皮与果肉直接在高架床日晒干燥，果糖缓慢渗入生豆内核，带来熟白桃、莓果酱与烤榛果般的澎湃甜感。',
    matchKeywords: ['日晒'],
  },
  {
    id: 'honey',
    name: '蜜处理工艺',
    englishName: 'Honey / Pulped Natural',
    tagline: '水洗的优雅 × 日晒的红糖果脯甜润',
    sweetness: 90,
    clarity: 84,
    body: 76,
    description:
      '去除果皮但按比例保留黏滑香甜的果胶层晾晒（按保留程度分黄/红/黑蜜），入口自带古法红糖、葡萄干与焦糖布丁般的圆润感。',
    matchKeywords: ['蜜处理', '黑蜜'],
  },
  {
    id: 'wethulled',
    name: '苏门答腊湿刨法',
    englishName: 'Wet-Hulled / Giling Basah',
    tagline: '极低酸度 · 草本雪松与糖浆般厚重黑巧',
    sweetness: 74,
    clarity: 62,
    body: 95,
    description:
      '印尼雨林独创工艺：豆子在高含水率时提前脱去羊皮壳再二次晒干，形成迷人的蓝绿色生豆与深烘后无可替代的浓醇厚重感。',
    matchKeywords: ['湿刨'],
  },
  {
    id: 'anaerobic',
    name: '密闭厌氧与桶发酵',
    englishName: 'Anaerobic & Barrel-Aged',
    tagline: '当代风味魔法 · 玫瑰红酒与雪莉威士忌尾韵',
    sweetness: 88,
    clarity: 80,
    body: 74,
    description:
      '借鉴精品葡萄酒与威士忌酿造思路，在无氧不锈钢罐或雪莉橡木桶中精准控温发酵，创造出极具辨识度的黑李、玫瑰蜜与酒心巧克力香。',
    matchKeywords: ['厌氧', '橡木桶'],
  },
]

export const ROAST_STAGES: RoastStage[] = [
  {
    level: 1,
    name: '极浅烘 · Light Cinnamon',
    tempRange: '195 – 200 °C',
    milestone: '一爆初期出炉',
    beanColor: '#A9784F',
    flavorSummary: '最大程度保留原生花香、佛手柑与明亮柠檬酸质，几乎无烘焙苦味。',
    brewTip: '豆质紧实密度高，建议提高水温至 92–93°C 并略微拉大粉水比至 1:16。',
  },
  {
    level: 2,
    name: '浅烘 / 中浅烘 · City Roast',
    tempRange: '201 – 208 °C',
    milestone: '一爆中后段结束',
    beanColor: '#8B5935',
    flavorSummary: '花果香气与柑橘果酸达到甜美平衡，茶感清透、余韵甘甜。',
    brewTip: '手冲与冰闪萃黄金烘焙度，90–92°C 水温能兼顾香气上扬与圆润甜感。',
  },
  {
    level: 3,
    name: '中度烘焙 · Full City',
    tempRange: '209 – 215 °C',
    milestone: '焦糖化充分发展',
    beanColor: '#693D22',
    flavorSummary: '焦糖、烤杏仁、红糖与牛奶巧克力浮现，酸度柔和，受众最广。',
    brewTip: '百搭烘焙度！法压、虹吸、Chemex 与奶咖均能稳稳出彩，水温 90–92°C。',
  },
  {
    level: 4,
    name: '中深烘 · Vienna Roast',
    tempRange: '216 – 222 °C',
    milestone: '逼近二爆前夕',
    beanColor: '#4A2816',
    flavorSummary: '浓郁烤榛果、黑可可与丰沛油脂感，与牛奶、椰乳、冰淇淋绝配。',
    brewTip: '意式浓缩、澳白、卡布奇诺与 Dirty 的灵魂，萃取时注意防止过萃发涩。',
  },
  {
    level: 5,
    name: '深度烘焙 · French / Italian',
    tempRange: '223 – 230 °C',
    milestone: '二爆开启 · 表面微泛油光',
    beanColor: '#2E180E',
    flavorSummary: '几乎无酸、如 75% 黑巧与雪松烟熏般醇厚回甘，充满吃茶馆复古氛围。',
    brewTip: '豆体疏松极易溶出苦味！手冲务必降至 85°C 并调粗研磨、提前截流收口。',
  },
]

export const COFFEE_TRIVIA_QUESTIONS: CoffeeTriviaQuestion[] = [
  {
    id: 'q1',
    category: '冲煮科学',
    question: '手冲咖啡最开始的「闷蒸（Blooming）」步骤，最主要的物理作用是什么？',
    options: [
      '把咖啡粉彻底煮熟增加苦味',
      '排出新鲜咖啡粉中的二氧化碳，让后续水流均匀萃取',
      '快速降低滤杯温度防止烫嘴',
      '让滤纸吸收多余的咖啡油脂',
    ],
    correctIndex: 1,
    explanation:
      '烘焙后的新鲜咖啡豆内部封存了大量二氧化碳。闷蒸让气体充分释放，避免后续注水时气泡阻挡粉水接触导致萃取不均。',
  },
  {
    id: 'q2',
    category: '奶咖艺术',
    question: '制作拿铁或澳白打发牛奶时，牛奶的天然乳糖甜感在哪个温度区间达到巅峰？',
    options: ['35 – 42 °C', '55 – 62 °C', '75 – 82 °C', '90 – 95 °C 沸腾前'],
    correctIndex: 1,
    explanation:
      '55–62°C 是乳糖甜感最突出且蛋白质结构最丝滑的黄金区间；超过 70°C 蛋白质变性，容易出现“煮奶味”并失去甜润感。',
  },
  {
    id: 'q3',
    category: '精品豆单',
    question: '在 2004 年最佳巴拿马（BOP）杯测赛上一鸣惊人、被誉为“咖啡界香槟”的品种是？',
    options: ['铁皮卡 (Typica)', '卡蒂姆 (Catimor)', '瑰夏 (Geisha)', '罗布斯塔 (Robusta)'],
    correctIndex: 2,
    explanation:
      '翡翠庄园的巴拿马波奎特瑰夏以惊艳的佛手柑、橙花与白桃香气彻底改写了世界精品咖啡历史。',
  },
  {
    id: 'q4',
    category: '器具秘技',
    question: '使用意大利经典八角摩卡壶（Moka Pot）时，装填咖啡粉最关键的防翻车原则是？',
    options: [
      '像半自动意式机一样用力压实压紧',
      '自然装满粉槽并轻刮平整，切忌压粉',
      '下壶必须装冰水慢煮 15 分钟',
      '等咖啡猛烈喷气发出响声后再煮 2 分钟',
    ],
    correctIndex: 1,
    explanation:
      '摩卡壶只有约 1.5–2 Bar 温和蒸汽压力，压粉会导致压力过高、水流受阻甚至焦苦；用温热水起步并轻刮平整才是甘甜关键。',
  },
  {
    id: 'q5',
    category: '非遗文化',
    question: '以下哪一种咖啡冲煮文化在 2013 年被联合国教科文组织列入人类非物质文化遗产名录？',
    options: ['日式冰滴咖啡', '土耳其铜壶咖啡 (Turkish Coffee)', '美式滤泡壶', '爱乐压气压萃取'],
    correctIndex: 1,
    explanation:
      '传统土耳其咖啡（Cezve 铜壶极细粉慢煮与待客礼仪）传承超过五百年，象征着热情好客与慢节奏社交哲学。',
  },
  {
    id: 'q6',
    category: '风味化学',
    question: '冲煮深烘黄金曼特宁手冲时，为什么咖啡师通常会把水温降到 85°C 左右并调粗研磨？',
    options: [
      '为了省电节能',
      '深烘豆结构疏松溶出快，低温粗粉可避免萃出焦苦与木质涩味',
      '85°C 才能萃出强烈柑橘酸',
      '防止玻璃分享壶受热变形',
    ],
    correctIndex: 1,
    explanation:
      '深烘豆经过更长时间的高温脱水，细胞壁多孔脆弱。降低水温与调粗研磨可以柔和萃出黑巧焦糖甜感，大幅抑制过萃苦涩。',
  },
  {
    id: 'q7',
    category: '特调美学',
    question: '品尝一杯正宗的 Dirty（脏咖啡）时，咖啡师最推荐的喝法是？',
    options: [
      '插入吸管彻底搅拌均匀后慢慢喝',
      '不加冰块、不搅拌，3 分钟内大口饮下体验冷热与浓淡分层变化',
      '先静置半小时等完全变凉',
      '加满碎冰块并用勺子挖着喝',
    ],
    correctIndex: 1,
    explanation:
      'Dirty 的灵魂在于“冷热分层与浓郁渐变”——第一大口先是滚烫浓香油脂，随后冰镇鲜奶/燕麦奶涌入口腔，每一口都在变化。',
  },
  {
    id: 'q8',
    category: '工业设计',
    question: '哪一款由化学家于 1941 年发明的沙漏造型木领玻璃手冲壶，被纽约现代艺术博物馆（MoMA）列为永久藏品？',
    options: ['V60 锥形滤杯', 'Chemex 沙漏手冲壶', '法压壶', '爱乐压'],
    correctIndex: 1,
    explanation:
      '彼得·施伦鲍姆设计的 Chemex 融合了实验室烧瓶与包豪斯美学，凭借加厚滤纸带来极致纯净的口感，是设计与咖啡的双重传奇。',
  },
  {
    id: 'q9',
    category: '意式风味',
    question: '西班牙经典奶咖「可塔朵（Cortado）」名称源自西班牙语 Cortar（切割），它的标准浓缩与温奶比例大约是？',
    options: ['1 : 6', '1 : 4', '1 : 1', '1 : 10'],
    correctIndex: 2,
    explanation:
      '约 1:1 的等量温润微泡奶恰好“切开”浓缩过于尖锐的酸苦，却保留了饱满醇厚的咖啡本体风味。',
  },
  {
    id: 'q10',
    category: '冷萃美学',
    question: '日式急冷冰手冲（Flash Brew）相比 10 小时冷水浸泡冷萃（Cold Brew），最迷人的风味优势是？',
    options: [
      '咖啡因含量为零',
      '既有高温萃取出的明亮花果酸香，又通过冰块急冷瞬间锁香、清爽不氧化',
      '不需要任何滤纸',
      '味道一定更苦更厚重',
    ],
    correctIndex: 1,
    explanation:
      '许多精细的柑橘与白花酯类芳香物质只有在 90°C 以上才能充分溶解，直接滴落在冰块上瞬间冷却，兼顾了极高香气与冰爽口感。',
  },
  {
    id: 'q11',
    category: '风土产区',
    question: '以下哪项处理法是印度尼西亚苏门答腊曼特宁最具代表性的独特工艺？',
    options: ['肯尼亚双重水洗', '湿刨法 (Giling Basah)', '二氧化碳浸渍', '冷冻干燥法'],
    correctIndex: 1,
    explanation:
      '湿刨法在高含水率阶段脱去羊皮壳并二次晒干，赋予苏门答腊咖啡标志性的草本雪松、黑巧厚重质感与极低酸度。',
  },
  {
    id: 'q12',
    category: '甜品咖啡',
    question: '意大利经典甜品咖啡「阿芙佳朵（Affogato）」在意大利语中的字面意思是？',
    options: ['晨光初照', '淹没 / 溺水', '雪山之巅', '琥珀瀑布'],
    correctIndex: 1,
    explanation:
      'Affogato 意为“淹没”——指一颗冰凉扎实的香草 Gelato 被刚萃出的滚烫双份意式浓缩缓缓浇淋包裹，冰火交融。',
  },
  {
    id: 'q13',
    category: '咖啡历史',
    question: '人们常说的“摩卡（Mocha）”最初其实并不是指巧克力酱，而是源自哪里？',
    options: [
      '意大利米兰的一家百年甜品店',
      '15 世纪也门红海边著名的咖啡贸易港口“摩卡港”',
      '巴西最大的可可种植园名称',
      '法国宫廷咖啡师的姓氏',
    ],
    correctIndex: 1,
    explanation:
      '也门高地古法日晒豆经摩卡港销往世界，天生自带迷人的黑巧克力与香料风味，后世才衍生出加入巧克力调制的“摩卡拿铁”。',
  },
  {
    id: 'q14',
    category: '世界风情',
    question: '1946 年在河内诞生的越南国民名饮「河内蛋咖啡（Cà Phê Trứng）」，顶层如提拉米苏般绵密的金霜主要由什么打发而成？',
    options: [
      '蛋白与海盐',
      '无菌蛋黄、甜炼乳与少许香草/蜂蜜',
      '纯椰浆与椰糖',
      '马斯卡彭芝士与淡奶油',
    ],
    correctIndex: 1,
    explanation:
      '当年鲜奶稀缺，调酒师阮文江用蛋黄与甜炼乳高速打发出蓬松香甜的黄金蛋奶霜，完美托住了越南 Phin 滴漏黑咖的醇厚苦香。',
  },
  {
    id: 'q15',
    category: '特调原理',
    question: '制作经典「爱尔兰咖啡」时，往滚烫黑咖中先充分融化红糖除了调味，还有一个巧妙的物理作用是？',
    options: [
      '让咖啡迅速冷却结冰',
      '提高下层咖啡液密度，让顶层冰凉淡奶油稳稳漂浮不下沉',
      '中和掉全部咖啡因',
      '让杯壁自动产生气泡',
    ],
    correctIndex: 1,
    explanation:
      '糖分溶入咖啡提高了下层液体比重，配合勺背轻缓引流，即可让 6 分发冰凉动物鲜奶油如雪白浮云般平整漂浮在热咖之上。',
  },
  {
    id: 'q16',
    category: '奇趣工艺',
    question: '印度传奇豆种「季风马拉巴尔（Monsooned Malabar）」几乎毫无尖酸、口感如坚果丝绒，它的独特风味源自什么？',
    options: [
      '用海水直接煮熟咖啡豆',
      '将生豆敞开置于印度洋湿润季风中吹拂数月完成自然风渍',
      '在零下 30°C 冰川中冷冻半年',
      '烘焙时加入大量印度咖喱粉',
    ],
    correctIndex: 1,
    explanation:
      '大航海时代运往欧洲的印度咖啡豆在季风海运中受湿气影响膨胀成金黄色，意外造就了极低酸、高醇厚与暖香料尾韵的独特风味。',
  },
  {
    id: 'q17',
    category: '器具秘技',
    question: '使用「聪明杯（Clever Dripper）」冲煮精品咖啡时，世界冠军强烈推荐的防堵滤纸秘技是？',
    options: [
      '把咖啡粉磨成面粉一样细',
      '采用“先注热水、再倒咖啡粉”顺序，避免细粉提前沉底堵死滤纸',
      '不放滤纸直接倒进杯中',
      '必须使用冰水浸泡 3 小时',
    ],
    correctIndex: 1,
    explanation:
      '先注水再入粉能避免水流冲击把细粉压实到滤纸底部，放流下水速度会快且均匀得多，萃取出的茶汤格外干净甜润。',
  },
  {
    id: 'q18',
    category: '茶咖特调',
    question: '调制「宇治抹茶浓缩三重奏」时，手刷抹茶液的最佳水温是多少？',
    options: ['100°C 刚滚开的沸水', '75 – 80°C 温热水', '0°C 冰水', '98°C 高温蒸汽'],
    correctIndex: 1,
    explanation:
      '75–80°C 既能迅速把细微抹茶粉点打出绵密翡翠茶沫，又不会烫熟茶叶激发出苦涩味，保留最鲜甜的海苔旨味。',
  },
  {
    id: 'q19',
    category: '发酵工艺',
    question: '大热的「洪都拉斯雪莉酒桶」手冲豆充满威士忌与香草酒香，却不含酒精，其风味从何而来？',
    options: [
      '出杯后滴入 20ml 雪莉威士忌',
      '将精细水洗生豆装入陈年雪莉威士忌橡木桶低温慢发酵吸收桶韵，烘焙高温挥发酒精',
      '在生豆表面喷洒香草香精',
      '使用葡萄酒代替清水进行手冲',
    ],
    correctIndex: 1,
    explanation:
      '生豆在威士忌雪莉橡木桶中低温静置发酵，吸收了桶壁的香草与雪莉酒脂香，经 200°C 以上烘焙后酒精早已挥发，只留迷人微醺酒香。',
  },
  {
    id: 'q20',
    category: '豆种与健康',
    question: '晚间也能安心品饮的「哥伦比亚甘蔗低因（EA Decaf）」采用何种天然介质去除约 97% 咖啡因？',
    options: [
      '高温反复煮沸咖啡生豆',
      '由甘蔗自然发酵提取的天然乙酸乙酯（EA）温和带走咖啡因',
      '用浓盐水浸泡生豆 7 天',
      '把生豆深度炭焙至碳化',
    ],
    correctIndex: 1,
    explanation:
      '甘蔗低因法利用甘蔗天然发酵产生的乙酸乙酯选择性结合咖啡因分子，不仅环保安全，还能最大程度保留哥伦比亚豆原本的焦糖与果甜。',
  },
  {
    id: 'q21',
    category: '世界风情',
    question: '风靡越南古都的「顺化海盐咖啡（Cà Phê Muối）」在奶霜中加入极少量海盐，它在味觉上起到了什么神奇作用？',
    options: [
      '让咖啡变得像海水一样咸',
      '钠离子可选择性抑制舌尖苦味受体，同时放大焦糖甜感与奶霜绵密层次',
      '加速咖啡液结冰凝固',
      '消除咖啡中的所有果酸',
    ],
    correctIndex: 1,
    explanation:
      '微量食盐中的钠离子能巧妙阻断苦味感知信号，让深烘越南滴漏咖啡喝起来格外顺口甘甜，呈现类似海盐焦糖布丁的高级平衡。',
  },
  {
    id: 'q22',
    category: '冷萃科学',
    question: '品饮「氮气丝绒黑啤冷萃（Nitro Cold Brew）」时，咖啡师为何通常建议「不要加冰块」？',
    options: [
      '冰块会让氮气咖啡立刻变苦',
      '低温已足够冰爽，冰块会刺破氮气微气泡并破坏如黑啤般的瀑布浪涌与绵密泡沫顶',
      '氮气遇到冰块会产生爆炸',
      '冰块会让咖啡因含量翻倍',
    ],
    correctIndex: 1,
    explanation:
      '氮气冷萃在冷饮机内已预冷至约 3°C，不加冰块才能完整欣赏由下而上的琥珀瀑布浪涌，并用嘴唇直接感受丝绒般的氮气泡沫层。',
  },
  {
    id: 'q23',
    category: '意式奶咖',
    question: '下列意式奶咖从「奶量最少、咖啡味最浓」到「奶量最多、最柔和」的正确排序是？',
    options: [
      '拿铁 (Latte) → 澳白 (Flat White) → 墨尔本 Magic',
      '墨尔本 Magic / 可塔朵 → 澳白 (Flat White) → 拿铁 (Latte)',
      '澳白 → 拿铁 → 浓缩玛奇朵',
      '三者奶量完全一致，仅拉花图案不同',
    ],
    correctIndex: 1,
    explanation:
      'Magic/可塔朵总杯量约 120–150ml 咖啡脂香最浓；澳白约 160–180ml 薄微泡平衡浓醇；经典拿铁约 240–280ml 奶香最温柔治愈。',
  },
  {
    id: 'q24',
    category: '东方风土',
    question: '「云南普洱百花蜜处理」精品单品豆之所以喝起来自带山野百花蜜与熟黄桃甜感，关键在于处理过程中的哪一步？',
    options: [
      '烘焙前在咖啡豆上刷一层野生蜂蜜',
      '去果皮后保留富含糖分的果胶层直接日晒干燥，让果糖在慢干中渗入生豆',
      '在蜂蜜罐中发酵 30 天',
      '使用普洱茶水冲煮生豆',
    ],
    correctIndex: 1,
    explanation:
      '蜜处理（Honey Process）的“蜜”指咖啡樱桃剥皮后黏稠如蜜的果胶层，保留果胶在高原阳光下缓慢干燥，能赋予云南豆极高的花蜜甜感与顺滑茶韵。',
  },
  {
    id: 'q25',
    category: '极简冲煮',
    question: '在不用滤纸、只用「杯子 + 热水」的马克杯直冲（或专业杯测 Cupping）中，浸泡几分钟后轻晃或用勺推开表层浮粉壳，为什么咖啡粉就会自动沉入杯底？',
    options: [
      '杯壁会产生静电把咖啡粉吸到底部',
      '咖啡粉原本被二氧化碳微气泡托浮在液面，破渣释放气体后，吸饱水的重粉粒便在重力下自然沉底',
      '只有加入冰块才能让咖啡粉下沉',
      '咖啡粉在 90°C 热水中会完全溶解消失',
    ],
    correctIndex: 1,
    explanation:
      '烘焙豆细胞内的二氧化碳在热水中形成微气泡将粉层托在液面形成“粉壳（Crust）”；轻晃或推破粉壳排出气体后，吸满水的咖啡颗粒密度大于水便会乖乖沉底，上层自然清亮顺口！',
  },
  {
    id: 'q26',
    category: '养豆科学',
    question: '刚烘焙出炉的精品咖啡豆，咖啡师通常建议静置「养豆（Resting）」3–10 天再冲煮，最主要的原因是？',
    options: [
      '让咖啡豆表面长出更多油脂',
      '让烘焙产生的过量二氧化碳适度释放，避免萃取时气泡过多导致通道效应与尖酸杂味',
      '等咖啡豆彻底受潮变软方便研磨',
      '提高豆子的咖啡因含量',
    ],
    correctIndex: 1,
    explanation:
      '刚出炉的豆子内部气体极旺，直接冲煮会剧烈冒泡阻隔粉水接触；手冲豆养豆 4–7 天、意式豆养豆 7–14 天后，风味融合度与甜感会显著提升。',
  },
  {
    id: 'q27',
    category: '冲煮水质',
    question: '一杯手冲咖啡 98% 以上都是水。如果直接用纯度极高的「蒸馏水 / 纯净水（0 TDS）」冲煮，往往会喝出什么感觉？',
    options: [
      '比矿泉水香甜十倍',
      '缺少镁离子与钙离子帮助抓取芳香物质，且无缓冲碳酸氢根，容易发尖、单薄空洞',
      '会立刻变成深烘炭烧味',
      '完全无法浸湿咖啡粉',
    ],
    correctIndex: 1,
    explanation:
      '适度软水（总硬度 40–70 ppm、含适量镁钙离子与低碱度）能像桥梁一样结合花果香气并柔化酸质，是精品咖啡馆最重视的隐形变量。',
  },
  {
    id: 'q28',
    category: '意式萃取',
    question: '使用无底手柄萃取意式浓缩时，如果咖啡液突然像细水柱一样四处喷射且颜色迅速变白，这种现象在专业上称作什么？',
    options: ['完美虎斑纹', '通道效应 (Channeling)', '二次发酵', '冷萃分层'],
    correctIndex: 1,
    explanation:
      '粉饼布粉不均或压粉偏斜会产生裂缝，高压热水全部从阻力最小的缝隙冲过，导致局部过萃发苦而其余区域萃取不足发酸。',
  },
  {
    id: 'q29',
    category: '器具原理',
    question: '复古「虹吸壶（Syphon）」看似充满炼金术般的科技感，它让下壶热水上升到上壶、熄火后又把咖啡液吸回下壶的物理原理是？',
    options: [
      '磁力吸引与离心力',
      '加热膨胀产生的蒸汽压将水顶入上壶，撤火冷却后下壶形成负压真空把咖啡抽滤回下壶',
      '上壶内置微型电动水泵',
      '虹吸滤布的毛细吸力',
    ],
    correctIndex: 1,
    explanation:
      '虹吸壶实质上是“蒸汽压 + 负压真空抽滤”的结合，高温全浸泡配合快速真空过滤，能萃出极其干净、香气高扬且圆润的茶汤。',
  },
  {
    id: 'q30',
    category: '豆种植物学',
    question: '在世界两大商业咖啡树种中，阿拉比卡（Arabica）相比罗布斯塔（Robusta）的典型特点是？',
    options: [
      '咖啡因含量高一倍、适合低海拔炎热地区',
      '风味花果与甜感更细腻丰富，但种植海拔更高、咖啡因含量约为罗布斯塔的一半',
      '只生长在印度尼西亚和越南',
      '必须深烘至碳化才能饮用',
    ],
    correctIndex: 1,
    explanation:
      '阿拉比卡钟爱高海拔冷凉气候，脂质与糖分更高、香气细腻多变；罗布斯塔抗病力强、咖啡因高且油脂丰厚，常用于意式拼配与传统越南滴漏。',
  },
  {
    id: 'q31',
    category: '储豆常识',
    question: '家里开封后的精品咖啡豆，最推荐的日常保存方式是？',
    options: [
      '敞口放在阳光直射的窗台旁通风',
      '装入带单向排气阀的避光密封袋，置于阴凉干燥处（切忌反复放入冷藏室受潮串味）',
      '提前全部磨成极细粉装在透明玻璃罐里',
      '每天喷少量清水保持豆体湿润',
    ],
    correctIndex: 1,
    explanation:
      '氧气、光照、高温与水汽是咖啡香气的四大天敌；原豆密封避光常温保存，现喝现磨才能锁住最鲜活的干香与湿香。',
  },
  {
    id: 'q32',
    category: '爱乐压技巧',
    question: '在世界爱乐压大赛（WAC）冠军配方中频繁出现的「Bypass（旁路兑水）」技法指的是？',
    options: [
      '完全不用滤纸直接压出咖啡',
      '先用较小粉水比萃出高甜浓缩咖啡液，再直接往杯中补入适量纯净热水调整至理想浓度',
      '把冷萃液倒回爱乐压二次加压',
      '用牛奶代替热水进行闷蒸',
    ],
    correctIndex: 1,
    explanation:
      'Bypass 技法能巧妙避开尾段容易出现的木质涩味，只截取最香甜饱满的前中段萃取液，再兑水拉开清爽层次，容错率极高！',
  },
  {
    id: 'q33',
    category: '冷萃风味',
    question: '相比 92°C 热手冲，12 小时低温冷水浸泡的冷萃咖啡（Cold Brew）喝起来为何通常酸感低得多、显得格外顺滑甜润？',
    options: [
      '冷水把咖啡里的糖分自动翻倍了',
      '低温大幅降低了部分尖锐有机酸与苦涩单宁的溶解速率，同时更温柔地萃出醇厚甜感',
      '冷萃豆全部经过脱酸化学处理',
      '冰块中和了所有酸味分子',
    ],
    correctIndex: 1,
    explanation:
      '不同风味化合物在不同水温下的溶解度差异很大；冷水慢浸抑制了氧化与刺激性酸苦溶出，让冷萃自带巧克力丝绒感，对胃部也更温和。',
  },
  {
    id: 'q34',
    category: '烘焙化学',
    question: '咖啡生豆原本带有青草与豌豆味，是什么关键化学反应在烘焙中催生了烤榛果、焦糖、巧克力与花果等上千种迷人香气？',
    options: [
      '光合作用与乳酸发酵',
      '梅纳反应（Maillard Reaction）与焦糖化反应',
      '电解水与皂化反应',
      '酒精蒸馏作用',
    ],
    correctIndex: 1,
    explanation:
      '140–210°C 期间，生豆中的氨基酸与还原糖发生梅纳反应，随后糖类进一步焦糖化，共同构建出超过 800 种咖啡挥发性芳香化合物。',
  },
  {
    id: 'q35',
    category: '杯测礼仪',
    question: '专业咖啡杯测师在品鉴咖啡时，为什么总是要用杯测勺大声「啜吸（Slurping）」把咖啡液吸入口中？',
    options: [
      '为了给滚烫的咖啡快速吹气降温',
      '让咖啡液与空气混合呈雾状均匀覆盖整个舌面，并将香气分子送入鼻后嗅觉通道放大风味感知',
      '这是检验勺子材质的传统仪式',
      '防止喝到杯底的咖啡粉',
    ],
    correctIndex: 1,
    explanation:
      '人类品尝的“风味”大部分来自鼻后嗅觉！有力啜吸让咖啡雾化释放更多挥发性香气直达嗅球，连细微的花香与果酸都无所遁形。',
  },
]

export const FLAVOR_WHEEL_FAMILIES: FlavorWheelFamily[] = [
  {
    id: 'floral',
    name: '白花茶韵',
    englishName: 'Floral & Tea',
    color: '#C7825A',
    lightColor: 'rgba(199, 130, 90, 0.18)',
    subNotes: ['茉莉白花', '橙花佛手柑', '金桂花蜜', '乌龙/伯爵茶感'],
    description: '高海拔水洗浅烘原生种与瑰夏的迷人签名，入口清雅如高山茶汤。',
    matchKeywords: ['茉莉', '橙花', '佛手柑', '桂花', '玫瑰', '乌龙', '红茶', '茶韵'],
  },
  {
    id: 'citrus',
    name: '柑橘莓果',
    englishName: 'Citrus & Berry',
    color: '#D49A3E',
    lightColor: 'rgba(212, 154, 62, 0.18)',
    subNotes: ['鲜榨脐橙', '黄柠檬青柠', '血橙西柚', '黑加仑覆盆子'],
    description: '鲜亮活泼的有机果酸与果汁感，在冰手冲、爱乐压闪萃与柑橘特调中最具生命力。',
    matchKeywords: ['柑', '橙', '柠檬', '柚', '莓', '桃', '黑加仑', '覆盆子', '醋栗'],
  },
  {
    id: 'nutty',
    name: '坚果焦糖',
    englishName: 'Nutty & Caramel',
    color: '#A96B38',
    lightColor: 'rgba(169, 107, 56, 0.18)',
    subNotes: ['烤榛果杏仁', '太妃糖布丁', '古法红糖', '烤腰果饼干'],
    description: '中烘与中深烘梅纳焦糖化带来的温暖甜香，百搭且最受大众欢迎。',
    matchKeywords: ['榛果', '杏仁', '核桃', '腰果', '焦糖', '太妃', '红糖', '黑糖', '坚果'],
  },
  {
    id: 'cocoa',
    name: '黑巧可可',
    englishName: 'Dark Cocoa',
    color: '#5C311B',
    lightColor: 'rgba(92, 49, 27, 0.18)',
    subNotes: ['75% 黑巧克力', '法芙娜生巧', '可可粉', '深烘奶油油脂'],
    description: '深烘豆与意式高压萃取的醇厚骨架，微苦回甘、余韵厚重持久。',
    matchKeywords: ['黑巧', '可可', '巧克力', '油脂'],
  },
  {
    id: 'spice',
    name: '香料草本',
    englishName: 'Spice & Herbal',
    color: '#54735A',
    lightColor: 'rgba(84, 115, 90, 0.18)',
    subNotes: ['鲜碾绿豆蔻', '雪松草本', '肉桂肉豆蔻', '宇治抹茶海苔'],
    description: '极具地域风土辨识度的东方草本、中东香料与雨林木质调性。',
    matchKeywords: ['豆蔻', '肉桂', '雪松', '草本', '香料', '抹茶', '海苔', '熟普'],
  },
  {
    id: 'velvet',
    name: '酒香奶韵',
    englishName: 'Boozy & Creamy',
    color: '#8E493C',
    lightColor: 'rgba(142, 73, 60, 0.18)',
    subNotes: ['雪莉橡木桶', '红酒无花果', '海盐奶霜', '香草提拉米苏'],
    description: '冷萃桶发酵微醺感、丝绒鲜奶乳糖甜与意式甜品奶霜的治愈二重奏。',
    matchKeywords: ['酒', '桶', '奶', '椰', '香草', '提拉米苏', '蛋霜', '麦芽'],
  },
]

export const BREW_TROUBLESHOOT_CASES: BrewTroubleshootCase[] = [
  {
    id: 'too-sour',
    symptom: '入口尖酸刺激、发涩空洞',
    englishTag: 'UNDER-EXTRACTION · 萃取不足',
    diagnosis: '酸味物质最先溶出，而甜感与醇厚尚未充分萃出就结束了萃取。',
    rootCause: '研磨过粗、水温偏低、闷蒸不充分或总注水时间过短（如 V60 不足 1 分 45 秒）。',
    fixes: [
      { lever: '调细研磨', action: '把磨豆机调细 1–2 格，增加粉水接触面积并减缓下水速度。' },
      { lever: '提高水温', action: '浅烘豆建议提高至 92–93°C，充分打开果胶甜感柔化尖酸。' },
      { lever: '延长闷蒸与分段', action: '确保 30–35 秒充分排气闷蒸，分 2–3 段绕圈注水延长萃取至 2 分 15 秒。' },
    ],
    practiceExhibitId: 'yirgacheffe-v60',
  },
  {
    id: 'too-bitter',
    symptom: '焦苦发干、舌根锁喉涩感',
    englishTag: 'OVER-EXTRACTION · 过度萃取',
    diagnosis: '高温与过长时间将尾段大分子苦涩木质素与焦苦味过度溶出。',
    rootCause: '深烘豆水温过高（>90°C）、研磨过细、细粉堵塞滤纸或冲煮时间超过 3 分钟。',
    fixes: [
      { lever: '降低水温', action: '中深/深烘豆直接降温至 85–88°C，苦感会立刻变得柔和回甘。' },
      { lever: '调粗研磨', action: '调粗 1–2 格减少细粉堵塞，让下水通畅干净。' },
      { lever: '提前截流收口', action: '尾段滤杯尚留少许残液时果断移杯，舍弃最苦涩的末尾 10ml 尾水。' },
    ],
    practiceExhibitId: 'mandheling-nel',
  },
  {
    id: 'too-watery',
    symptom: '水感寡淡、香气薄弱没层次',
    englishTag: 'LOW STRENGTH · 浓度偏低 / 通道效应',
    diagnosis: '粉水比过大或水流直接沿滤纸边缘流走，没有真正穿过咖啡粉层。',
    rootCause: '注水冲刷滤纸壁形成“旁路通道”、粉量偏少，或咖啡豆已烘焙超过 2 个月失香。',
    fixes: [
      { lever: '缩小粉水比', action: '从 1:16 收紧至 1:14.5–1:15，或直接使用工坊「更浓郁醇厚」口味档。' },
      { lever: '专注中心绕圈', action: '水流始终保持在粉床中央三分之二区域，绝不直接冲洗滤纸边缘。' },
      { lever: '检查新鲜度', action: '选用烘焙后 7–35 天内的新鲜豆，现磨现冲香气提升立竿见影。' },
    ],
    practiceExhibitId: 'guatemala-antigua-chemex',
  },
  {
    id: 'muddy-flavor',
    symptom: '口感浑浊、杯底有泥沙杂味',
    englishTag: 'FINES MIGRATION · 细粉过多 / 过度搅动',
    diagnosis: '过多极细粉穿过金属网或堵塞滤纸，带来浑浊的干涩与沉闷感。',
    rootCause: '磨豆机刀盘均匀度不足、注水水流过猛剧烈冲翻粉床，或法压壶压杆压得太狠。',
    fixes: [
      { lever: '放低注水高度', action: '壶嘴尽量贴近液面 3–4cm 轻柔注水，减少把细粉冲到底部滤孔的扰动。' },
      { lever: '法压壶撇沫秘技', action: '浸泡后先破渣并撇掉表层浮沫，压网仅停在液面、杯底留 10ml 不倒。' },
      { lever: '换用加厚滤纸', action: 'Chemex 或 V60 漂白滤纸能牢牢锁住细粉与杂油，干净度瞬间飙升。' },
    ],
    practiceExhibitId: 'costa-rica-french-press',
  },
  {
    id: 'coarse-foam',
    symptom: '奶泡大气泡粗糙、拉花沉底散开',
    englishTag: 'MICROFOAM · 进气过久或奶温过高',
    diagnosis: '打发奶泡时进气时间太长或未形成高速漩涡，未能将大气泡打碎融合。',
    rootCause: '蒸汽棒长期浮在液面发出刺耳大泡声，或加热超过 70°C 破坏牛奶蛋白质。',
    fixes: [
      { lever: '精准控制进气 3–5 秒', action: '澳白仅轻听“嘶嘶”纸撕声 3 秒，随后立刻将蒸汽棒埋深 1cm 形成旋涡打绵。' },
      { lever: '控温 55–62°C 停机', action: '手贴拉花缸感到温热微烫立刻关蒸汽，这是乳糖最甜、光泽如镜面的温度。' },
      { lever: '轻震摇匀再注入', action: '出缸后在桌面轻敲 2 下消大泡并画圈摇晃，让奶泡与热奶丝滑一体。' },
    ],
    practiceExhibitId: 'velvet-flat-white',
  },
  {
    id: 'moka-burnt',
    symptom: '摩卡壶剧烈喷溅、有金属焦糊味',
    englishTag: 'MOKA OVERHEAT · 火力过大或冷水慢烤',
    diagnosis: '下壶冷水加热太久把粉饼提前烤糊，且大火让过热蒸汽猛穿粉层。',
    rootCause: '下壶装冷水起步、用力压实了粉槽，或火焰超出壶底且没有及时离火。',
    fixes: [
      { lever: '下壶直接用 85°C 热水', action: '大幅缩短加热时间，让咖啡粉在萃取前不被滚烫铝壶干烤发苦。' },
      { lever: '切忌压粉 + 极小火', action: '粉槽自然装满轻刮平整即可；火焰绝不超过壶底，开盖观察慢涌如蜂蜜。' },
      { lever: '冷毛巾立刻止萃', action: '咖啡刚开始发白即将咕嘟喷气前立刻离火，湿冷毛巾包下壶底 5 秒终止余热。' },
    ],
    practiceExhibitId: 'italian-moka-pot',
  },
  {
    id: 'mug-grounds',
    symptom: '马克杯免滤纸直冲有浮粉、喝到咖啡渣',
    englishTag: 'OPEN-MUG STEEP · 粉壳未破或水温偏低',
    diagnosis: '表层含气粉壳没有被轻推破开，或研磨太细、端杯摇晃了杯底沉粉层。',
    rootCause: '水温过低（<88°C）导致咖啡粉吸水慢一直漂浮、未做破渣静置步骤，或喝到杯底最后一口没有及时停口。',
    fixes: [
      { lever: '93–95°C 热水直冲', action: '水烧开静置 20–30 秒直接冲入杯中，充足热量能让咖啡粉快速吸饱水，沉降更彻底。' },
      { lever: '破渣后静置 60 秒', action: '浸泡满时间后轻晃杯子两圈（或用汤匙轻推表面浮粉并撇去白沫），再静置 1 分钟让粉全沉底。' },
      { lever: '留杯底最后 15ml 不喝', action: '选用白砂糖粗细的中度研磨，端杯轻缓慢饮，剩杯底薄薄一层沉粉时自然停口即可。' },
    ],
    practiceExhibitId: 'brazil-cerrado-mug-steep',
  },
  {
    id: 'iced-diluted',
    symptom: '冰手冲或冷萃发水寡淡、香气散掉',
    englishTag: 'OVER-DILUTION · 冰水比例失衡或冰块融化过快',
    diagnosis: '融化的冰水没有计入总水量，或小碎冰表面积过大导致瞬间稀释过度。',
    rootCause: '按热手冲 1:15 冲完再直接倒进满杯碎冰，最终实际粉水比被拉大到 1:22 以上。',
    fixes: [
      { lever: '严格执行 6:4 冰热守恒', action: '急冷冰手冲务必将总水量拆分为 60% 热水 + 40% 冰块（如 15g 粉用 135ml 热水 + 90g 冰）。' },
      { lever: '调细 1 格提高热段萃取率', action: '因为热水总量减少，稍微调细研磨并延长闷蒸至 35 秒，确保前段浓度饱满。' },
      { lever: '换用大块实心老冰', action: '出杯加冰饮用时选用融化慢的大方冰，避免碎冰 2 分钟内把风味冲散。' },
    ],
    practiceExhibitId: 'kyoto-cold-brew',
  },
  {
    id: 'espresso-channeling',
    symptom: '意式浓缩喷射飞溅、又酸又苦且油脂薄',
    englishTag: 'CHANNELING · 粉饼通道效应 / 萃取失衡',
    diagnosis: '9 Bar 高压热水冲穿粉饼薄弱处，形成局部过萃焦苦与其余区域欠萃尖酸并存。',
    rootCause: '咖啡粉结块未打散、布粉不平整、压粉歪斜，或研磨过粗导致 15 秒内流速失控。',
    fixes: [
      { lever: '细针布粉（WDT）打散结块', action: '压粉前用细针轻柔打圈松粉，消除隐藏气孔与密度死角，让粉床均匀蓬松。' },
      { lever: '垂直水平压粉不二次敲击', action: '保持手腕垂直平稳压紧粉饼，压完后切忌用手柄敲击粉碗边缘震裂粉饼边缘。' },
      { lever: '校准 25–30 秒 1:2 黄金流速', action: '若出液快于 20 秒就调细研磨，慢于 36 秒就略调粗，直至流速如温热蜂蜜般连贯丝滑。' },
    ],
    practiceExhibitId: 'velvet-flat-white',
  },
]

