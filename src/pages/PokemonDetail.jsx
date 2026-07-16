import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchPokemon } from '../api/pokeapi'

const STAT_LABELS = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Speed',
}

const TYPE_COLORS = {
  normal: '#a8a878',
  fire: '#f08030',
  water: '#6890f0',
  electric: '#f8d030',
  grass: '#78c850',
  ice: '#98d8d8',
  fighting: '#c03028',
  poison: '#a040a0',
  ground: '#e0c068',
  flying: '#a890f0',
  psychic: '#f85888',
  bug: '#a8b820',
  rock: '#b8a038',
  ghost: '#705898',
  dragon: '#7038f8',
  dark: '#705848',
  steel: '#b8b8d0',
  fairy: '#ee99ac',
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatName(text) {
  return text.split('-').map(capitalize).join(' ')
}

export default function PokemonDetail() {
  const { id } = useParams()
  const [pokemon, setPokemon] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setError(null)

    fetchPokemon(id)
      .then((data) => {
        if (cancelled) return
        setPokemon(data)
        setStatus('success')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message)
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [id])

  if (status === 'loading') {
    return (
      <main className="detail detail-status">
        <p>Loading Pokémon…</p>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="detail detail-status">
        <p>{error}</p>
        <Link className="back-link" to="/">
          &larr; Back to Pokédex
        </Link>
      </main>
    )
  }

  const artwork =
    pokemon.sprites?.other?.['official-artwork']?.front_default ??
    pokemon.sprites?.front_default

  return (
    <main className="detail">
      <Link className="back-link" to="/">
        &larr; Back to Pokédex
      </Link>

      <header className="detail-header">
        {artwork && <img className="detail-artwork" src={artwork} alt={pokemon.name} />}
        <div>
          <p className="detail-dex">#{String(pokemon.id).padStart(3, '0')}</p>
          <h1 className="detail-name">{formatName(pokemon.name)}</h1>
          <div className="detail-types">
            {pokemon.types.map(({ type }) => (
              <span
                key={type.name}
                className="type-badge"
                style={{ backgroundColor: TYPE_COLORS[type.name] ?? '#777' }}
              >
                {formatName(type.name)}
              </span>
            ))}
          </div>
        </div>
      </header>

      <section className="detail-section">
        <h2>Physical</h2>
        <dl className="detail-grid">
          <div>
            <dt>Height</dt>
            <dd>{(pokemon.height / 10).toFixed(1)} m</dd>
          </div>
          <div>
            <dt>Weight</dt>
            <dd>{(pokemon.weight / 10).toFixed(1)} kg</dd>
          </div>
        </dl>
      </section>

      <section className="detail-section">
        <h2>Abilities</h2>
        <ul className="ability-list">
          {pokemon.abilities.map(({ ability, is_hidden }) => (
            <li key={ability.name}>
              {formatName(ability.name)}
              {is_hidden && <span className="hidden-tag"> (Hidden)</span>}
            </li>
          ))}
        </ul>
      </section>

      <section className="detail-section">
        <h2>Base Stats</h2>
        <div className="stat-list">
          {pokemon.stats.map(({ stat, base_stat }) => (
            <div className="stat-row" key={stat.name}>
              <span className="stat-label">{STAT_LABELS[stat.name] ?? formatName(stat.name)}</span>
              <span className="stat-bar-track">
                <span
                  className="stat-bar-fill"
                  style={{ width: `${Math.min(100, (base_stat / 255) * 100)}%` }}
                />
              </span>
              <span className="stat-value">{base_stat}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
