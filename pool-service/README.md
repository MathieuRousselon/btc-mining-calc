# Service de découverte et de démarrage

Sur un serveur dédié Linux avec Node 24, depuis le dépôt, exécuter `node pool-service/service.mjs --once` pour initialiser le catalogue, puis `node pool-service/service.mjs` sous un gestionnaire de services, en une seule instance. La commande --once peut aussi démarrer les profils approuvés. Le premier passage mémorise les identifiants CoinPaprika existants. Les ajouts suivants, les entrées is_new et les profils explicites sont examinés, 12 fiches par passage, avec reprise en cas de panne. Intervalle de cinq minutes après chaque cycle. Prévoir le quota API. Une inscription peut être tardive ou absente.

## Raccordement d'un réseau

Le programme pilote Docker Compose. Il ne contient pas les démons de chaque blockchain ni de portefeuille et ne télécharge aucun logiciel signalé par le catalogue. Copier profiles.example.json vers profiles.json. Chaque paire réseau/mode nécessite son propre fichier profiles/ID/MODE/compose.yaml et des images locales vérifiées, de préférence sous Docker sans privilèges. Le nom de projet est mc-ID-MODE.

- node doit vérifier le réseau, le bloc de genèse, la synchronisation et la disponibilité de nouveaux travaux.
- stratum doit vérifier un travail valide et une connexion mineur sur le port TCP déclaré. Vérifier la connexion depuis l'extérieur avant publication.
- solo doit verser la récompense au mineur. Pour Bitcoin, voir https://github.com/benjamin-wilson/public-pool
- Le contrôle payout-check doit vérifier sur chaque travail que les sorties de la transaction de création du bloc (coinbase) paient directement les mineurs, sans portefeuille opérateur. Le moteur Stratum doit rejeter tout travail non conforme avant diffusion. Un contrôle Docker ne remplace pas cette vérification dans le moteur.
- En mode partagé, shares doit calculer les droits à partir des parts sans créer de soldes à retirer. Si les limites du réseau empêchent de payer tous les bénéficiaires directement, refuser ce travail. Un moteur PPLNS classique avec paiements ultérieurs ne convient pas.
- Les profils sont désactivés par défaut. Les paramètres noWorkerLogs, noCustody, payoutTested et approved attestent de contrôles humains. Ils ne constituent pas une preuve technique. Vérifier les journaux système, les mandataires réseau et les sauvegardes. N’exposer ni IP ni historique des mineurs. Une adresse publique reste nécessaire et les sorties sont visibles sur la blockchain.
- Tester les deux modes sur réseau de test, y compris les refus de travaux non conformes, avant de renseigner le domaine et les conditions. Aucun moteur de minage, serveur ou profil de production ne figure dans ce dépôt.
- Exposer uniquement GET /registry.json via HTTPS vers 127.0.0.1:9350. Définir POOL_REGISTRY_URL sur le site. Les annonces expirent après 15 minutes. Un retrait de profil retire l'annonce mais ne coupe pas les paiements. Pour arrêter un réseau, clôturer les soldes puis arrêter son projet Compose.
