// Tous les chiffres d'équilibrage. La simulation (tools/sim.js) règle ces valeurs.
export const BALANCE = {
  heroGrowth: 1.11,
  heroCountGrowth: 1.075, heroCountBase: 3,     // nombre de héros × par raid d'histoire          // PV et dégâts × par niveau
  monsterRankGrowth: 1.13,   // par rang de monstre
  trapLevelGrowth: 1.35,     // dégâts par niveau de piège
  championLevelGrowth: 1.09,
  upgradeCostGrowth: 1.6,
  digBase: 10, digGrowth: 1.04,
  armorK: 100, resCap: 0.75,
  critChance: 0.08, critMult: 1.75,
  // possession
  gaugeMax: 100, gaugeDrain: 4, gaugeRegen: 6, gaugeOnKill: 10, swapCooldown: 3,
  possessedBonus: 1.6, possessedDefense: 0.45, possessedFocusMax: 2,       // le corps possédé frappe plus fort (le joueur)
  dodgeCooldown: 1.2, dodgeDist: 2.2,
  // raid
  heartSeconds: 3, groupDelay: 22, raidMaxSeconds: 300,
  maliceMax: 100, malicePerDamage: 0.06,
  spells: { shadowbolt: { cost: 25, dmg: 60 }, bonewall: { cost: 30, dur: 8 }, horde: { cost: 50, count: 3 } },
  // emprise
  empriseBase: 24, empirePerHeartLevel: 3,
  // économie de raid
  goldPerHero: 25, bonesPerTrapKill: 3, goldStoryBonus: 1.5,
  freeRaidDecay: 0.1, freeRaidMin: 0.6,
  defeatGoldLoss: 0.15, defeatLootKeep: 0.5,
  essencePerSoul: 3,
  // adaptation & renommée
  adaptPerDamage: 0.00004, adaptMax: 0.4, adaptDecay: 0.85,
  renownPerWin: 6, renownLevelBonus: 0.05, renownCountBonus: 0.012,
  // loot
  dropChance: 0.35, dropChanceFinished: 0.7,
  rarityWeights: { common: 60, magic: 28, rare: 10, legendary: 1.2, set: 0.8, cursed: 1 },
  salvageShards: { common: 1, magic: 3, rare: 8, legendary: 25, set: 20, cursed: 12 },
  inventorySize: 60,
  // champions
  champsBase: 1, champsPerCrypt: 2, resurrectEssence: 10, cryptBase: 3, cryptMax: 12, championXpPerKill: 12, championXpNeed: 80,
  // seigneur
  lordXpPerRaid: 40, lordXpPerKill: 4, lordXpGrowth: 1.075, lordMaxLevel: 60,
  // guildes
  grudgePerResurrect: 18, grudgeDecayPerRaid: 2, avengerThresholds: [40, 70, 95],
  // après-jeu
  endlessGrowth: 1.125, endlessIncome: 0.375, abyssPerTier: 1,
};
