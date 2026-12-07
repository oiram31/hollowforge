// Grimoire : 4 branches × 16 nœuds. Chaque nœud : [nom, mod, valeur, zone requise, clé?]
// Le coût en Savoir monte avec la position dans la branche ; les nœuds clés coûtent aussi de l'Essence.
const BRANCHES = {
  traps: ['Pièges', [
    ['Pointes affûtées', 'trap_spikes', 0.15, 1], ['Mécanismes huilés', 'trapCdDown', 0.05, 1], ['Lames lestées', 'trap_pendulum', 0.15, 1], ['Fosses profondes', 'trap_pit', 0.2, 1],
    ['Huile de naphte', 'trap_flame', 0.2, 2], ['Engrenages runiques', 'trapDmg', 0.08, 2], ['Miasmes concentrés', 'trap_gas', 0.2, 2], ['Gel éternel', 'trap_frost', 0.25, 2],
    ['Recharge démoniaque', 'activeCdDown', 0.5, 3, 'Les pièges actifs se rechargent 2 fois plus vite'], ['Carreaux barbelés', 'trap_arrow', 0.2, 3], ['Pièges dissimulés', 'trapHidden', 0.15, 3], ['Brume tenace', 'trap_mirrorfog', 0.2, 4],
    ['Fournaise', 'trap_magma', 0.2, 5], ['Œil insatiable', 'trap_abyss', 0.25, 5], ['Maître des pièges', 'trapDmg', 0.15, 5], ['Piège parfait', 'trapCdDown', 0.15, 6, 'Tous les pièges −15 % de recharge'],
  ]],
  hordes: ['Hordes', [
    ['Os renforcés', 'monsterHp', 0.08, 1], ['Griffes aiguisées', 'monsterDmg', 0.08, 1], ['Laisse longue', 'leash', 1, 1], ['Crypte agrandie', 'cryptSize', 1, 1],
    ['Nuée', 'lairExtra', 1, 2, '+1 monstre par repaire'], ['Champions robustes', 'championHp', 0.1, 2], ['Crypte agrandie II', 'cryptSize', 2, 2], ['Champions féroces', 'championDmg', 0.1, 2],
    ['Chair maudite', 'monsterHp', 0.12, 3], ['Crocs venimeux', 'monsterDmg', 0.12, 3], ['Crypte agrandie III', 'cryptSize', 2, 3], ['Résurrection rapide', 'resurrectDown', 0.3, 4],
    ['Légion', 'monsterHp', 0.15, 4], ['Crypte agrandie IV', 'cryptSize', 2, 5], ['Généraux morts', 'championDmg', 0.2, 5], ['Armée éternelle', 'cryptSize', 2, 6, 'Crypte : jusqu\'à 12 champions'],
  ]],
  domination: ['Domination', [
    ['Volonté de fer', 'gaugeDrainDown', 0.1, 1], ['Malveillance', 'maliceGain', 0.15, 1], ['Emprise accrue', 'empriseBonus', 4, 1], ['Éclair affûté', 'spellDmg', 0.25, 1],
    ['Transfert rapide', 'swapDown', 0.3, 2], ['Emprise accrue II', 'empriseBonus', 4, 2], ['Mur d\'os durable', 'wallDur', 4, 2], ['Horde nombreuse', 'hordeExtra', 1, 2],
    ['Possession vorace', 'noDrainWhileStriking', 1, 3, 'La jauge ne se vide pas tant que tu frappes'], ['Emprise accrue III', 'empriseBonus', 5, 3], ['Économie de sorts', 'spellCostDown', 0.2, 3], ['Corps d\'élite', 'possessedDmg', 0.3, 4],
    ['Emprise accrue IV', 'empriseBonus', 6, 4], ['Cœur blindé', 'heartBonus', 1.5, 5], ['Emprise accrue V', 'empriseBonus', 6, 5], ['Seigneur absolu', 'gaugeDrainDown', 0.25, 6, 'Jauge −25 % de consommation'],
  ]],
  forge: ['Forge', [
    ['Récupération soigneuse', 'shardBonus', 0.2, 1], ['Œil du prospecteur', 'magicFind', 0.1, 1], ['Distillerie', 'essenceBonus', 1, 1], ['Coffres agrandis', 'invSize', 10, 1],
    ['Enchantement économe', 'enchantDown', 0.2, 2], ['Pillage', 'goldFind', 0.1, 2], ['Ossuaire profond', 'boneFind', 0.15, 2], ['Coffres agrandis II', 'invSize', 10, 2],
    ['Transmutation', 'magicFind', 0.15, 3, 'Le butin est plus souvent rare'], ['Architecture', 'roomYield', 0.15, 3], ['Coffres agrandis III', 'invSize', 15, 3], ['Distillerie II', 'essenceBonus', 1, 4],
    ['Savoir interdit', 'researchBonus', 0.2, 4], ['Butin royal', 'magicFind', 0.2, 5], ['Coffres agrandis IV', 'invSize', 15, 5], ['Forge des dieux', 'enchantDown', 0.3, 6, 'Enchanter coûte 30 % de moins'],
  ]],
};

export const RESEARCH = Object.entries(BRANCHES).flatMap(([branch, [bname, nodes]]) => nodes.map(([name, mod, v, zone, key], k) => ({
  id: `${branch}_${k}`, branch, branchName: bname, name, mod, v, zone, key: key || null, row: k,
  cost: Math.round(6 * 1.28 ** k), essence: key ? 10 * (k + 1) : 0,
  requires: k > 0 ? `${branch}_${k - 1}` : null,
})));
