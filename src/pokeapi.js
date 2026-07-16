const BASE_URL = 'https://pokeapi.co/api/v2'

function idFromUrl(url) {
  const match = url.match(/\/pokemon\/(\d+)\/?$/)
  return match ? Number(match[1]) : null
}

function idFromSpeciesUrl(url) {
  const match = url.match(/\/pokemon-species\/(\d+)\/?$/)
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
