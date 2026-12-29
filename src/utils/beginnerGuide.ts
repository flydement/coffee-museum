import type { BrewStep, CoffeeExhibit } from '../types/coffee'

export type BrewGuideMode = 'simple' | 'pro'

export interface BeginnerRecipeSummary {
  spoonText: string
  waterText: string
  tempText: string
  grindText: string
  milkText?: string
  iceText?: string
  zeroScaleTip: string
}

export interface BeginnerStepCue {
  badge: string
  headline: string
  deltaWaterText: string | null
  paceTip: string
  simpleAction: string
}

/**
 * Convert coffee bean/ground weight (grams) into everyday household spoons.
 * Standard coffee scoop ≈ 10g; regular kitchen tablespoon ≈ 7–8g.
 */
export function formatHouseholdDose(grams: number): string {
  const safeGrams = Number.isFinite(grams) && grams > 0 ? grams : 10
  const scoops = Math.max(0.5, Math.round((safeGrams / 10) * 2) / 2)
  const scoopStr = Number.isInteger(scoops) ? String(scoops) : scoops.toFixed(1)
  return `约 ${scoopStr} 平勺咖啡粉`
}

/**
 * Convert liquid volume (ml) into intuitive household cup/tablespoon visuals.
 * Standard home mug ≈ 250–280ml.
 */
export function formatHouseholdVolume(ml: number): string {
  if (!Number.isFinite(ml) || ml <= 0) return '无需加水'
  if (ml <= 25) return '约 1.5 汤匙'
  if (ml <= 45) return '约 2–3 汤匙'
  if (ml <= 75) return '约 1/4 马克杯'
  if (ml <= 110) return '约 1/3 马克杯'
  if (ml <= 155) return '约半杯马克杯'
  if (ml <= 205) return '约七分满马克杯'
  if (ml <= 270) return '约八分满马克杯'
  if (ml <= 360) return '约 1 大满杯'
  const cups = Math.round((ml / 250) * 2) / 2
  return `约 ${Number.isInteger(cups) ? cups : cups.toFixed(1)} 杯马克杯`
}

/**
 * Translate exact Celsius target into kettle-cooling time so beginners need no thermometer.
 */
export function formatTempEveryday(tempC: number): string {
  const safeTemp = Number.isFinite(tempC) ? tempC : 92
  if (safeTemp <= 15) return '冷水 / 冰水直冲（不用烧水）'
  if (safeTemp <= 85) return '水烧开后开盖晾约 2 分钟'
  if (safeTemp <= 89) return '水烧开后开盖晾约 1 分钟'
  if (safeTemp <= 93) return '水烧开后开盖晾约 30 秒'
  return '水刚烧开静置 10 秒即可'
}

/**
 * Translate 1..10 grind level into familiar kitchen food textures.
 */
export function formatGrindEveryday(grindLevel: number): string {
  const safeLevel = Number.isFinite(grindLevel) ? grindLevel : 5
  if (safeLevel <= 2) return '像面粉 / 极细盐（意式/铜壶）'
  if (safeLevel <= 4) return '像细绵白糖（摩卡/滴漏）'
  if (safeLevel <= 6) return '像普通白砂糖（手冲最常用）'
  if (safeLevel <= 8) return '像粗海盐 / 粗黄糖（浸泡/冷萃）'
  return '像粗黑胡椒碎（法压/慢萃）'
}

/**
 * Build a complete zero-jargon household preparation card for any exhibit.
 */
