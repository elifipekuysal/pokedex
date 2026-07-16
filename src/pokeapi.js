const BASE_URL = 'https://pokeapi.co/api/v2'

function idFromUrl(url) {
  const match = url.match(/\/pokemon\/(\d+)\/?$/)
  return match ? Number(match[1]) : null
}

function idFromSpeciesUrl(url) {
  const match = url.match(/\/pokemon-species\/(\d+)\/?$/)
  return match ? Number(match[1]) : null
}

function idFromResourceUrl(url) {
  const match = url.match(/\/(\d+)\/?$/)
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

export async function fetchFilterOptions() {
  const [typesRes, generationsRes, abilitiesRes] = await Promise.all([
    fetch(`${BASE_URL}/type?limit=30`),
    fetch(`${BASE_URL}/generation?limit=30`),
    fetch(`${BASE_URL}/ability?limit=500`),
  ])
  if (!typesRes.ok || !generationsRes.ok || !abilitiesRes.ok) {
    throw new Error('Failed to fetch filter options')
  }
  const [typesData, generationsData, abilitiesData] = await Promise.all([
    typesRes.json(),
    generationsRes.json(),
    abilitiesRes.json(),
  ])

  const types = typesData.results
    .map((t) => t.name)
    .filter((name) => name !== 'unknown' && name !== 'shadow')
    .sort()

  const generations = generationsData.results
    .map((g) => ({ name: g.name, id: idFromResourceUrl(g.url) }))
    .sort((a, b) => a.id - b.id)

  const abilities = abilitiesData.results.map((a) => a.name).sort()

  return { types, generations, abilities }
}

async function fetchIdsForType(type) {
  const res = await fetch(`${BASE_URL}/type/${type}`)
  if (!res.ok) throw new Error(`Failed to fetch type ${type} (${res.status})`)
  const data = await res.json()
  return new Set(data.pokemon.map((p) => idFromUrl(p.pokemon.url)).filter(Boolean))
}

async function fetchIdsForGeneration(generation) {
  const res = await fetch(`${BASE_URL}/generation/${generation}`)
  if (!res.ok) throw new Error(`Failed to fetch generation ${generation} (${res.status})`)
  const data = await res.json()
  return new Set(data.pokemon_species.map((s) => idFromSpeciesUrl(s.url)).filter(Boolean))
}

async function fetchIdsForAbility(ability) {
  const res = await fetch(`${BASE_URL}/ability/${ability}`)
  if (!res.ok) throw new Error(`Failed to fetch ability ${ability} (${res.status})`)
  const data = await res.json()
  return new Set(data.pokemon.map((p) => idFromUrl(p.pokemon.url)).filter(Boolean))
}

function intersectIdSets(sets) {
  if (sets.length === 0) return null
  return sets.reduce((acc, set) => {
    if (acc === null) return set
    const result = new Set()
    for (const id of set) {
      if (acc.has(id)) result.add(id)
    }
    return result
  }, null)
}

export async function fetchPokemonByFilters({
  types = [],
  generation = null,
  ability = null,
  statTotalMin = null,
  statTotalMax = null,
}) {
  const idSetPromises = [
    ...types.map((type) => fetchIdsForType(type)),
    ...(generation ? [fetchIdsForGeneration(generation)] : []),
    ...(ability ? [fetchIdsForAbility(ability)] : []),
  ]

  const idSets = await Promise.all(idSetPromises)
  const intersected = intersectIdSets(idSets)

  let candidateIds
  if (intersected !== null) {
    candidateIds = [...intersected].sort((a, b) => a - b)
  } else {
    const listRes = await fetch(`${BASE_URL}/pokemon?limit=100000`)
    if (!listRes.ok) {
      throw new Error(`Failed to fetch Pokémon list (${listRes.status})`)
    }
    const listData = await listRes.json()
    candidateIds = listData.results
      .map((entry) => idFromUrl(entry.url))
      .filter(Boolean)
      .sort((a, b) => a - b)
  }

  const details = await Promise.all(
    candidateIds.map(async (id) => {
      const res = await fetch(`${BASE_URL}/pokemon/${id}`)
      if (!res.ok) return null
      const detail = await res.json()
      const statTotal = detail.stats.reduce((sum, s) => sum + s.base_stat, 0)
      return {
        id: detail.id,
        name: detail.name,
        sprite:
          detail.sprites?.other?.['official-artwork']?.front_default ??
          detail.sprites?.front_default ??
          null,
        types: detail.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
        statTotal,
      }
    })
  )

  return details
    .filter(Boolean)
    .filter((p) => statTotalMin == null || p.statTotal >= statTotalMin)
    .filter((p) => statTotalMax == null || p.statTotal <= statTotalMax)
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
