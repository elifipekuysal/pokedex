const BASE_URL = 'https://pokeapi.co/api/v2'

function idFromUrl(url) {
  const match = url.match(/\/pokemon\/(\d+)\/?$/)
  return match ? Number(match[1]) : null
}

function idFromSpeciesUrl(url) {
  const match = url.match(/\/pokemon-species\/(\d+)\/?$/)
  return match ? Number(match[1]) : null
}

function mapPokemonListItem(detail) {
  const statsByKey = Object.fromEntries(detail.stats.map((s) => [s.stat.name, s.base_stat]))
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
    abilities: detail.abilities.map((a) => a.ability.name),
    stats: statsByKey,
    statTotal: Object.values(statsByKey).reduce((sum, value) => sum + value, 0),
  }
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
      return mapPokemonListItem(detail)
    })
  )

  return {
    pokemon: results,
    total: listData.count,
  }
}

export async function fetchPokemonById(id) {
  const res = await fetch(`${BASE_URL}/pokemon/${id}`)
  if (!res.ok) return null
  const detail = await res.json()
  return mapPokemonListItem(detail)
}

export async function fetchPokemonByIds(ids) {
  const results = await Promise.all(ids.map((id) => fetchPokemonById(id)))
  return results.filter(Boolean)
}

export async function fetchAllPokemonIndex() {
  const res = await fetch(`${BASE_URL}/pokemon?limit=2000`)
  if (!res.ok) {
    throw new Error(`Failed to fetch Pokémon index (${res.status})`)
  }
  const data = await res.json()
  return data.results
    .map((entry) => ({ id: idFromUrl(entry.url), name: entry.name }))
    .filter((entry) => entry.id !== null)
}

export async function fetchTypeMemberIds(typeName) {
  const res = await fetch(`${BASE_URL}/type/${typeName}`)
  if (!res.ok) {
    throw new Error(`Failed to fetch type ${typeName} (${res.status})`)
  }
  const data = await res.json()
  return new Set(
    data.pokemon
      .map((entry) => idFromUrl(entry.pokemon.url))
      .filter((id) => id !== null)
  )
}

export async function fetchGenerationMemberIds(generationId) {
  const res = await fetch(`${BASE_URL}/generation/${generationId}`)
  if (!res.ok) {
    throw new Error(`Failed to fetch generation ${generationId} (${res.status})`)
  }
  const data = await res.json()
  return new Set(
    data.pokemon_species
      .map((entry) => idFromSpeciesUrl(entry.url))
      .filter((id) => id !== null)
  )
}

export async function fetchAbilityMemberIds(abilityName) {
  const res = await fetch(`${BASE_URL}/ability/${abilityName}`)
  if (!res.ok) {
    throw new Error(`Failed to fetch ability ${abilityName} (${res.status})`)
  }
  const data = await res.json()
  return new Set(
    data.pokemon
      .map((entry) => idFromUrl(entry.pokemon.url))
      .filter((id) => id !== null)
  )
}

export async function fetchAbilityList() {
  const res = await fetch(`${BASE_URL}/ability?limit=400`)
  if (!res.ok) {
    throw new Error(`Failed to fetch ability list (${res.status})`)
  }
  const data = await res.json()
  return data.results.map((entry) => entry.name).sort()
}

export const POKEMON_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
  'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark',
  'steel', 'fairy',
]

export const GENERATIONS = [
  { id: 1, label: 'Generation I' },
  { id: 2, label: 'Generation II' },
  { id: 3, label: 'Generation III' },
  { id: 4, label: 'Generation IV' },
  { id: 5, label: 'Generation V' },
  { id: 6, label: 'Generation VI' },
  { id: 7, label: 'Generation VII' },
  { id: 8, label: 'Generation VIII' },
  { id: 9, label: 'Generation IX' },
]

export const STAT_FIELDS = [
  { key: 'hp', label: 'HP' },
  { key: 'attack', label: 'Attack' },
  { key: 'defense', label: 'Defense' },
  { key: 'special-attack', label: 'Sp. Atk' },
  { key: 'special-defense', label: 'Sp. Def' },
  { key: 'speed', label: 'Speed' },
  { key: 'total', label: 'Total' },
]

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

function describeEvolutionDetail(detail) {
  if (!detail) return null
  const trigger = detail.trigger?.name

  if (trigger === 'level-up') {
    if (detail.min_level) return `Level ${detail.min_level}`
    if (detail.min_happiness) return 'High friendship'
    if (detail.min_beauty) return 'High beauty'
    if (detail.known_move) return `Learn ${detail.known_move.name.replace(/-/g, ' ')}`
    if (detail.known_move_type) return `Learn a ${detail.known_move_type.name}-type move`
    if (detail.held_item) return `Level up holding ${detail.held_item.name.replace(/-/g, ' ')}`
    if (detail.time_of_day) return `Level up (${detail.time_of_day})`
    return 'Level up'
  }
  if (trigger === 'trade') {
    return detail.held_item
      ? `Trade holding ${detail.held_item.name.replace(/-/g, ' ')}`
      : 'Trade'
  }
  if (trigger === 'use-item') {
    return detail.item ? `Use ${detail.item.name.replace(/-/g, ' ')}` : 'Use item'
  }
  if (trigger === 'shed') return 'Level up with an empty party slot'
  if (trigger) return trigger.replace(/-/g, ' ')
  return null
}

function buildEvolutionNode(chainLink, trigger) {
  return {
    id: idFromSpeciesUrl(chainLink.species.url),
    name: chainLink.species.name,
    trigger,
    children: chainLink.evolves_to.map((child) =>
      buildEvolutionNode(child, describeEvolutionDetail(child.evolution_details?.[0]))
    ),
  }
}

function flattenEvolutionNodes(node, acc = []) {
  acc.push(node)
  node.children.forEach((child) => flattenEvolutionNodes(child, acc))
  return acc
}

function attachSprites(node, spriteMap) {
  return {
    ...node,
    sprite: spriteMap.get(node.id) ?? null,
    children: node.children.map((child) => attachSprites(child, spriteMap)),
  }
}

export async function fetchEvolutionChain(idOrName) {
  const speciesRes = await fetch(`${BASE_URL}/pokemon-species/${idOrName}`)
  if (!speciesRes.ok) {
    throw new Error(`Failed to fetch species ${idOrName} (${speciesRes.status})`)
  }
  const species = await speciesRes.json()

  const chainRes = await fetch(species.evolution_chain.url)
  if (!chainRes.ok) {
    throw new Error(`Failed to fetch evolution chain for ${idOrName} (${chainRes.status})`)
  }
  const chainData = await chainRes.json()

  const root = buildEvolutionNode(chainData.chain, null)
  const flatNodes = flattenEvolutionNodes(root)

  const spriteEntries = await Promise.all(
    flatNodes.map(async (node) => {
      const res = await fetch(`${BASE_URL}/pokemon/${node.id}`)
      if (!res.ok) return [node.id, null]
      const detail = await res.json()
      return [
        node.id,
        detail.sprites?.other?.['official-artwork']?.front_default ??
          detail.sprites?.front_default ??
          null,
      ]
    })
  )

  return {
    root: attachSprites(root, new Map(spriteEntries)),
    isSingleStage: flatNodes.length === 1,
  }
}