export function buildBeginnerRecipeSummary(
  coffee: CoffeeExhibit,
  scaled: {
    doseGrams: number
    waterMl: number
    milkMl?: number
    iceGrams?: number
    waterTempC: number
  }
): BeginnerRecipeSummary {
  const zeroScaleMap: Record<CoffeeExhibit['method'], string> = {
    v60: '没有细口手冲壶？用带嘴量杯或沿小勺背缓慢细流倒水，同样干净香甜！',
    chemex: '滤纸较厚更不易翻车，分两次慢慢把水倒完，等滴滤干净就能喝。',
    clever: '新手零失败神器：先倒热水再倒粉，泡够时间放上杯子自动流出！',
    frenchpress: '零技巧全浸泡：倒粉加水泡满时间，缓缓轻压滤网停在液面即可。',
    aeropress: '把粉和水拌匀泡 1 分钟，双手匀速轻轻下压 20 秒就好。',
    phin: '把越南壶架在杯口，轻轻压上滤片慢慢倒热水，静静看它一滴滴滴满即可。',
    moka: '下壶加水不要超过安全阀，全程最小火，听到咕噜声立刻离火防焦苦。',
    syphon: '水升到上壶后再倒粉轻轻拌开，关火等咖啡自动回流到下壶即可享用。',
    turkish: '小火慢煮看到丰富棕沫刚要冒泡上升就离火，千万别煮沸腾！',
    espresso: '在家没有意式机？可用摩卡壶、爱乐压浓缩或胶囊浓缩完美替代基底。',
    milk: '没有蒸汽棒？把热牛奶倒进法压壶或打奶器上下抽打 20 秒就能打出绵密奶泡！',
    dirty: '重点只有一条：牛奶要冰、杯子要冰，把热咖啡贴近液面缓缓浇上去，不搅拌大口喝！',
    coldbrew: '睡前把粉和水放进密封瓶摇匀进冰箱，明早过滤加冰就能直接畅饮。',
    iced: '杯子先装满冰块，再依次倒入果汁/苏打与咖啡，轻松做出咖啡馆高颜值分层！',
    mug: '真正的零器具自由：不需要滤纸也不需要滤杯，粉直接倒进杯子冲入热水，破渣静置等咖啡粉自然沉底，慢饮上层清亮咖啡（留杯底最后一口沉粉不喝）即可！',
    nel: '没有法兰绒？用干净的厚棉布或两层纱布套在滤杯上也能体验，水倒得越细越慢越好喝。',
    icedrip: '没有冰滴塔？两只塑料瓶上下叠放，上面那只瓶盖扎一个小孔，放冰水慢慢滴就行。',
    claypot: '没有陶壶？普通小奶锅一样能煮：涨泡就离火，静置 3 分钟等粉沉底再倒。',
  }

  return {
    spoonText: formatHouseholdDose(scaled.doseGrams),
    waterText: formatHouseholdVolume(scaled.waterMl),
    tempText: formatTempEveryday(scaled.waterTempC),
    grindText: formatGrindEveryday(coffee.recipe.grindLevel),
    milkText: scaled.milkMl
      ? `${coffee.recipe.milkLabel ?? '牛奶/辅料'}：${formatHouseholdVolume(scaled.milkMl)}`
      : undefined,
    iceText: scaled.iceGrams
      ? `冰块：约 ${Math.max(3, Math.round(scaled.iceGrams / 20))} 颗普通冰块`
      : undefined,
    zeroScaleTip: zeroScaleMap[coffee.method],
  }
}

/**
 * Return a method-accurate preparation checklist label so filterless methods
 * (such as direct mug steep, French press, Moka, Phin, Turkish) never mistakenly ask for filter paper.
 */
export function getPrepEquipmentCheckLabel(
  method: CoffeeExhibit['method'],
  isSimpleMode: boolean
): string {
  if (method === 'mug') {
    return isSimpleMode ? '备好耐热杯子（无需滤纸）' : '温热耐热马克杯（免滤纸零器具）'
  }
  if (method === 'frenchpress' || method === 'phin' || method === 'moka' || method === 'turkish' || method === 'claypot') {
    return isSimpleMode ? '备好杯具与免滤纸器具' : '温热杯具与金属/铜质器具'
  }
  if (method === 'nel') {
    return isSimpleMode ? '烫热滤布并拧到不滴水' : '热浸滤布、拧至微湿并温热分享壶'
  }
  if (method === 'icedrip') {
    return isSimpleMode ? '备好冰滴塔、滤纸和冰块' : '装好滤片与冰滴塔，上水球备冰水'
  }
  if (method === 'coldbrew' || method === 'iced' || method === 'dirty') {
    return isSimpleMode ? '备好冰杯与所需基底' : '预冷玻璃杯与特调基底'
  }
  if (method === 'espresso' || method === 'milk') {
    return isSimpleMode ? '备好咖啡杯与浓缩基底' : '预热咖啡杯与意式手柄粉碗'
  }
  return isSimpleMode ? '备好杯具与滤纸/滤杯' : '润湿滤纸并温热滤杯与分享壶'
}

/**
 * Translate the active brewing step into a 1-glance beginner action cue.
 */
