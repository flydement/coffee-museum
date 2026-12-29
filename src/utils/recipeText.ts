import type { BrewStep, CoffeeExhibit } from '../types/coffee'

export interface ScaledAmounts {
  factor: number
  doseGrams: number
  waterMl: number
  waterTempC: number
  scaleTarget: (target?: number) => number | undefined
}

const AMOUNT = /(?:(\d+(?:\.\d+)?)(\s*[–-]\s*))?(\d+(?:\.\d+)?)(\s?)(ml|g)(?![A-Za-z/])/g
const TEMPERATURE = /(\d+(?:\.\d+)?)(\s?°C)/g

const tidy = (value: number) =>
  String(value >= 10 ? Math.round(value) : Math.round(value * 10) / 10)

/**
 * Step copy is written for one standard cup. Rewrite its amounts so they agree with the scale
 * readout once servings, taste preset or a personal recipe change the numbers.
 */
export function scaleStepText(text: string, coffee: CoffeeExhibit, scaled: ScaledAmounts): string {
  const { recipe } = coffee
  const targets = new Set(
    coffee.steps
      .map((step) => step.targetWaterMl)
      .filter((ml): ml is number => typeof ml === 'number' && ml > 0 && ml <= recipe.waterMl)
  )

  const convert = (raw: string, unit: string): string => {
    const value = Number(raw)
    if (unit === 'g' && value === recipe.doseGrams) return String(scaled.doseGrams)
    if (value === recipe.waterMl && !(unit === 'g' && value === recipe.iceGrams)) return String(scaled.waterMl)
    if (unit === 'ml' && targets.has(value)) return String(scaled.scaleTarget(value) ?? value)
    // Milk, ice, sugar and spices only follow the number of cups
    return scaled.factor === 1 ? raw : tidy(value * scaled.factor)
  }

  return text
    .replace(AMOUNT, (_, from: string | undefined, dash: string | undefined, to: string, gap: string, unit: string) =>
      `${from ? `${convert(from, unit)}${dash}` : ''}${convert(to, unit)}${gap}${unit}`
    )
    .replace(TEMPERATURE, (whole, value: string, suffix: string) =>
      Number(value) === recipe.waterTempC ? `${scaled.waterTempC}${suffix}` : whole
    )
}

export function scaleSteps(coffee: CoffeeExhibit, scaled: ScaledAmounts): BrewStep[] {
  const { recipe } = coffee
  if (
    scaled.factor === 1 &&
    scaled.doseGrams === recipe.doseGrams &&
    scaled.waterMl === recipe.waterMl &&
    scaled.waterTempC === recipe.waterTempC
  ) {
    return coffee.steps
  }
  return coffee.steps.map((step) => ({
    ...step,
    title: scaleStepText(step.title, coffee, scaled),
    instruction: scaleStepText(step.instruction, coffee, scaled),
    baristaTip: scaleStepText(step.baristaTip, coffee, scaled),
  }))
}
