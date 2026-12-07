export const ROOMS = [
  { id: 'heart', name: 'Cœur', w: 2, h: 2, emprise: 0, cost: 0, unlock: 0, desc: 'À défendre. Niveau 1 à 10.' },
  { id: 'ossuary', name: 'Ossuaire', w: 2, h: 2, emprise: 3, cost: 120, unlock: 1, pillable: true, desc: '+débris en fin de raid ; +25 % par Ossuaire voisin (max 2).' },
  { id: 'crypt', name: 'Crypte', w: 2, h: 2, emprise: 3, cost: 150, unlock: 0, desc: 'Loge les champions ; soigne les champions possédés à proximité.' },
  { id: 'altar', name: 'Autel des âmes', w: 1, h: 2, emprise: 3, cost: 160, unlock: 1, desc: '+chance d\'âme pure ; +10 % à côté d\'un Totem lieur.' },
  { id: 'treasury', name: 'Trésor', w: 2, h: 2, emprise: 3, cost: 180, unlock: 2, pillable: true, desc: '+or, cible des voleurs ; +50 % si non pillé.' },
  { id: 'lair_pit', name: 'Fosse à monstres', w: 2, h: 2, emprise: 4, cost: 220, unlock: 2, desc: '+1 monstre aux repaires voisins.' },
  { id: 'library', name: 'Bibliothèque interdite', w: 2, h: 2, emprise: 3, cost: 250, unlock: 3, desc: '+Savoir ; +20 % si loin de l\'Entrée (> 12 cases).' },
  { id: 'shrine', name: 'Sanctuaire d\'Emprise', w: 1, h: 2, emprise: 0, cost: 200, unlock: 4, desc: '+Emprise max ; −10 % à côté d\'un autre Sanctuaire.' },
];
