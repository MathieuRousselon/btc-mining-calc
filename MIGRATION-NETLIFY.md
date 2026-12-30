# Préparation de Hashuneo sur Netlify Free

État du 29 décembre 2026. La branche migration-netlify ne change ni la production Vercel ni le DNS. Aucun compte Netlify, domaine ou serveur à acheter pour les tests locaux.

## Environnements

- Vercel conserve le build npm run build, MiningCalc et https://btc-mining-calc.vercel.app par défaut. Les paramètres publics existants restent prioritaires. Vercel Web Analytics reste réservé à cette variante. Pour Netlify, suivre d'abord la consommation dans Usage & billing. Aucun compteur public ni nouvel outil de suivi.
- Netlify utilise Node 24, le répertoire .next et l'[adaptateur Next.js automatique](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/). Conserver le build de netlify.toml. Le script écarte temporairement src/proxy.ts pendant la compilation dans le checkout isolé et le restaure ensuite. Le regroupement Edge du proxy Node échouait sous Windows. Ne pas lancer deux builds dans le même dossier. Après une interruption forcée, vérifier la présence de src/proxy.ts avant de reprendre.
- Hashuneo est le nom par défaut sur Netlify et Docker. NEXT_PUBLIC_BRAND_NAME permet de le modifier. En prévisualisation Netlify, DEPLOY_PRIME_URL fixe les URL absolues et X-Robots-Tag interdit l'indexation. Ce réglage ne protège pas l'accès. En production Netlify, laisser NEXT_PUBLIC_SITE_URL absent pour utiliser URL du site Netlify. Ne le définir sur https://hashuneo.com qu'après acquisition, validation DNS et HTTPS. Ne pas copier le fichier .env.local de Vercel.
- Renseigner NEXT_PUBLIC_CONTACT_EMAIL, SITE_PUBLISHER et SITE_LEGAL_STATUS au build, puis vérifier les mentions et coordonnées de l'hébergeur avant publication. Garder NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION propre à la propriété concernée. Les champs NEXT_PUBLIC sont publics.
- WAITLIST_WEBHOOK_URL est un secret côté Functions, uniquement dans les contextes de confiance. Jamais dans le dépôt, le navigateur, les builds de contributions externes ou l'image Docker. Le formulaire appelle directement /api/feedback via Next.js et ne nécessite pas Netlify Forms. GET renvoie 503 sans webhook ou 204 si son format est valide. Seul un envoi validé par Discord confirme la livraison. Le quota de 8 messages par minute est local à chaque instance. En cas d'abus, prévoir une limite partagée avant le webhook.
- MAINTENANCE_MODE=true nécessite une nouvelle compilation sur Netlify. La réécriture interne couvre les pages, les API restent ouvertes. MAINTENANCE_MESSAGE est facultatif. POST /api/maintenance retourne 405. Aucune écriture locale persistante ni contournement administrateur sur Netlify. Ne pas transférer ADMIN_SECRET pour ce profil.
- /api/network et /api/v1/rates utilisent le [cache CDN durable](https://docs.netlify.com/build/caching/caching-overview/) pendant 60 secondes. Les réponses rates sont séparées par country. Les erreurs 503 et les taux dégradés ne sont pas mis en cache. Les cours ont aussi leur propre durée de revalidation côté Next. L'onglet masqué ne lance plus de rafraîchissement périodique. Les pages pays utilisent l'ISR. Les requêtes servies en cache comptent toujours dans le trafic.
- Aucun cron à migrer. Les [fonctions planifiées](https://docs.netlify.com/build/functions/scheduled-functions/) s'exécutent en UTC sur les publications uniquement. [Limites](https://docs.netlify.com/build/functions/configuration/) de 30 s par tâche et 60 s par fonction synchrone. Ne pas générer de déploiements pour rafraîchir les cours.

## Séparation des infrastructures

src/config/hosting.ts centralise le plan, sans résolution réseau. hashuneo.com servira l'interface, api.hashuneo.com une API HTTPS indépendante en lecture seule, status.hashuneo.com la supervision externe, pool.hashuneo.com et les hôtes comme btc.pool.hashuneo.com des serveurs distincts. Aucune entrée DNS, connexion Stratum ou activation automatique. Le formulaire reste une simple demande.

Conserver ENABLE_POOLS=false et POOL_REGISTRY_URL absent. Les profils Netlify et Docker bloquent aussi les pools si le drapeau est mal configuré. Le [règlement de Netlify](https://www.netlify.com/legal/acceptable-use-policy/) interdit le minage sur sa plateforme. Ne jamais y exécuter de nœud, worker, calcul de minage ou relais de pool. Avant toute intégration future, vérifier le périmètre autorisé avec chaque hébergeur. Garder les éventuelles clés, les opérations et les paiements hors du site. Une future API publique devrait exposer uniquement des statistiques agrégées validées, avec délai maximal, liste de réseaux autorisés et état indisponible par défaut.

## Budget mensuel

[Tarifs par crédit](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) et [usage commercial](https://www.netlify.com/platform/). Sur Free, les 300 crédits sont partagés par les projets de l'équipe. L’épuisement du quota entraîne une pause jusqu'au prochain cycle sans recharge automatique. Utiliser les prévisualisations, regrouper les versions et contrôler le trafic dès 200 crédits. Le filtre Git ignore les changements limités à la documentation Markdown, aux tests, à GitHub ou au service de pools. Un changement de variable seul peut nécessiter un build manuel sans cache.

Coût estimé = 15 × publications de production + 2 × requêtes / 10 000 + 20 × Go livrés + 10 × Go-heures de fonctions. Une prévisualisation évite les 15 crédits de publication mais son trafic et ses fonctions consomment des crédits. Le script npm run credits suppose deux publications, aucun autre projet et des Go décimaux. Standard représente 40 requêtes, 0,65 Mo et 0,4 Go-seconde par visite. Lourd représente 100 requêtes, 1,5 Mo et 2 Go-secondes. Les robots, onglets ouverts longtemps, appels directs aux API, régénérations et autres activités peuvent augmenter les coûts.

| Visites | Standard | Lourd |
|---:|---:|---:|
| 1 000 | 52,11 | 85,56 |
| 5 000 | 140,56 | 307,78 |
| 10 000 | 251,11 | 585,56 |
| 15 000 | 361,67 | 863,33 |

Mesure indicative avec Chrome local, cache navigateur initialement vide. Accueil puis /outils et /pays/fr, 59 chargements et 340 307 octets cumulés après optimisation contre 93 et 453 674 avant. Ce relevé local ne mesure ni les Go-heures ni la facturation du CDN. Remplacer les hypothèses dans scripts/budget.mjs par les observations réelles du tableau de bord.

## Vérification avant bascule

1. Dans une copie propre sans secrets, lancer npm ci, npm test, npm run lint et npx tsc --noEmit. Utiliser la CLI Netlify avec netlify build --offline --context deploy-preview. Le mode hors ligne de la CLI ne coupe pas les appels Next aux polices et API publiques.
2. Pour tester avec next start via les scripts, définir NEXT_PUBLIC_HOST_PLATFORM=netlify, CONTEXT=deploy-preview et DEPLOY_PRIME_URL sur l'origine de prévisualisation du sitemap généré. Lancer node tests/hosting.browser.mjs puis npm run test:browser avec Chrome installé. Le test HTTP attend un build de test sans webhook. Les formulaires sont simulés.
3. Lors d'un futur essai autorisé sur Netlify, vérifier la version du runtime, le TLS, le noindex, les canoniques et le sitemap. Contrôler plusieurs requêtes GET successives sur /api/network et les taux FR puis DE, y compris les en-têtes Cache-Status et Age. Vérifier les journaux côté fonctions, la consommation et la livraison Discord avec un webhook de test privé. Ne jamais exposer le secret dans les captures.
4. Conserver Vercel jusqu'à validation. Ne changer le domaine canonique, les DNS, Search Console et les redirections qu'après décision explicite de migration.

## VPS Linux

L'image multiétape utilise Node 24, Next standalone et un utilisateur sans privilèges. Le contexte Docker exclut les fichiers privés. Exemple local à adapter avec les véritables informations publiques avant construction.

~~~sh
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://docker-check.invalid --build-arg SITE_HOST_INFO="Test VPS" --build-arg NEXT_PUBLIC_CONTACT_EMAIL="$CONTACT_PUBLIC" -t hashuneo-web .
docker run --rm -p 127.0.0.1:3000:3000 --env-file /etc/hashuneo/web.env -v hashuneo-data:/app/data hashuneo-web
~~~

Conserver le fichier de secrets hors du dépôt avec accès restreint. Injecter uniquement WAITLIST_WEBHOOK_URL, ENABLE_POOLS=false et les réglages de maintenance nécessaires au démarrage. Placer un reverse proxy HTTPS devant le port local. Utiliser une seule instance tant que le cache et le fichier de maintenance sont locaux. Le serveur standalone a été testé directement sous Windows. La construction de l'image Linux et les permissions du volume sont à vérifier sur un hôte Docker.
