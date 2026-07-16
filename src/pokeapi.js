const BASE_URL = 'https://pokeapi.co/api/v2'

function idFromUrl(url) {
  const match = url.match(/\/pokemon\/(\d+)\/?$/)
  return match ? Number(match[1]) : null
}

export async function fetchPokemonPage(limit, offset) {
  const listRes = await fetch(`${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`)
  if (!listRes.ok) {
    throw new Error(`Failed to fetch Pokémon list (${listRes.status})`)
  }
  const listData = await listRes.json()

  const results = await Promise.all(
    listData.results.map(async (entry) => {
      const id = idFromUrl(entry.url)
      const detailRes = await fetch(`${BASE_URL}/pokemon/${id}`)
      if (!detailRes.ok) {
        throw new Error(`Failed to fetch details for ${entry.name} (${detailRes.status})`)
      }
      const detail = await detailRes.json()
      return {
        id: detail.id,
        name: detail.name,
        sprite:
          detail.sprites?.other?.['official-artwork']?.front_default ??
          detail.sprites?.front_default ??
          null,
        types: detail.types
          .sort((a, b) => a.slot - b.slot)
          .map((t) => t.type.name),
      }
    })
  )

  return {
    pokemon: results,
    total: listData.count,
  }
}

const STAT_LABELS = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Speed',
}

export async function fetchPokemonDetail(idOrName) {
  const res = await fetch(`${BASE_URL}/pokemon/${idOrName}`)
  if (!res.ok) {
    throw new Error(`Failed to fetch Pokémon ${idOrName} (${res.status})`)
  }
  const detail = await res.json()

  return {
    id: detail.id,
    name: detail.name,
    sprite:
      detail.sprites?.other?.['official-artwork']?.front_default ??
      detail.sprites?.front_default ??
      null,
    types: detail.types
      .sort((a, b) => a.slot - b.slot)
      .map((t) => t.type.name),
    height: detail.height / 10,
    weight: detail.weight / 10,
    abilities: detail.abilities
      .sort((a, b) => a.slot - b.slot)
      .map((a) => ({ name: a.ability.name, isHidden: a.is_hidden })),
    stats: detail.stats.map((s) => ({
      name: STAT_LABELS[s.stat.name] ?? s.stat.name,
      value: s.base_stat,
    })),
  }
}
