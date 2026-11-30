import { LONG_CACHE, query } from '@/db'
import { computed, shallowRef } from 'vue'
import { computedAsync } from '@vueuse/core'
import { GameVendor, regionToGame } from '../wot'

type Arena = {
  region: string;
  game: GameVendor;
  tag: string;
  gameplay: string;
  season: string;
  winnerIfExtermination: number | null;
  winnerIfTimeout: number | null;
  minimap: string;
  bbox: {
    bottomLeft: { x: number; y: number };
    upperRight: { x: number; y: number };
  };
  bases: {
    team: number;
    positions: { x: number; y: number }[];
  }[];
  spawn: {
    team: number;
    positions: { x: number; y: number }[];
  }[];
  poi: {
    position: { x: number; y: number };
    type: number;
  }[];
  control: Array<{ x: number; y: number }>;
}

export type ArenaTeamSide = 'top' | 'bottom' | 'left' | 'right'
export type ArenaTeamSides = Readonly<Record<1 | 2, ArenaTeamSide>>

type ArenasLatest = {
  region: string;
  gameVersionFull: string;
  gameVersion: string;
  gameVersionHash: string;
  tag: string;
  gameplay: string;
  datetime: string;
  gameVersionComp: string;
  name: string;
  season: string;
  minimap: string;

  winnerIfTimeout: number | null;        // Nullable(UInt8)
  winnerIfExtermination: number | null;  // Nullable(UInt8)

  'bbox.bottomLeft': [number, number];   // Tuple(Float32, Float32)
  'bbox.upperRight': [number, number];   // Tuple(Float32, Float32)

  'base.team': number[];                 // Array(UInt8)
  'base.positions': Array<Array<[number, number]>>;  // Array(Array(Tuple(Float32, Float32)))

  'spawn.team': number[];                // Array(UInt8)
  'spawn.positions': Array<Array<[number, number]>>; // Array(Array(Tuple(Float32, Float32)))

  control: Array<[number, number]>;      // Array(Tuple(Float32, Float32))
  'poi.position': Array<[number, number]>; // Array(Tuple(Float32, Float32))
  'poi.type': number[];                  // Array(UInt8)
};

const evaluatingArenas = shallowRef(true)
export const arenas = computedAsync<Arena[]>(loadArenas, [], {
  lazy: true,
  evaluating: evaluatingArenas,
  onError: console.error,
})
export const arenaLayoutsLoading = computed(() => {
  void arenas.value
  return evaluatingArenas.value
})

const arenasMap = computed(() => new Map<string, Arena>(
  arenas.value.map((arena) => [arenaKey(arena.game, arena.tag, arena.gameplay), arena])
))

function arenaKey(game: GameVendor, tag: string, gameplay: string): string {
  return `${game}:${tag}:${gameplay}`
}

export function getArenaMeta(game: GameVendor, tag: string, gameplay: string) {
  if (tag.startsWith('spaces/')) tag = tag.replace('spaces/', '')
  return arenasMap.value.get(arenaKey(game, tag, gameplay))
}

export function relativeMapPosition(position: { x: number, y: number }, meta: Arena) {
  const bbox = meta.bbox
  const x = (position.x - bbox.bottomLeft.x) / (bbox.upperRight.x - bbox.bottomLeft.x)
  const y = 1 - (position.y - bbox.bottomLeft.y) / (bbox.upperRight.y - bbox.bottomLeft.y)
  return { x, y }
}

const MINIMUM_VERTICAL_SEPARATION = 0.2
const MINIMUM_HORIZONTAL_SEPARATION = 0.05
const OPPOSITE_SIDE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const
const firstTeamSideOverrides = new Map<string, ArenaTeamSide>([
  // На этих картах команда 1 наступает в направлении +Z, снизу вверх по миникарте.
  ['epic:208_bf_epic_normandy', 'bottom'],
  ['epic:209_epic_suburbia', 'bottom'],
  ['epic:210_bf_epic_desert', 'bottom'],
])

export function getArenaTeamSides(game: GameVendor, tag: string, gameplay: string): ArenaTeamSides | undefined {
  const override = firstTeamSideOverrides.get(`${gameplay}:${tag.replace(/^spaces\//, '')}`)
  if (override) return { 1: override, 2: OPPOSITE_SIDE[override] }

  const arena = getArenaMeta(game, tag, gameplay)
  if (!arena) return

  const teams = new Set([...arena.spawn, ...arena.bases].map(({ team }) => team).filter(team => team > 0))
  if (teams.size !== 2 || !teams.has(1) || !teams.has(2)) return

  const side = firstTeamSide(arena, arena.spawn) ?? firstTeamSide(arena, arena.bases)
  if (side) return { 1: side, 2: OPPOSITE_SIDE[side] }
}

function teamCenter(groups: Arena['spawn'], team: number) {
  const positions = groups
    .filter(group => group.team === team)
    .flatMap(group => group.positions)
    .filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))

  if (!positions.length) return

  const sum = positions.reduce(({ x, y }, point) => ({ x: x + point.x, y: y + point.y }), { x: 0, y: 0 })
  return { x: sum.x / positions.length, y: sum.y / positions.length }
}

function firstTeamSide(arena: Arena, groups: Arena['spawn']): ArenaTeamSide | undefined {
  const first = teamCenter(groups, 1)
  const second = teamCenter(groups, 2)
  if (!first || !second) return

  const a = relativeMapPosition(first, arena)
  const b = relativeMapPosition(second, arena)
  const deltaX = a.x - b.x
  const deltaY = a.y - b.y

  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return
  if (Math.abs(deltaY) >= MINIMUM_VERTICAL_SEPARATION) return deltaY < 0 ? 'top' : 'bottom'
  if (Math.abs(deltaX) >= MINIMUM_HORIZONTAL_SEPARATION) return deltaX < 0 ? 'left' : 'right'
}

async function loadArenas() {
  const response = await query<ArenasLatest>(`
    select region, tag, gameplay, season, winnerIfExtermination, winnerIfTimeout, minimap,
          "bbox.bottomLeft", "bbox.upperRight", "base.team", "base.positions", "spawn.team",
          "spawn.positions", control, "poi.position", "poi.type"
    from ArenasLatest
    where region in ('RU', 'EU');
  `, { cache: LONG_CACHE, proxyCache: true })

  return response.data.map((arena) => ({
    region: arena.region,
    game: regionToGame(arena.region),
    tag: arena.tag,
    gameplay: arena.gameplay,
    season: arena.season,
    winnerIfExtermination: arena.winnerIfExtermination,
    winnerIfTimeout: arena.winnerIfTimeout,
    minimap: arena.minimap,
    bbox: {
      bottomLeft: { x: arena['bbox.bottomLeft'][0], y: arena['bbox.bottomLeft'][1] },
      upperRight: { x: arena['bbox.upperRight'][0], y: arena['bbox.upperRight'][1] },
    },
    bases: arena['base.team'].map((team, i) => ({
      team,
      positions: arena['base.positions'][i].map(pos => ({ x: pos[0], y: pos[1] })),
    })),
    spawn: arena['spawn.team'].map((team, i) => ({
      team,
      positions: arena['spawn.positions'][i].map(pos => ({ x: pos[0], y: pos[1] })),
    })),
    poi: arena['poi.position'].map((pos, i) => ({ position: { x: pos[0], y: pos[1] }, type: arena['poi.type'][i] })),
    control: arena.control.map(pos => ({ x: pos[0], y: pos[1] })),
  }))
}
