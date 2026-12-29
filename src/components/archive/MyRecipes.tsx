import { memo } from 'react'
import { useCatalog } from '../../context/catalogContext'
import type { CoffeeExhibit } from '../../types/coffee'
import { describeTuning, type RecipeTunings } from '../../utils/dialIn'
import { scaleRecipe } from '../../utils/platform'
import { CupEmblem } from '../Icons'

interface MyRecipesProps {
  tunings: RecipeTunings
  onBrew: (coffee: CoffeeExhibit) => void
  onReset: (coffeeId: string) => void
}

export const MyRecipes = memo(function MyRecipes({ tunings, onBrew, onReset }: MyRecipesProps) {
  const { byId } = useCatalog()
  const recipes = Object.entries(tunings).flatMap(([id, tuning]) => {
    const coffee = byId.get(id)
    return coffee ? [{ coffee, tuning, scaled: scaleRecipe(coffee, 1, 'standard', tuning) }] : []
  })
  if (recipes.length === 0) return null

  return (
    <section className="my-recipes" aria-labelledby="my-recipes-title">
      <h2 id="my-recipes-title" className="section-heading">
        我的配方 ({recipes.length})
      </h2>
      <ul>
        {recipes.map(({ coffee, tuning, scaled }) => (
          <li key={coffee.id}>
            <CupEmblem
              method={coffee.method}
              liquid={coffee.palette.liquid}
              crema={coffee.palette.crema}
              size={30}
            />
            <div>
              <strong>{coffee.name}</strong>
              <span>
                {scaled.doseGrams}g · {scaled.waterMl}ml · {scaled.waterTempC}°C
              </span>
              <small>比标准：{describeTuning(tuning)}</small>
            </div>
            <div className="my-recipes-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onBrew(coffee)}>
                冲这杯
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label={`把${coffee.name}改回馆藏标准`}
                onClick={() => onReset(coffee.id)}
              >
                改回标准
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
})
