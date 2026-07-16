import { Route, Routes } from 'react-router-dom'
import PokedexGrid from './PokedexGrid'
import PokemonDetail from './PokemonDetail'
import ComparePage from './ComparePage'
import CompareBar from './CompareBar'

export default function App() {
  return (
    <main className="app">
      <Routes>
        <Route path="/" element={<PokedexGrid />} />
        <Route path="/pokemon/:id" element={<PokemonDetail />} />
        <Route path="/compare" element={<ComparePage />} />
      </Routes>
      <CompareBar />
    </main>
  )
}
