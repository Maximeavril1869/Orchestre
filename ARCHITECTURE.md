# Architecture

PWA statique, sans dépendance ni serveur.

| Fichier | Rôle |
|---|---|
| index.html | Écran (onglets Plan, Effectifs avec pupitres dépliables, Réglages), styles |
| app.js | Interface : plan SVG, glisser-déposer, fiche musicien, export/import |
| logic.js | Logique pure : placement, effectifs, géométrie des arcs, validation d'import |
| sw.js | Fonctionnement hors ligne (cache `orchestre-<version>`) |
| tests/test_logic.js | `node tests/test_logic.js` |

## Données
`localStorage['orchestre-v1']` : `{ rows: [chaises par rang], musicians: [{ id, name, instrument, member, row, seat }] }` (`row = null` : sans chaise ; `member` : adhérent, faux par défaut). Même format pour l'export. Aucun envoi réseau.

## Version
`APP_VERSION` (app.js) = `VERSION` (sw.js). Les deux sont à incrémenter à chaque mise à jour.

## Apparence
Palette sombre « bordeaux et laiton ». Haut d'écran copié de Plan du jour.
