// Malédictions du Siège éternel : appliquées au monde du raid (w.curses) ou à la préparation.
export const CURSES = [
  { id: 'regen', name: 'Les héros régénèrent', effect: { heroRegen: 0.02 } },
  { id: 'doubleEmprise', name: 'Tes pièges coûtent double Emprise', effect: { doubleEmprise: true } },
  { id: 'shortPossess', name: 'Possession limitée à 30 s', effect: { shortPossess: true } },
  { id: 'tough', name: 'Héros +30 % PV', effect: { heroHp: 1.3 } },
  { id: 'fierce', name: 'Héros +25 % dégâts', effect: { heroDmg: 1.25 } },
  { id: 'trapsWeak', name: 'Pièges −30 % de dégâts', effect: { trapsWeak: true } },
  { id: 'swarm', name: 'Un groupe de héros en plus', effect: { extraGroup: true } },
  { id: 'nomalice', name: 'Malveillance réduite de moitié', effect: { lowMalice: true } },
  { id: 'fastheroes', name: 'Héros plus rapides', effect: { heroSpeed: 1.25 } },
  { id: 'fragileheart', name: 'Le Cœur cède en 2 s', effect: { fragileHeart: true } },
];
