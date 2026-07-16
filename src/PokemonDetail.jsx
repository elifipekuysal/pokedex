import { Link, useParams } from 'react-router-dom'

export default function PokemonDetail() {
  const { id } = useParams()

  return (
    <div className="pokemon-detail">
      <Link to="/" className="back-link">
        ← Back to Pokédex
      </Link>
      <p>Detail page for Pokémon #{id} is coming soon.</p>
    </div>
  )
}
