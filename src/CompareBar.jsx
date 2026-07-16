import { Link, useLocation } from 'react-router-dom'
import { useCompare } from './CompareContext'

export default function CompareBar() {
  const { compareIds, clearCompare } = useCompare()
  const location = useLocation()

  if (compareIds.length === 0 || location.pathname === '/compare') {
    return null
  }

  return (
    <div className="compare-bar">
      <span className="compare-bar-count">
        {compareIds.length} Pokémon selected
      </span>
      <Link to="/compare" className="compare-bar-link">
        Compare
      </Link>
      <button type="button" className="compare-bar-clear" onClick={clearCompare}>
        Clear
      </button>
    </div>
  )
}
