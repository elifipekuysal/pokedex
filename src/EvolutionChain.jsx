import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEvolutionChain } from './pokeapi'

function capitalize(name) {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function EvolutionNode({ node, currentId }) {
  const isCurrent = node.id === currentId

  return (
    <div className="evolution-node-wrap">
      {node.trigger && (
        <div className="evolution-trigger">
          <span className="evolution-arrow" aria-hidden="true">
            →
          </span>
          {node.trigger}
        </div>
      )}

      <Link
        to={`/pokemon/${node.id}`}
        className={`evolution-node${isCurrent ? ' evolution-node-current' : ''}`}
        aria-current={isCurrent ? 'page' : undefined}
      >
        {node.sprite ? (
          <img src={node.sprite} alt={node.name} />
        ) : (
          <div className="evolution-node-sprite-fallback" aria-hidden="true" />
        )}
        <span className="evolution-node-name">{node.name}</span>
      </Link>

      {node.children.length > 0 && (
        <div className="evolution-children">
          {node.children.map((child) => (
            <EvolutionNode key={child.id} node={child} currentId={currentId} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function EvolutionChain({ pokemonId }) {
  const [status, setStatus] = useState('loading')
  const [chain, setChain] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')

    fetchEvolutionChain(pokemonId)
      .then((data) => {
        if (cancelled) return
        setChain(data)
        setStatus('ready')
      })
      .catch(() => {
        if (cancelled) return
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [pokemonId])

  return (
    <section className="pokemon-detail-section evolution-section">
      <h2>Evolution</h2>

      {status === 'loading' && <p className="pokedex-status">Loading evolution chain…</p>}

      {status === 'error' && (
        <p className="pokedex-status pokedex-error">Couldn't load the evolution chain.</p>
      )}

      {status === 'ready' && chain && chain.isSingleStage && (
        <p className="evolution-empty">{capitalize(chain.root.name)} doesn't evolve.</p>
      )}

      {status === 'ready' && chain && !chain.isSingleStage && (
        <div className="evolution-chain">
          <EvolutionNode node={chain.root} currentId={pokemonId} />
        </div>
      )}
    </section>
  )
}
