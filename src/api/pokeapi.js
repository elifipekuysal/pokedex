const BASE_URL = 'https://pokeapi.co/api/v2'

export async function fetchPokemon(idOrName) {
  const response = await fetch(`${BASE_URL}/pokemon/${idOrName}`)
  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? `No Pokémon found for "${idOrName}"`
        : `Failed to load Pokémon (status ${response.status})`,
    )
  }
  return response.json()
}
