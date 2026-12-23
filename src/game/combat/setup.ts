import { BIOMES, biomeOfLevel } from '../../data/biomes';
import type { EnemyDef } from '../../data/biomes';
import { CHAMPIONS } from '../../data/champions';
import { BALANCE } from '../../data/balance';
import { TROOP_IDS, TROOPS } from '../../data/troops';
import { synergies } from '../synergy';
import { championStats, deployedTroops, researchMult } from '../team';
import type { GameState, Squad } from '../types';
import type { Battle, Unit } from './engine';

const base = {
  gauge: 0, shield: 0, stun: 0, slow: 0, taunt: 0, atkBuff: 0, defBuff: 0, dot: 0, dotTime: 0,
  troopCount: 0, unitHp: 0, lunge: 0, flash: 0, rare: false, splash: false,
};

function enemy(def: EnemyDef, level: number, row: number, lane: number, id: string, boss = false): Unit {
  const b = BIOMES[biomeOfLevel(level)];
  const n = level - b.first;
  // Les boss gardent leurs statistiques de référence.
  const hm = boss ? 1 : b.hpScale * (1 + b.hpGrowth * n);
  const am = boss ? 1 : b.atkScale * (1 + b.atkGrowth * n);
  const hp = Math.round(def.hp * hm);
  return {
    ...base, id, side: 1, name: def.name, sprite: def.sprite, row, lane,
    hp, maxHp: hp, atk: def.atk * am, def: def.def, spd: def.spd, ranged: !!def.ranged,
    faction: null, boss: boss ? b.boss.kind : null, champion: null, troop: null, cooldown: 0.8 + lane * 0.15,
  };
}

export const currentSquad = (s: GameState): Squad => ({ team: s.team, troops: deployedTroops(s) });

export function createBattle(s: GameState, level: number, rng: () => number = Math.random, squad: Squad = currentSquad(s)): Battle {
  const biome = BIOMES[biomeOfLevel(level)];
  // Une troupe ne part jamais en plus grand nombre que la réserve.
  const troops = Object.fromEntries(TROOP_IDS.map((id) => [id, Math.min(squad.troops[id], s.troops[id])])) as Squad['troops'];
  const syn = synergies(squad.team, troops);
  const bonus = (f: string) => 1 + (syn.find((x) => x.faction === f)?.bonus ?? 0);
  const units: Unit[] = [];

  squad.team.forEach((p, i) => {
    const d = CHAMPIONS[p.id], st = championStats(s, p.id), m = bonus(d.faction);
    const hp = Math.round(st.hp * m);
    units.push({
      ...base, id: p.id, side: 0, name: d.name, sprite: p.id, row: p.row, lane: p.lane,
      hp, maxHp: hp, atk: st.atk * m, def: st.def, spd: st.spd, ranged: d.ranged,
      faction: d.faction, boss: null, champion: p.id, troop: null, cooldown: 0.5 + i * 0.12,
    });
  });

  for (const id of TROOP_IDS) {
    const n = troops[id];
    if (n <= 0) continue;
    const t = TROOPS[id], m = bonus(t.faction ?? '');
    const unitHp = t.hp * m * researchMult(s, 'blindage');
    units.push({
      ...base, id, side: 0, name: t.name, sprite: id, row: t.row, lane: 3,
      hp: unitHp * n, maxHp: unitHp * n, atk: t.atk * m * researchMult(s, 'degats'), def: t.def, splash: t.splash, spd: t.spd, ranged: t.ranged,
      faction: t.faction, boss: null, champion: null, troop: id, troopCount: n, unitHp, cooldown: 0.7,
    });
  }

  if (level === biome.last) {
    units.push(enemy(biome.boss, level, 1, 1, 'boss', true));
    units.push(enemy(biome.front, level, 0, 0, 'f0'), enemy(biome.front, level, 0, 2, 'f2'));
  } else {
    const fronts = level - biome.first >= 3 ? 3 : 2;
    [1, 0, 2].slice(0, fronts).forEach((lane) => units.push(enemy(biome.front, level, 0, lane, `f${lane}`)));
    const backs = level - biome.first >= 5 ? 2 : 1;
    [0, 2].slice(0, backs).forEach((lane) => units.push(enemy(biome.back, level, 2, lane, `b${lane}`)));
  }

  // Ennemi rare (Radar-Trombone) : plus costaud, lâche Chitine et équipement.
  if (level !== biome.last && s.buildings.radar > 0 && rng() < Math.min(BALANCE.rareMax, BALANCE.rarePerRadar * s.buildings.radar)) {
    const foe = units.find((u) => u.side === 1)!;
    foe.rare = true;
    foe.name = `${foe.name} rare`;
    foe.hp = foe.maxHp = foe.maxHp * 2;
    foe.atk *= 1.2;
  }

  return { units, time: 0, result: null, level, biome: biome.id };
}
