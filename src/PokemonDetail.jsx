import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchPokemonDetail } from './pokeapi'
import EvolutionChain from './EvolutionChain'
import { useCompare } from './CompareContext'

const MAX_STAT = 255

export default function PokemonDetail() {
  const { id } = useParams()
  const [pokemon, setPokemon] = useState(null)
  const [status, setStatus] = useState('loading')
  const { compareIds, toggleCompare, maxCompare } = useCompare()

  useEffect(() => {
    let cancelled = false
    setStatus('loading')

    fetchPokemonDetail(id)
      .then((data) => {
        if (cancelled) return
        setPokemon(data)
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <div className="pokemon-detail">
      <Link to="/" className="back-link">
        ← Back to Pokédex
      </Link>

      {status === 'loading' && <p className="pokedex-status">Loading Pokémon…</p>}

      {status === 'error' && (
        <p className="pokedex-status pokedex-error">
          Couldn't load that Pokémon. It may not exist, or something went wrong.
        </p>
      )}

      {status === 'ready' && pokemon && (
        <div className="pokemon-detail-card">
          <span className="pokemon-detail-dex">#{String(pokemon.id).padStart(3, '0')}</span>

          {pokemon.sprite ? (
            <img
              className="pokemon-detail-sprite"
              src={pokemon.sprite}
              alt={pokemon.name}
            />
          ) : (
            <div className="pokemon-detail-sprite pokemon-card-sprite-fallback" aria-hidden="true" />
          )}

          <h1 className="pokemon-detail-name">{pokemon.name}</h1>

          <div className="pokemon-detail-types">
            {pokemon.types.map((type) => (
              <span key={type} className={`type-badge type-${type}`}>
                {type}
              </span>
            ))}
          </div>

          <button
            type="button"
            className={`compare-toggle${
              compareIds.includes(pokemon.id) ? ' compare-toggle-active' : ''
            }`}
            onClick={() => toggleCompare(pokemon.id)}
            disabled={!compareIds.includes(pokemon.id) && compareIds.length >= maxCompare}
          >
            {compareIds.includes(pokemon.id) ? '✓ In comparison' : '+ Add to comparison'}
          </button>

          <div className="pokemon-detail-meta">
            <div>
              <span className="pokemon-detail-meta-label">Height</span>
              <span>{pokemon.height} m</span>
            </div>
            <div>
              <span className="pokemon-detail-meta-label">Weight</span>
              <span>{pokemon.weight} kg</span>
            </div>
          </div>

          <section className="pokemon-detail-section">
            <h2>Abilities</h2>
            <ul className="pokemon-detail-abilities">
              {pokemon.abilities.map((ability) => (
                <li key={ability.name}>
                  {ability.name.replace(/-/g, ' ')}
                  {ability.isHidden && <span className="pokemon-detail-hidden"> (hidden)</span>}
                </li>
              ))}
            </ul>
          </section>

          <section className="pokemon-detail-section">
            <h2>Base stats</h2>
            <dl className="pokemon-detail-stats">
              {pokemon.stats.map((stat) => (
                <div key={stat.name} className="pokemon-detail-stat-row">
                  <dt>{stat.name}</dt>
                  <dd>
                    <span className="pokemon-detail-stat-value">{stat.value}</span>
                    <span className="pokemon-detail-stat-bar">
                      <span
                        className="pokemon-detail-stat-bar-fill"
                        style={{ width: `${Math.min(100, (stat.value / MAX_STAT) * 100)}%` }}
                      />
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <EvolutionChain pokemonId={pokemon.id} />
        </div>
      )}
    </div>
  )
}
