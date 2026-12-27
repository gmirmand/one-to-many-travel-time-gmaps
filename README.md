# loin.

Temps de trajet depuis une adresse vers les lieux où l'on va souvent, à pied, à vélo, en transports et en voiture. Pratique pour juger un appartement avant de le visiter.

En ligne : **https://loin.getget.space** (anciennement traveltime.getget.space, qui redirige ici et emporte les adresses enregistrées).

L'ancienne version (Vue 2023 + Tailwind) est gardée sur la branche `ancienne-version`.

## Fonctionnement

- Vue 3 + Vite + TypeScript, sans serveur : tout se passe dans le navigateur.
- Google Maps JavaScript API : saisie d'adresse (Places Autocomplete) et temps de trajet (Distance Matrix), une requête par mode pour tous les lieux d'un coup.
- Le départ, les lieux, les départs récents et les trajets déjà calculés (30 jours) sont gardés dans le navigateur (`localStorage`, clé `loin`).
- Chaque temps ouvre l'itinéraire correspondant dans Google Maps.
- `#import=<base64url>` (JSON `{ from, to }`) ajoute des adresses : c'est ce qu'envoie la page de redirection de traveltime.
- La lampe à lave est celle de getget.space (`https://getget.space/lampe.js`) ; elle chauffe pendant les calculs.

## Clé Google Maps

À mettre dans `.env.local` (jamais dans le dépôt) :

```
VITE_GOOGLE_API_KEY=...
```

La clé est limitée par adresse (référent HTTP) dans la console Google Cloud : `loin.getget.space` doit y figurer. En local, ajouter `http://localhost:5173/*` le temps du développement.

## Commandes

```sh
npm install
npm run dev      # développement
npm run deploy   # build + Cloudflare Pages (projet getget-loin, domaine loin.getget.space)
```
