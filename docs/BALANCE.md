# Rapport d'équilibrage (généré par `node tools/sim.js`)

20 parties par profil · raid = 5.5 min · calcul en 11 s

## Critères

- ❌ campagne bot moyen 14.5 h (45-55)
- ❌ bot rapide 12.0 h (< 35)
- ❌ zone 1 : 3.0 h (4-5)
- ❌ zone 2 : 2.9 h (7-9)
- ❌ zone 3 : 2.0 h (7-9)
- ❌ zone 4 : 2.2 h (7-9)
- ❌ zone 5 : 1.6 h (7-9)
- ❌ zone 6 : 2.8 h (9-11)
- ❌ raids libres d'affilée : 12 (max 4)
- ❌ déblocage le plus espacé : 275 min (max 45)
- ❌ après-jeu : 8.2 h pour le palier 60 (min 50)

## Durée de campagne (heures)

| Profil | moyenne | min | max |
|---|---|---|---|
| moyen | 14.5 | 11.3 | 22.0 |
| rapide | 12.0 | 8.9 | 15.1 |
| lent | 17.5 | 13.8 | 22.3 |

## Durée par zone (bot moyen, heures)

| Zone | moyenne | min | max | cible |
|---|---|---|---|---|
| 1. La Crypte oubliée | 3.0 | 2.1 | 4.2 | 4-5 |
| 2. Les Mines englouties | 2.9 | 1.5 | 5.0 | 7-9 |
| 3. La Forêt pétrifiée | 2.0 | 1.4 | 4.6 | 7-9 |
| 4. La Citadelle de givre | 2.2 | 1.3 | 4.1 | 7-9 |
| 5. L'Abîme de braise | 1.6 | 1.1 | 2.8 | 7-9 |
| 6. Le Cœur du Monde | 2.8 | 1.6 | 6.0 | 9-11 |

## Rythme

- Raids libres d'affilée (max, bot moyen) : 12
- Plus long écart entre deux déblocages : 275 min
- Taux de défaite global : 24 %
- Raids libres d'affilée par zone : 12 / 12 / 12 / 12 / 12 / 12
- Raids par partie (bot moyen) : 158

## Puissance du joueur / héros par zone (ln(D/H), moyenne)

- Zone 1 : 0.5
- Zone 2 : 0.5
- Zone 3 : 0.7
- Zone 4 : 0.6
- Zone 5 : 1.0
- Zone 6 : 0.6

## Stocks de ressources (bot moyen, partie 1, à la fin de chaque zone)

| Zone | or | débris | essence | éclats | savoir |
|---|---|---|---|---|---|
| 1 | 214 | 79 | 24 | 205 | 30 |
| 2 | 347 | 198 | 253 | 502 | 28 |
| 3 | 1321 | 644 | 347 | 885 | 22 |
| 4 | 3242 | 821 | 531 | 881 | 25 |
| 5 | 15767 | 3700 | 775 | 1257 | 33 |
| 6 | 172718 | 29998 | 1065 | 2546 | 21 |

## Après-jeu (Siège éternel)

- Heures pour atteindre le palier 60 : 8.2 (min 6.0, max 12.4)
- Palier atteint : 60
- Plus long blocage sur un palier : 1.0 h

## Calibrage du modèle abstrait

- 20 vrais raids (moteur de combat réel, bot de possession moyen)
- Victoire prédite par le modèle : 75 % · observée : 75 % · écart : 0 points
