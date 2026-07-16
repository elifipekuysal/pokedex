import { POKEMON_TYPES, GENERATIONS, STAT_FIELDS } from './pokeapi'

export const EMPTY_FILTERS = {
  types: [],
  generation: '',
  ability: '',
  stats: Object.fromEntries(STAT_FIELDS.map(({ key }) => [key, { min: '', max: '' }])),
}

export function hasActiveFilters(filters) {
  return (
    filters.types.length > 0 ||
    filters.generation !== '' ||
    filters.ability !== '' ||
    STAT_FIELDS.some(({ key }) => filters.stats[key].min !== '' || filters.stats[key].max !== '')
  )
}

export default function PokedexFilters({ filters, onChange, abilities }) {
  function toggleType(type) {
    const types = filters.types.includes(type)
      ? filters.types.filter((t) => t !== type)
      : [...filters.types, type]
    onChange({ ...filters, types })
  }

  function setStatBound(key, bound, value) {
    onChange({
      ...filters,
      stats: {
        ...filters.stats,
        [key]: { ...filters.stats[key], [bound]: value },
      },
    })
  }

  return (
    <div className="pokedex-filters">
      <fieldset className="filter-group">
        <legend className="filter-group-label">Type</legend>
        <div className="filter-type-options">
          {POKEMON_TYPES.map((type) => (
            <label
              key={type}
              className={`filter-type-chip type-${type}${
                filters.types.includes(type) ? ' active' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={filters.types.includes(type)}
                onChange={() => toggleType(type)}
              />
              {type}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="filter-group">
        <label className="filter-group-label" htmlFor="filter-generation">
          Generation
        </label>
        <select
          id="filter-generation"
          value={filters.generation}
          onChange={(e) => onChange({ ...filters, generation: e.target.value })}
        >
          <option value="">All generations</option>
          {GENERATIONS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label className="filter-group-label" htmlFor="filter-ability">
          Ability
        </label>
        <select
          id="filter-ability"
          value={filters.ability}
          onChange={(e) => onChange({ ...filters, ability: e.target.value })}
        >
          <option value="">Any ability</option>
          {abilities.map((ability) => (
            <option key={ability} value={ability}>
              {ability.replace(/-/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="filter-group">
        <legend className="filter-group-label">Base stats</legend>
        <div className="filter-stat-grid">
          {STAT_FIELDS.map(({ key, label }) => (
            <div className="filter-stat-row" key={key}>
              <span className="filter-stat-name">{label}</span>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="Min"
                aria-label={`${label} minimum`}
                value={filters.stats[key].min}
                onChange={(e) => setStatBound(key, 'min', e.target.value)}
              />
              <input
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="Max"
                aria-label={`${label} maximum`}
                value={filters.stats[key].max}
                onChange={(e) => setStatBound(key, 'max', e.target.value)}
              />
            </div>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        className="filter-clear"
        onClick={() => onChange(EMPTY_FILTERS)}
        disabled={!hasActiveFilters(filters)}
      >
        Clear all filters
      </button>
    </div>
  )
}
