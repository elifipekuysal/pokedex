import { Route, Routes } from 'react-router-dom'
import PokedexGrid from './PokedexGrid'
import PokemonDetail from './PokemonDetail'

export default function App() {
  return (
    <main className="app">
      <Routes>
        <Route path="/" element={<PokedexGrid />} />
        <Route path="/pokemon/:id" element={<PokemonDetail />} />
      </Routes>
    </main>
  )
}
