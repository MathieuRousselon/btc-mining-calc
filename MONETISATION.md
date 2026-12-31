# Hashuneo · Guide de monétisation

## État par défaut

La mesure nécessite un identifiant Umami et un consentement. Les annonces, les offres et les pools restent désactivées. Les liens **Source** renvoient toujours aux références de prix, indépendamment des offres. Le calcul et le classement ne lisent pas le registre marchand. La branche de test garde le noindex et les pools fermées.

Les trois modules s’activent séparément. N’ajoutez aucun mot de passe, jeton d’administration, secret Discord ou clé API dans une variable `NEXT_PUBLIC_*`, le code du site ou une URL d’affiliation. Tous les identifiants ci-dessous sont publics. Dans Netlify, ouvrez le projet Hashuneo, puis **Project configuration → Environment variables**. Sélectionnez d’abord le contexte de la branche de test. Laissez les paramètres absents en production jusqu’à validation. Les variables publiques nécessitent une nouvelle compilation. Regroupez les changements pour éviter de multiplier les publications.

## 1. Enregistrer une offre après acceptation du marchand

1. Obtenez auprès de [Happy Mining](https://happymining.eu/fr) ou de [Mineshop](https://mineshop.eu/) le lien prévu par votre accord. La présence d’un marchand dans le registre ne confirme aucun partenariat.
2. Ouvrez la page finale et comparez la marque, le nom complet, la version, le refroidissement, la puissance de calcul et son unité, les watts et la quantité livrée. Une variante ou un produit vendu à l’unité ne convient pas à une fiche de rig de six cartes. En cas de doute, n’ajoutez rien.
3. Depuis la racine du dépôt, exécutez `npm run offers:models` pour voir les 20 références du catalogue sans prix. Copiez l’objet complet correspondant à la fiche.
4. Dans [src/config/offers.ts](src/config/offers.ts), ajoutez une entrée dans le tableau `offers`. Le canevas suivant contient des champs à remplacer. La date doit correspondre au jour du contrôle manuel.

~~~ts
{
  merchant: 'happyMining',
  model: {
    id: 'antminer-s21-xp',
    manufacturer: 'Bitmain',
    name: 'Antminer S21 XP (270 TH/s)',
    coin: 'BTC',
    hashrate: 270,
    powerWatts: 3645,
  },
  url: '<lien produit HTTPS exact fourni par le marchand>',
  verifiedOn: '<AAAA-MM-JJ>',
},
~~~

5. Pour ajouter une autre offre du même modèle, recopiez l’entrée avec `merchant: 'mineshop'`, son lien distinct et sa date. Pour un nouveau marchand, ajoutez son nom et ses hôtes HTTPS exacts à `merchants`. Vérifiez la propriété de chaque hôte. Évitez les raccourcisseurs, les redirections ouvertes et les pages génériques. N’ajoutez ni commission ni prix.
6. Lancez `npm test`. La vérification compare les six champs au catalogue, refuse les incohérences, les hôtes non autorisés et les doublons. Elle ne lit pas le contenu du site marchand. Revérifiez les destinations et les variantes régulièrement et retirez les offres obsolètes.

Les offres apparaissent sur la fiche et dans le simulateur, par ordre alphabétique du marchand. Le visiteur voit le caractère rémunéré avant de cliquer. Chaque lien s’ouvre dans un onglet séparé avec `rel="sponsored noopener noreferrer"`. N’utilisez pas les prix relevés du catalogue comme promesse de prix marchand.

## 2. Mesure d’audience Umami

La fonction `measure` appelle directement [l’API Umami Cloud](https://docs.umami.is/docs/api/sending-stats) après accord. Ne pas ajouter le script de suivi en parallèle. Le navigateur communique directement avec Umami, sans fonction Netlify intermédiaire. L’identifiant public `NEXT_PUBLIC_UMAMI_WEBSITE_ID` se configure sur Netlify au build, séparément par contexte. Pour arrêter la mesure, retirer cette variable puis recompiler.

### Lire les statistiques

Ouvrir [Umami Cloud](https://cloud.umami.is/), sélectionner Hashuneo et la période. Pour isoler le trafic de production, filtrer sur l’hôte `hashuneo.netlify.app`. Les mesures de la branche portent le tag `preview`. Le nombre de visiteurs est une estimation des navigateurs consentants. Les visites, pays et types d’appareils sont déterminés par Umami à partir de la requête. Les provenances inconnues ou absentes peuvent apparaître en accès direct.

| Indicateur | Déclenchement |
|---|---|
| Pages vues | Navigation après consentement. Les fiches pays sont regroupées sous `/pays` |
| `machine_consultee` | Moitié de la fiche visible pendant une seconde, une fois par modèle et montage du catalogue |
| `simulation` | Modification des commandes suivie d’un calcul valide stabilisé 900 ms. Regrouper les événements par `crypto` ou `machine` |
| `outil_utilise` | Premier changement d’un champ d’un outil par écran. Regrouper par `outil` |
| `demande_pool` | Confirmation du serveur après une demande réussie, sans son contenu |

Le refus et le retrait sont disponibles en pied de page. Le choix reste local pendant 180 jours maximum. Le blocage du stockage, Do Not Track et Global Privacy Control désactivent la mesure. Aucun envoi rétroactif des interactions passées. Les URL partagées, chaînes de recherche, fragments, textes libres, prix, tarifs électriques et adresses de portefeuille sont exclus du contenu analytique. Seul un domaine de provenance public connu peut être inclus. Le prestataire reçoit les données techniques nécessaires à la connexion, dont l’adresse IP et le navigateur. La suppression d’un consentement arrête les futures mesures.

### Votes

Le vote reste indépendant de la mesure. Oui transmet la réponse au salon Discord privé. Non ouvre un champ facultatif puis le bouton d’envoi. Les chiffres, mentions et liens sont refusés dans ce champ. L’empreinte locale des paramètres évite de voter deux fois dans le même onglet et ne quitte pas le navigateur. Avec le stockage bloqué, seule la mémoire de la page est disponible. La limitation par instance de l’API ne constitue pas un système anti-fraude global.

### Tests

`node tests/audience.browser.mjs` teste une compilation configurée avec un identifiant Umami et intercepte les formulaires et la collecte. Avec `TEST_PREVIEW` défini, il cible l’environnement distant. L’option `TEST_UMAMI=1` est réservée à l’URL de prévisualisation de monetisation et ouvre Chrome avec une fenêtre pour générer de véritables événements analytiques de test. Vérifier la présence des identifiants de session et de visite dans la réponse, car Umami peut ignorer les robots même en renvoyant HTTP 200. Les formulaires restent simulés et les fausses demandes de pool ne sont jamais remontées à Umami.

## 3. AdSense et consentement

Les deux emplacements suivent le contenu de l’accueil et du catalogue. Aucun espace n’est réservé tant qu’ils sont inactifs. Désactivez les annonces automatiques, vignettes et ancres dans AdSense pour conserver uniquement ces emplacements. Ne cliquez jamais sur vos propres annonces.

| Variable | Valeur à fournir |
|---|---|
| `NEXT_PUBLIC_ADSENSE_CLIENT` | Identifiant AdSense public commençant par ca-pub- et suivi de 16 chiffres |
| `PUBLISH_ADS_TXT` | true uniquement après contrôle de la ligne vendeur direct de votre compte |
| `NEXT_PUBLIC_ADSENSE_SIMULATOR` | Identifiant numérique à dix chiffres du bloc d’accueil |
| `NEXT_PUBLIC_ADSENSE_CATALOG` | Identifiant numérique à dix chiffres du bloc matériel |
| `NEXT_PUBLIC_INMOBI_READY` | true après installation et contrôle de la CMP |
| `NEXT_PUBLIC_ADSENSE_APPROVED` | true en dernier, après approbation du compte et du site et validation du consentement |

### Avant de diffuser

1. Vérifiez que Google accepte le domaine choisi et que vous le contrôlez. La compatibilité technique du site sous netlify.app ne garantit pas son acceptation par Google. Conservez le noindex jusqu’au lancement convenu.
2. Pour [ads.txt](https://support.google.com/adsense/answer/12169212), comparez la ligne vendeur direct de votre compte à celle générée par [la route](src/app/ads.txt/route.ts). Si elle correspond, activez seulement le client et `PUBLISH_ADS_TXT` dans les contextes de compilation et des fonctions. Vérifiez ensuite `/ads.txt`. Sans configuration, cette route renvoie 404. La publication du fichier n’active aucune publicité.
3. Vérifiez la [certification Google et le TCF en vigueur](https://support.google.com/adsense/answer/13554116?hl=fr) et les limites de l’[offre InMobi CMP](https://support.inmobi.com/choice/frequently-asked-questions-choice/faqs-choice/). Si la solution est payante, incompatible ou non certifiée pour votre cas, gardez les annonces désactivées.
4. Dans [la configuration InMobi](https://support.inmobi.com/choice/getting-started-cmp/using-portal-no-code/protect-your-properties/protect-a-site), déclarez le domaine, la langue française, le TCF, Google Advertising Products, les finalités et les prestataires réellement utilisés. Configurez un choix préalable avec acceptation, refus aussi simple, personnalisation et retrait permanent. Évitez toute option « consentir ou payer ». Distinguez la mesure facultative Umami, gérée séparément en pied de page. Documentez les durées, partenaires, preuves de consentement et droits.
5. Téléchargez le Universal Tag web de votre propriété. Placez uniquement le JavaScript public du tag, sans balises HTML, dans `public/inmobi-cmp.js` après revue. Le tag doit installer la fonction TCF `__tcfapi` lors de son exécution et permettre [displayConsentUi](https://support.inmobi.com/choice/getting-started-cmp/implementing-cmp-via-code/web-sdk/web-callbacks). Si le fournisseur impose plusieurs balises, une autre intégration ou un ordre différent, faites adapter et tester le chargeur avant activation.
6. Après configuration du site et de la CMP, vérifiez l’acceptation, le refus, la modification et le retrait sur les navigateurs cibles. Le code impose une réponse TCF exploitable et les autorisations Google requises avant de demander une annonce. Aucune annonce de remplacement n’est demandée en cas de refus. Vérifiez les appels réseau et la console Google. Les tests simulés ne constituent pas une certification juridique ni une validation AdSense.
7. Pour suspendre les publicités, repassez `NEXT_PUBLIC_ADSENSE_APPROVED` à false et recompilez. Pour désactiver Umami, retirez son UUID puis recompilez.

## 4. Vérifications et changement de domaine

- `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, puis `npm run test:browser`.
- `npm run test:monetisation` contrôle dans Chrome le profil initial vide sans annonce, sans offre et sans collecte. Pour le profil actif simulé, utilisez uniquement une copie de test isolée avec les services interceptés. N’activez pas de vraies publicités pour exécuter des tests automatisés.
- Sur la preview, vérifiez les deux thèmes, les correspondances à chaque changement de matériel et l’absence de requête optionnelle sans accord. N’envoyez aucun message Discord de test.
- Pour hashuneo.com, mettez à jour l’origine et les propriétés déclarées auprès des partenaires, d’Umami, de Google et de la CMP après acquisition et validation HTTPS. Le consentement local ne passe pas d’un domaine à l’autre. Revérifiez ads.txt et le noindex. Aucun changement de DNS n’est nécessaire pour cette préparation.
