import { useEffect, useState } from 'react'
import { fetchPokemonPage } from './pokeapi'
import PokemonCard from './PokemonCard'

const PAGE_SIZE = 24

export default function PokedexGrid() {
  const [page, setPage] = useState(0)
  const [pokemon, setPokemon] = useState([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false
    setStatus('loading')

    fetchPokemonPage(PAGE_SIZE, page * PAGE_SIZE)
      .then(({ pokemon: results, total: count }) => {
        if (cancelled) return
        setPokemon(results)
        setTotal(count)
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [page])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="pokedex">
      <h1>Pokédex</h1>

      {status === 'loading' && <p className="pokedex-status">Loading Pokémon…</p>}

      {status === 'error' && (
        <p className="pokedex-status pokedex-error">
          Couldn't load Pokémon right now. Please try again later.
        </p>
      )}

      {status === 'ready' && (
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
