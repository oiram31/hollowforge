// place: 'floor' (sur le sol) ou 'wall' (roche voisine d'un couloir, tir latéral)
// unlock = zone dont le boss débloque le piège (0 = début ; 1 = dès la zone 1, débloqué au raid 3)
export const TRAPS = [
  { id: 'spikes', name: 'Pieux', letter: '▲', place: 'floor', dmg: 18, cd: 1.2, radius: 0.5, emprise: 2, cost: 40, unlock: 0, desc: 'Dégâts quand on marche dessus.' },
  { id: 'pendulum', name: 'Lame pendulaire', letter: '⟋', place: 'floor', dmg: 26, cd: 1.5, radius: 1.2, emprise: 3, cost: 70, unlock: 0, pulse: true, desc: 'Dégâts en ligne toutes les 1,5 s.' },
  { id: 'pit', name: 'Fosse', letter: '◯', place: 'floor', dmg: 20, cd: 4, radius: 0.5, emprise: 3, cost: 80, unlock: 1, status: 'root', dur: 2, desc: 'Immobilise 2 s.' },
  { id: 'flame', name: 'Gueule de feu', letter: '♨', place: 'wall', dmg: 12, cd: 2.5, radius: 2, emprise: 3, cost: 90, unlock: 1, element: 'fire', status: 'burn', dur: 3, desc: 'Cône de feu latéral, brûlure.' },
  { id: 'gas', name: 'Bouche à miasmes', letter: '☁', place: 'floor', dmg: 6, cd: 6, radius: 1.5, emprise: 3, cost: 110, unlock: 2, element: 'poison', status: 'poison', dur: 4, cloud: 4, desc: 'Nuage de poison 4 s.' },
  { id: 'frost', name: 'Rune de gel', letter: '❄', place: 'floor', dmg: 4, cd: 0.5, radius: 1.2, emprise: 2, cost: 100, unlock: 2, element: 'cold', status: 'slow', dur: 1, desc: 'Ralentit de 50 %.' },
  { id: 'crusher', name: 'Écraseur', letter: '■', place: 'floor', dmg: 120, cd: 6, radius: 1.2, emprise: 4, cost: 150, unlock: 2, active: true, status: 'stun', dur: 1, desc: 'Piège actif : toucher pour l\'abattre.' },
  { id: 'arrow', name: 'Meurtrière', letter: '➶', place: 'wall', dmg: 22, cd: 1.6, radius: 3.5, emprise: 3, cost: 160, unlock: 3, desc: 'Tir à distance latéral.' },
  { id: 'soulbind', name: 'Totem lieur', letter: '♆', place: 'wall', dmg: 0, cd: 1, radius: 2.5, emprise: 4, cost: 200, unlock: 3, soulbind: 0.5, desc: 'Les héros tués autour comptent comme achevés à 50 %.' },
  { id: 'mirrorfog', name: 'Brume illusoire', letter: '≈', place: 'floor', dmg: 0, cd: 7, radius: 1.2, emprise: 3, cost: 220, unlock: 4, status: 'confuse', dur: 3, desc: 'Les héros tournent en rond 3 s.' },
  { id: 'magma', name: 'Faille de magma', letter: '♒', place: 'floor', dmg: 14, cd: 0.5, radius: 0.6, emprise: 3, cost: 260, unlock: 5, element: 'fire', status: 'burn', dur: 2, desc: 'Sol brûlant permanent.' },
  { id: 'abyss', name: 'Œil de l\'abîme', letter: '◉', place: 'wall', dmg: 200, cd: 8, radius: 6, emprise: 5, cost: 320, unlock: 5, active: true, element: 'shadow', beam: true, desc: 'Piège actif : rayon qui traverse le couloir.' },
];
