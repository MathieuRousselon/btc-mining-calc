# Hashuneo · Guide de monétisation

## État par défaut

La branche `monetisation` n’active ni annonce, ni collecte statistique, ni lien rémunéré. Les liens **Source** renvoient toujours aux références de prix, indépendamment des offres. Le calcul et le classement ne lisent pas le registre marchand. La branche de test garde le noindex et les pools fermées.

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

## 2. Mesure d’audience facultative

Le plan [Umami Cloud Hobby](https://umami.is/pricing) est gratuit dans la limite annoncée de 100 000 événements par mois lors de la préparation. Vérifiez le quota en vigueur avant activation. Il n’y a pas d’inscription automatique.

- Si vous choisissez ce prestataire, créez la propriété pour le site voulu et copiez uniquement son identifiant de site UUID dans `NEXT_PUBLIC_UMAMI_WEBSITE_ID`. Le tableau de bord reste privé sauf partage volontaire.
- Le visiteur peut accepter ou retirer son accord en pied de page. Sans accord, avec le stockage bloqué, Do Not Track ou Global Privacy Control, aucune mesure n’est envoyée. L’accord est conservé localement 180 jours maximum. Retirer l’accord arrête les futurs envois. Il ne supprime pas rétroactivement les événements déjà reçus.
- L’[API Umami](https://docs.umami.is/docs/api/sending-stats) reçoit les mesures directement du navigateur. Les événements ne passent pas par une fonction Netlify. Les ressources et les visites du site restent comptabilisées par Netlify.
- Les chemins sont limités à une liste connue, les fiches pays regroupées sous `/pays`. Le code exclut paramètres, fragments, lien marchand, texte libre, budget et adresse de portefeuille. Le prestataire reçoit les données techniques nécessaires à la connexion, dont l’IP et le navigateur. Contrôlez ses conditions de traitement, la rétention, les transferts et les mentions de confidentialité avant activation.

| Indicateur | Déclenchement |
|---|---|
| Pages vues et visites | Navigation après accord, sessions calculées par Umami |
| `machine_consultee` | Au moins la moitié d’une carte visible pendant une seconde, au plus une fois par modèle et montage du catalogue |
| `simulation` | Modification des commandes du simulateur principal suivie d’un résultat valide stabilisé pendant 900 ms. Les rafraîchissements réseau seuls ne comptent pas |
| `clic_affilie` | Clic sur une offre rémunérée, avec les identifiants internes du modèle et du marchand |

Les chiffres représentent les visiteurs consentants. Une carte visible indique une exposition, un clic ne prouve aucune vente. Seul le relevé du marchand confirme une commission.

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
