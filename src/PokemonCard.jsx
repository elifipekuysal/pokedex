import { Link } from 'react-router-dom'

export default function PokemonCard({ pokemon }) {
  return (
    <Link to={`/pokemon/${pokemon.id}`} className="pokemon-card">
      <span className="pokemon-card-dex">#{String(pokemon.id).padStart(3, '0')}</span>
      {pokemon.sprite ? (
        <img src={pokemon.sprite} alt={pokemon.name} loading="lazy" />
      ) : (
        <div className="pokemon-card-sprite-fallback" aria-hidden="true" />
      )}
      <span className="pokemon-card-name">{pokemon.name}</span>
      <span className="pokemon-card-types">
        {pokemon.types.map((type) => (
          <span key={type} className={`type-badge type-${type}`}>
            {type}
          </span>
        ))}
      </span>
    </Link>
  )
}