export function buildBeginnerStepCue(
  coffee: CoffeeExhibit,
  step: BrewStep,
  currentTargetMl: number | undefined,
  prevTargetMl: number
): BeginnerStepCue {
  const deltaMl =
    typeof currentTargetMl === 'number' && currentTargetMl > prevTargetMl
      ? currentTargetMl - prevTargetMl
      : 0
  const deltaWaterText =
    deltaMl > 0
      ? `本步加入约 ${deltaMl} ml（${formatHouseholdVolume(deltaMl)}）`
      : typeof currentTargetMl === 'number' && currentTargetMl > 0
        ? `保持当前液量（累计约 ${currentTargetMl} ml）`
        : null

  if (step.phase === 'prep') {
    if (coffee.method === 'mug') {
      return {
        badge: '第 1 步 · 杯子+热水就够',
        headline: '只需一只耐热杯子把咖啡粉装好、烧好热水，完全不需要滤纸！',
        deltaWaterText: null,
        paceTip: '把咖啡粉直接舀进空马克杯里，水烧开晾约半分钟，点击下方大按钮就开始！',
        simpleAction: step.instruction,
      }
    }
    return {
      badge: '第 1 步 · 轻松备料',
      headline: '先把粉、水和杯子准备好，点击下方大按钮就开始！',
      deltaWaterText: null,
      paceTip: '不用急，先按备料卡把粉舀好、水烧好，再点击开始计时。',
      simpleAction: step.instruction,
    }
  }

  if (step.phase === 'bloom') {
    if (coffee.method === 'mug') {
      return {
        badge: '热水直冲 · 免手法浸泡',
        headline:
          deltaMl > 0
            ? `直接往杯里冲入约 ${deltaMl} ml 热水浸湿全部咖啡粉，静置安心浸泡`
            : '直接往杯里冲入热水浸湿全部咖啡粉，静置等待香气释放',
        deltaWaterText,
        paceTip: '完全不用画圈控流！一次性把热水倒进杯子让粉全部湿透，泡着别搅动，等倒计时结束就好。',
        simpleAction: step.instruction,
      }
    }
    const isFullImmersion =
      coffee.method === 'clever' ||
      coffee.method === 'frenchpress' ||
      coffee.method === 'coldbrew' ||
      deltaMl >= 120
    if (isFullImmersion) {
      return {
        badge: '浸泡唤醒 · 全粉浸润',
        headline:
          deltaMl > 0
            ? `让约 ${deltaMl} ml 水与咖啡粉充分浸润混合，盖盖安心浸泡`
            : '让热水与咖啡粉充分浸润混合，安心等待甜感释放',
        deltaWaterText,
        paceTip: '不用讲究画圈手法，只要确保咖啡粉全部浸进水里、不留干粉团，等倒计时结束就好！',
        simpleAction: step.instruction,
      }
    }
    return {
      badge: '润湿唤醒 · 闷蒸',
      headline: deltaMl > 0
        ? `淋入少量热水（约 ${deltaMl} ml）刚好浸湿全部咖啡粉`
        : '少量热水润湿咖啡粉，静置等香气鼓起',
      deltaWaterText,
      paceTip: '像画小蚊香一样从中间往外慢慢淋湿，看到粉面微微鼓包冒泡泡就对了！',
      simpleAction: step.instruction,
    }
  }

  if (step.phase === 'pour') {
    return {
      badge: '匀速倒水 · 萃取风味',
      headline: deltaMl > 0
        ? `慢慢画圈倒水，再加约 ${deltaMl} ml（${formatHouseholdVolume(deltaMl)}）`
        : '保持轻柔细水流，绕圈均匀注水',
      deltaWaterText,
      paceTip: '水流保持细而稳，尽量只在咖啡粉中间画圈，不要直接冲刷滤纸边缘。',
      simpleAction: step.instruction,
    }
  }

  if (step.phase === 'milk') {
    return {
      badge: '融合奶香 / 奶霜',
      headline: '轻柔打发或倒入丝滑奶液，让咖啡与乳香融合',
      deltaWaterText,
      paceTip: '温热奶液保持在“微烫但手能轻触杯壁”的温度（约 60°C）最香甜。',
      simpleAction: step.instruction,
    }
  }

  if (step.phase === 'assemble') {
    return {
      badge: '高颜值分层组装',
      headline: '按顺序轻缓叠层，把咖啡馆同款颜值搬回家',
      deltaWaterText,
      paceTip: '沿着冰块或小勺背面慢慢倒，就能轻松做出漂亮的双色/三色分层！',
      simpleAction: step.instruction,
    }
  }

  if (step.phase === 'extract') {
    if (coffee.method === 'mug') {
      return {
        badge: '轻晃破渣 · 自然沉粉',
        headline: '轻晃杯子两圈（或用勺轻推浮粉），静待咖啡粉自然沉入杯底',
        deltaWaterText,
        paceTip: '破开表层浮粉壳后就不要再搅动了，吸饱水的咖啡粉会在 1 分钟内乖乖沉到杯底！',
        simpleAction: step.instruction,
      }
    }
    return {
      badge: '静心萃取中',
      headline:
        coffee.method === 'phin'
          ? '静候越南壶缓缓滴滤出浓醇咖啡液'
          : coffee.method === 'frenchpress' || coffee.method === 'clever'
            ? '安静等待浸泡出甜感，倒计时结束即可滤出'
            : '保持节奏稳定萃取精华咖啡液',
      deltaWaterText,
      paceTip: '跟着倒计时放松等待即可，最后 3 秒会有轻柔提示音提醒你。',
      simpleAction: step.instruction,
    }
  }

  if (coffee.method === 'mug') {
    return {
      badge: '最后一步 · 清亮直饮',
      headline: '咖啡粉已稳稳沉在杯底，端起杯子慢饮上层清亮好咖啡！',
      deltaWaterText,
      paceTip: '端杯动作轻柔不摇晃杯底，喝到接近杯底最后一口沉粉处停口，全程干净顺滑不喝渣！',
      simpleAction: step.instruction,
    }
  }

  return {
    badge: '最后一步 · 准备享用',
    headline: '等待滴滤收尾或轻轻晃杯，马上就能品尝你的作品！',
    deltaWaterText,
    paceTip: '轻轻摇晃杯子让上下层风味均匀（分层特调除外），即可按下完成打卡！',
    simpleAction: step.instruction,
  }
}
