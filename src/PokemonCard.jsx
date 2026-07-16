import { Link } from 'react-router-dom'
import { useCompare } from './CompareContext'

export default function PokemonCard({ pokemon }) {
  const { compareIds, toggleCompare, maxCompare } = useCompare()
  const isComparing = compareIds.includes(pokemon.id)
  const isCompareFull = !isComparing && compareIds.length >= maxCompare

  return (
    <div className="pokemon-card-wrap">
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
      <button
        type="button"
        className={`compare-toggle${isComparing ? ' compare-toggle-active' : ''}`}
        onClick={(e) => {
          e.preventDefault()
          toggleCompare(pokemon.id)
        }}
        disabled={isCompareFull}
        aria-pressed={isComparing}
      >
        {isComparing ? '✓ Comparing' : '+ Compare'}
      </button>
    </div>
  )
}
