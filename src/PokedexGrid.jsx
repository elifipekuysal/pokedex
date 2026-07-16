import { useEffect, useRef, useState } from 'react'
import {
  fetchPokemonPage,
  fetchPokemonByIds,
  fetchAllPokemonIndex,
  fetchTypeMemberIds,
  fetchGenerationMemberIds,
  fetchAbilityMemberIds,
  fetchAbilityList,
  STAT_FIELDS,
} from './pokeapi'
import PokemonCard from './PokemonCard'
import PokedexFilters, { EMPTY_FILTERS, hasActiveFilters } from './PokedexFilters'

const PAGE_SIZE = 24
const FILTER_DEBOUNCE_MS = 350

function intersectSets(sets) {
  return sets.reduce((acc, set) => new Set([...acc].filter((id) => set.has(id))))
}

function statsMatch(pokemon, statsFilters) {
  return STAT_FIELDS.every(({ key }) => {
    const { min, max } = statsFilters[key]
    const value = key === 'total' ? pokemon.statTotal : pokemon.stats[key]
    if (min !== '' && value < Number(min)) return false
    if (max !== '' && value > Number(max)) return false
    return true
  })
}

export default function PokedexGrid() {
  const [page, setPage] = useState(0)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [debouncedFilters, setDebouncedFilters] = useState(EMPTY_FILTERS)
  const [pokemon, setPokemon] = useState([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('loading')
  const [abilities, setAbilities] = useState([])

  const typeCache = useRef(new Map())
  const generationCache = useRef(new Map())
  const abilityCache = useRef(new Map())
  const allIndexCache = useRef(null)

  useEffect(() => {
    fetchAbilityList()
      .then(setAbilities)
      .catch(() => setAbilities([]))
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedFilters(filters)
      setPage(0)
    }, FILTER_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [filters])

  useEffect(() => {
    let cancelled = false
    setStatus('loading')

    function getTypeMemberIdsCached(type) {
      if (!typeCache.current.has(type)) {
        typeCache.current.set(type, fetchTypeMemberIds(type))
      }
      return typeCache.current.get(type)
    }

    function getGenerationMemberIdsCached(generationId) {
      if (!generationCache.current.has(generationId)) {
        generationCache.current.set(generationId, fetchGenerationMemberIds(generationId))
      }
      return generationCache.current.get(generationId)
    }

    function getAbilityMemberIdsCached(ability) {
      if (!abilityCache.current.has(ability)) {
        abilityCache.current.set(ability, fetchAbilityMemberIds(ability))
      }
      return abilityCache.current.get(ability)
    }

    function getAllIndexCached() {
      if (!allIndexCache.current) {
        allIndexCache.current = fetchAllPokemonIndex()
      }
      return allIndexCache.current
    }

    async function run() {
      if (!hasActiveFilters(debouncedFilters)) {
        const { pokemon: results, total: count } = await fetchPokemonPage(
          PAGE_SIZE,
          page * PAGE_SIZE
        )
        if (cancelled) return
        setPokemon(results)
        setTotal(count)
        setStatus('ready')
        return
      }

      const categorySets = []
      if (debouncedFilters.types.length > 0) {
        const typeSets = await Promise.all(debouncedFilters.types.map(getTypeMemberIdsCached))
        categorySets.push(intersectSets(typeSets))
      }
      if (debouncedFilters.generation) {
        categorySets.push(await getGenerationMemberIdsCached(debouncedFilters.generation))
      }
      if (debouncedFilters.ability) {
        categorySets.push(await getAbilityMemberIdsCached(debouncedFilters.ability))
      }

      let candidateIds
      if (categorySets.length > 0) {
        candidateIds = [...intersectSets(categorySets)].sort((a, b) => a - b)
      } else {
        const index = await getAllIndexCached()
        candidateIds = index.map((entry) => entry.id).sort((a, b) => a - b)
      }

      if (cancelled) return

      const statsActive = STAT_FIELDS.some(
        ({ key }) =>
          debouncedFilters.stats[key].min !== '' || debouncedFilters.stats[key].max !== ''
      )

      if (statsActive) {
        const details = await fetchPokemonByIds(candidateIds)
        if (cancelled) return
        const matched = details.filter((p) => statsMatch(p, debouncedFilters.stats))
        setTotal(matched.length)
        setPokemon(matched.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE))
        setStatus('ready')
      } else {
        const pageIds = candidateIds.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
        const results = await fetchPokemonByIds(pageIds)
        if (cancelled) return
        setTotal(candidateIds.length)
        setPokemon(results)
        setStatus('ready')
      }
    }

    run().catch(() => {
      if (!cancelled) setStatus('error')
    })

    return () => {
      cancelled = true
    }
  }, [page, debouncedFilters])

  const totalPages = Math.ceil(total / PAGE_SIZE)
  const filtering = hasActiveFilters(debouncedFilters)

  return (
    <div className="pokedex">
      <h1>Pokédex</h1>

      <PokedexFilters filters={filters} onChange={setFilters} abilities={abilities} />

      {status !== 'error' && (
        <p className="pokedex-result-count">
          {filtering ? `${total} Pokémon match your filters` : `${total} Pokémon`}
        </p>
      )}

      {status === 'loading' && <p className="pokedex-status">Loading Pokémon…</p>}

      {status === 'error' && (
        <p className="pokedex-status pokedex-error">
          Couldn't load Pokémon right now. Please try again later.
        </p>
      )}

      {status === 'ready' && total === 0 && (
        <p className="pokedex-status pokedex-empty">No Pokémon match the selected filters.</p>
      )}

      {status === 'ready' && total > 0 && (
        <>
          <div className="pokedex-grid">
            {pokemon.map((p) => (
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
