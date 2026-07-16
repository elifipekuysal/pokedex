import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchPokemonDetail } from './pokeapi'
import { useCompare } from './CompareContext'

export default function ComparePage() {
  const { compareIds, removeFromCompare, clearCompare } = useCompare()
  const detailsRef = useRef({})
  const [, setVersion] = useState(0)
  const [status, setStatus] = useState('ready')

  useEffect(() => {
    const missingIds = compareIds.filter((id) => !(id in detailsRef.current))
    if (missingIds.length === 0) return undefined

    let cancelled = false
    setStatus('loading')

    Promise.all(
      missingIds.map((id) =>
        fetchPokemonDetail(id)
          .then((data) => [id, data])
          .catch(() => [id, null])
      )
    ).then((entries) => {
      if (cancelled) return
      entries.forEach(([id, data]) => {
        detailsRef.current[id] = data
      })
      setStatus('ready')
      setVersion((v) => v + 1)
    })

    return () => {
      cancelled = true
    }
  }, [compareIds])

  const entries = compareIds.map((id) => ({ id, data: detailsRef.current[id] ?? null }))
  const loaded = entries.filter((e) => e.data)

  return (
    <div className="compare-page">
      <Link to="/" className="back-link">
        ← Back to Pokédex
      </Link>

      <h1>Compare Pokémon</h1>

      {compareIds.length === 0 && (
        <p className="pokedex-status">
          No Pokémon selected yet. Head back to the Pokédex and add some to compare.
        </p>
      )}

      {compareIds.length > 0 && status === 'loading' && loaded.length === 0 && (
        <p className="pokedex-status">Loading comparison…</p>
      )}

      {compareIds.length > 0 && (loaded.length > 0 || status === 'ready') && (
        <>
          <div className="compare-actions">
            <button type="button" onClick={clearCompare}>
              Clear all
            </button>
          </div>

          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th className="compare-row-label" scope="col" />
                  {entries.map(({ id, data }) => (
                    <th key={id} scope="col" className="compare-col-head">
                      <button
                        type="button"
                        className="compare-remove"
                        onClick={() => removeFromCompare(id)}
                        aria-label={`Remove ${data ? data.name : `Pokémon #${id}`} from comparison`}
                      >
                        ×
                      </button>
                      {data ? (
                        <>
                          <span className="compare-dex">
                            #{String(data.id).padStart(3, '0')}
                          </span>
                          {data.sprite ? (
                            <img src={data.sprite} alt={data.name} />
                          ) : (
                            <div className="pokemon-card-sprite-fallback" aria-hidden="true" />
                          )}
                          <span className="compare-name">{data.name}</span>
                        </>
                      ) : (
                        <span className="pokedex-status pokedex-error">Couldn't load</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Type</th>
                  {entries.map(({ id, data }) => (
                    <td key={id}>
                      {data ? (
                        <span className="compare-badge-list">
                          {data.types.map((type) => (
                            <span key={type} className={`type-badge type-${type}`}>
                              {type}
                            </span>
                          ))}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row">Abilities</th>
                  {entries.map(({ id, data }) => (
                    <td key={id}>
                      {data ? (
                        <span className="compare-badge-list">
                          {data.abilities.map((ability) => (
                            <span key={ability.name} className="compare-ability-badge">
                              {ability.name.replace(/-/g, ' ')}
                              {ability.isHidden && (
                                <span className="pokemon-detail-hidden"> (hidden)</span>
                              )}
                            </span>
                          ))}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row">Height</th>
                  {entries.map(({ id, data }) => (
                    <td key={id}>{data ? `${data.height} m` : '—'}</td>
                  ))}
                </tr>

                <tr>
                  <th scope="row">Weight</th>
                  {entries.map(({ id, data }) => (
                    <td key={id}>{data ? `${data.weight} kg` : '—'}</td>
                  ))}
                </tr>

                {loaded.length > 0 &&
                  loaded[0].data.stats.map((stat, statIndex) => {
                    const values = entries
                      .map(({ data }) => data?.stats[statIndex]?.value)
                      .filter((value) => value != null)
                    const max = values.length ? Math.max(...values) : null

                    return (
                      <tr key={stat.name}>
                        <th scope="row">{stat.name}</th>
                        {entries.map(({ id, data }) => {
                          const value = data?.stats[statIndex]?.value
                          const isHighest = value != null && value === max
                          return (
                            <td
                              key={id}
                              className={isHighest ? 'compare-stat-highest' : undefined}
                            >
                              {value ?? '—'}
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
