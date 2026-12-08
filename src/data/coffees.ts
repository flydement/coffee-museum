import type { CoffeeExhibit } from '../types/coffee'
import {
  CORE_COFFEE_EXHIBITS,
  CURATOR_SCENARIOS,
  MOOD_FLAVOR_OPTIONS,
  TOTAL_CATALOG_COUNT,
} from './coffeesCore'
import { EXPANSION_COFFEE_EXHIBITS } from './coffeesExpansion'

export { CORE_COFFEE_EXHIBITS, CURATOR_SCENARIOS, MOOD_FLAVOR_OPTIONS, TOTAL_CATALOG_COUNT }

export const COFFEE_EXHIBITS: CoffeeExhibit[] = [
  ...CORE_COFFEE_EXHIBITS,
  ...EXPANSION_COFFEE_EXHIBITS,
]
