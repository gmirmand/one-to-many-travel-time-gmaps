# loin.

Comparer des temps de trajet depuis une adresse. Vue 3, Vite, TypeScript, sans serveur. Détails dans le `README.md`.

## Dans ce dépôt
- `npm run build` vérifie les types ; `npm run deploy` publie sur Pages (`getget-loin`).
- La clé Google Maps est dans `.env.local`, jamais dans le dépôt. Limiter le nombre de requêtes : elles sont facturées.
- Les adresses restent dans le navigateur (`localStorage`, clé `loin`). Garder les anciens liens `#import=` lisibles.

## Règles communes à getget.space

Ces règles valent pour tous les sites de getget.space. La version de référence est le `CLAUDE.md` du dépôt gmirmand/getget.space.

- Une nouvelle règle commune, ou un changement, passe d'abord par la conversation « Normes » du projet Claude, qui la reporte partout.
- « Less is more » : la solution la plus simple d'abord. Pas de système, de service ni de réglage en plus sans besoin réel.

### Produit
- Nom : 4 lettres au plus devant `.getget.space`, affiché avec un point (« prio. »). Les archives gardent le leur.
- Description : une seule phrase, un verbe et ce que fait l'outil, identique dans le hub, l'aperçu de lien et le manifeste.
- Textes : concis, terre à terre, tutoiement, neutres en genre. Pas de phrase d'explication, de pied de page ni d'info-bulle au survol.
- Icône accompagnée d'un mot court. État de chargement partout où l'on attend. Animations douces. Avec `prefers-reduced-motion`, la cire ralentit sans se figer, et les gestes brusques disparaissent.
- Lampe à lave : toujours https://getget.space/lampe.js, jamais recopiée. Polices Funnel hébergées par nous.
- Couleurs d'une lampe : elles évoquent ce à quoi sert le site. Pour un nouveau site, regarder celles que donne son nom
  et en choisir d'autres si elles ne collent pas. Les lampes existantes ne changent pas.
- Icônes : épinglée, le mot joue avec la cire ; dans l'onglet, la cire seule. Couleurs de la lampe du site, formes
  irrégulières, grain, ni trait blanc ni pictogramme. Toutes produites par `commun/icones.py` (dépôt getget.space).
- Manifeste : `name` et `short_name` « nom. », `lang` fr, couleurs `#0d0c11`, icônes 192, 512 et maskable-512.
- Haut de page : `:root{--heure:calc(1.25 * env(safe-area-inset-top, 0px))}`, et `var(--heure)` à la place de la zone seule
  dans les marges du haut et les éléments collés en haut. iOS floute sous l'heure quand le site est épinglé.
- En-tête de page : `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">` et
  `<meta name="chrome" content="nointentdetection">`. Sinon Chrome sur iPhone transforme des textes en liens et les
  efface dans un SVG. Sur un site existant : à ajouter avec la prochaine modification.
- Pas de compte sans besoin. S'il en faut un : Discord, avec `/auth/discord` et `/auth/deconnexion`.
  Tout nouveau site passe par la connexion commune du hub (Worker `connexion`, getget.space/auth/discord), seule à
  parler à Discord et à garder le secret. Le site garde ses comptes, sa session et ses droits.
  Modèle : `miam/connexion.js` (dépôt getget.space).
- Notifications : chaque site envoie les siennes, sans système commun, et jamais par message Discord.
  Exception : les demandes d'accès (id.) et d'envoi (send., drop.) arrivent à Getget par getget.space.

### Code
- Commentaire en tête de fichier : le rôle et la raison des choix.
- Noms en français, sans accent (tables, colonnes, fonctions, fichiers). Lignes de 120 caractères au plus, une instruction par ligne.
- Erreur d'API : `{ "erreur": "message court en français" }`, avec le bon code HTTP. Réponses d'API en `no-store`.
- Contrôler le format et la taille de chaque entrée, limiter par IP, recalculer côté serveur tout résultat envoyé.
- D1 : `schema.sql` commenté et rejouable. Dates en INTEGER (millisecondes), nommées `cree_le`, `maj_le`, `expire_le`.
- Session : cookie `__Host-`, HttpOnly, Secure, SameSite=Lax ; la base n'en garde que l'empreinte SHA-256.
- En-têtes de page : `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (`no-referrer` si l'adresse contient un secret), `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `Permissions-Policy` fermée, CSP limitée au site, à https://getget.space et aux services réellement utilisés.
- Site public : la CSP laisse passer la mesure d'audience de Cloudflare (`script-src https://static.cloudflareinsights.com`, `connect-src https://cloudflareinsights.com`). Exceptions : les sites privés et prio., qui promet de ne rien mesurer.
- `localStorage` : clé au nom du site, ou « nom-chose ».
- `npm test` pour tout Worker qui garde des données.
- Le code plus ancien ne suit pas encore tout. Appliquer ces règles à ce qu'on écrit ; ne pas renommer une colonne, une clé ou une adresse existante sans migration.

### Dépôt et mise en ligne
- Le dépôt ne contient que ce qui tourne : ni maquette, ni brouillon, ni secret. Un secret est cité par son nom seulement.
- Commits en français, « nom. : ce qui change ». `git fetch` et rebase avant de pousser.
- Pousser ne met pas le site en ligne : la publication est une étape à part, après l'accord de Getget pour un changement visible.
