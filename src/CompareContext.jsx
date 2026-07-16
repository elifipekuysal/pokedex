import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const MAX_COMPARE = 6
const CompareContext = createContext(null)

export function CompareProvider({ children }) {
  const [compareIds, setCompareIds] = useState([])

  const addToCompare = useCallback((id) => {
    setCompareIds((prev) =>
      prev.includes(id) || prev.length >= MAX_COMPARE ? prev : [...prev, id]
    )
  }, [])

  const removeFromCompare = useCallback((id) => {
    setCompareIds((prev) => prev.filter((existingId) => existingId !== id))
  }, [])

  const clearCompare = useCallback(() => setCompareIds([]), [])

  const toggleCompare = useCallback((id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((existingId) => existingId !== id)
      if (prev.length >= MAX_COMPARE) return prev
      return [...prev, id]
    })
  }, [])

  const value = useMemo(
    () => ({
      compareIds,
      addToCompare,
      removeFromCompare,
      clearCompare,
      toggleCompare,
      maxCompare: MAX_COMPARE,
    }),
    [compareIds, addToCompare, removeFromCompare, clearCompare, toggleCompare]
  )

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
}

export function useCompare() {
  const ctx = useContext(CompareContext)
  if (!ctx) {
    throw new Error('useCompare must be used within a CompareProvider')
  }
  return ctx
}
