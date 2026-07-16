import { useEffect, useMemo, useState } from 'react'
import { fetchFilterOptions, fetchPokemonByFilters, fetchPokemonPage } from './pokeapi'
import PokemonCard from './PokemonCard'

const PAGE_SIZE = 24

function formatTypeLabel(name) {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function formatAbilityLabel(name) {
  return name
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function formatGenerationLabel(name) {
  const roman = name.replace('generation-', '').toUpperCase()
  return `Generation ${roman}`
}

export default function PokedexGrid() {
  const [page, setPage] = useState(0)
  const [pokemon, setPokemon] = useState([])
  const [serverTotal, setServerTotal] = useState(0)
  const [filteredResults, setFilteredResults] = useState([])
  const [status, setStatus] = useState('loading')

  const [filterOptions, setFilterOptions] = useState({ types: [], generations: [], abilities: [] })
  const [selectedTypes, setSelectedTypes] = useState([])
  const [selectedGeneration, setSelectedGeneration] = useState('')
  const [selectedAbility, setSelectedAbility] = useState('')
  const [statMinInput, setStatMinInput] = useState('')
  const [statMaxInput, setStatMaxInput] = useState('')
  const [statTotalMin, setStatTotalMin] = useState(null)
  const [statTotalMax, setStatTotalMax] = useState(null)

  const hasActiveFilters =
    selectedTypes.length > 0 || selectedGeneration !== '' || selectedAbility !== '' || statTotalMin != null || statTotalMax != null

  useEffect(() => {
    fetchFilterOptions()
      .then(setFilterOptions)
      .catch(() => {})
  }, [])

  useEffect(() => {
    const handle = setTimeout(() => {
      setStatTotalMin(statMinInput === '' ? null : Number(statMinInput))
    }, 400)
    return () => clearTimeout(handle)
  }, [statMinInput])

  useEffect(() => {
    const handle = setTimeout(() => {
      setStatTotalMax(statMaxInput === '' ? null : Number(statMaxInput))
    }, 400)
    return () => clearTimeout(handle)
  }, [statMaxInput])

  useEffect(() => {
    setPage(0)
  }, [selectedTypes, selectedGeneration, selectedAbility, statTotalMin, statTotalMax])

  useEffect(() => {
    if (hasActiveFilters) return
    let cancelled = false
    setStatus('loading')

    fetchPokemonPage(PAGE_SIZE, page * PAGE_SIZE)
      .then(({ pokemon: results, total: count }) => {
        if (cancelled) return
        setPokemon(results)
        setServerTotal(count)
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [hasActiveFilters, page])

  useEffect(() => {
    if (!hasActiveFilters) return
    let cancelled = false
    setStatus('loading')

    fetchPokemonByFilters({
      types: selectedTypes,
      generation: selectedGeneration || null,
      ability: selectedAbility || null,
      statTotalMin,
      statTotalMax,
    })
      .then((results) => {
        if (cancelled) return
        setFilteredResults(results)
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [hasActiveFilters, selectedTypes, selectedGeneration, selectedAbility, statTotalMin, statTotalMax])

  const total = hasActiveFilters ? filteredResults.length : serverTotal
  const totalPages = Math.ceil(total / PAGE_SIZE)

  const displayedPokemon = useMemo(() => {
    if (!hasActiveFilters) return pokemon
    return filteredResults.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
  }, [hasActiveFilters, pokemon, filteredResults, page])

  function toggleType(type) {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    )
  }

  function clearFilters() {
    setSelectedTypes([])
    setSelectedGeneration('')
    setSelectedAbility('')
    setStatMinInput('')
    setStatMaxInput('')
    setStatTotalMin(null)
    setStatTotalMax(null)
  }

  return (
    <div className="pokedex">
      <h1>Pokédex</h1>

      <div className="pokedex-filters">
        <div className="filter-group">
          <span className="filter-label">Type</span>
          <div className="filter-type-list">
            {filterOptions.types.map((type) => (
              <button
                key={type}
                type="button"
                className={`type-badge type-${type} filter-type-toggle${
                  selectedTypes.includes(type) ? ' filter-type-toggle-active' : ''
                }`}
                aria-pressed={selectedTypes.includes(type)}
                onClick={() => toggleType(type)}
              >
                {formatTypeLabel(type)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="generation-filter">
            Generation
          </label>
          <select
            id="generation-filter"
            value={selectedGeneration}
            onChange={(e) => setSelectedGeneration(e.target.value)}
          >
            <option value="">All generations</option>
            {filterOptions.generations.map((generation) => (
              <option key={generation.name} value={generation.name}>
                {formatGenerationLabel(generation.name)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="ability-filter">
            Ability
          </label>
          <select
            id="ability-filter"
            value={selectedAbility}
            onChange={(e) => setSelectedAbility(e.target.value)}
          >
            <option value="">All abilities</option>
            {filterOptions.abilities.map((ability) => (
              <option key={ability} value={ability}>
                {formatAbilityLabel(ability)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <span className="filter-label">Total base stats</span>
          <div className="filter-stat-range">
            <input
              type="number"
              inputMode="numeric"
              placeholder="Min"
              aria-label="Minimum total base stats"
              value={statMinInput}
              onChange={(e) => setStatMinInput(e.target.value)}
            />
            <span>–</span>
            <input
              type="number"
              inputMode="numeric"
              placeholder="Max"
              aria-label="Maximum total base stats"
              value={statMaxInput}
              onChange={(e) => setStatMaxInput(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-group filter-actions">
          <button type="button" className="filter-clear" onClick={clearFilters} disabled={!hasActiveFilters}>
            Clear all filters
          </button>
          {hasActiveFilters && status === 'ready' && (
            <span className="filter-count">
              {total} {total === 1 ? 'Pokémon matches' : 'Pokémon match'}
            </span>
          )}
        </div>
      </div>

      {status === 'loading' && <p className="pokedex-status">Loading Pokémon…</p>}

      {status === 'error' && (
        <p className="pokedex-status pokedex-error">
          Couldn't load Pokémon right now. Please try again later.
        </p>
      )}

      {status === 'ready' && total === 0 && (
        <p className="pokedex-status">No Pokémon match the selected filters.</p>
      )}

      {status === 'ready' && total > 0 && (
        <>
          <div className="pokedex-grid">
            {displayedPokemon.map((p) => (
              <PokemonCard key={p.id} pokemon={p} />
            ))}
          </div>

          <div className="pokedex-pagination">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              Previous
            </button>
            <span>
              Page {page + 1} of {totalPages || 1}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page + 1 >= totalPages}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  )
}
