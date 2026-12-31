import {adsReady} from '@/config/ads';
import {analyticsReady} from '@/lib/measure';
import { Metadata } from 'next';
import { platform, SITE_CONFIG } from '@/config/brand';
import {
  ENERGY_SOURCE_REFERENCES,
  FINANCIAL_DISCLAIMER,
} from '@/config/energySources';

export const metadata: Metadata = {
  alternates: { canonical: '/mentions-legales' },
  title: 'Mentions légales, Sources & Avertissement financier',
  description:
    'Mentions légales françaises, avertissement financier, confidentialité et sources des tarifs électriques utilisés.',
};

export default function MentionsLegalesPage() {
  return (
    <main className="py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8 bg-white rounded-3xl border border-slate-200 p-8 sm:p-10">
        <header className="space-y-2 border-b border-slate-100 pb-5">
          <h1 className="text-3xl font-extrabold text-slate-900">
            Mentions légales &amp; Sources
          </h1>

        </header>

        <section className="space-y-2 text-sm text-slate-700">
          <h2 id="contact" className="text-lg font-extrabold text-slate-900">1. Éditeur du site</h2>
          <p>
            Site : <strong>{SITE_CONFIG.name}</strong> ({SITE_CONFIG.url})
            <br />
            Directeur de publication : {process.env.SITE_PUBLISHER || "Mathieu Rousselon"}
            <br />
            Présentation : {process.env.SITE_LEGAL_STATUS || "Étudiant"}
            {SITE_CONFIG.contactEmail && (
              <><br />Contact : <a className="underline" href={`mailto:${SITE_CONFIG.contactEmail}`}>{SITE_CONFIG.contactEmail}</a></>
            )}
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700">
          <h2 className="text-lg font-extrabold text-slate-900">2. Hébergement</h2>
          <p>
            {platform === 'netlify' ? <>Hébergement par <a href="https://www.netlify.com/legal/">Netlify, Inc.</a></> :
              platform === 'docker' ? process.env.SITE_HOST_INFO : <>Frontend hébergé par <strong>Vercel Inc.</strong>, 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (https://vercel.com).</>}
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700">
          <h2 className="text-lg font-extrabold text-slate-900">
            3. Avertissement financier &amp; absence de garantie
          </h2>
          <p className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950 leading-relaxed">
            {FINANCIAL_DISCLAIMER}
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700">
          <h2 className="text-lg font-extrabold text-slate-900">
            4. Confidentialité et paiement direct
          </h2>
          <p>Le thème et la devise sont mémorisés dans votre navigateur. Le simulateur fonctionne sans compte. {SITE_CONFIG.name} ne demande ni courriel, ni adresse de paiement, ni clé privée. Les simulations ne sont pas enregistrées dans une base de profils. Les liens partagés contiennent les paramètres de calcul en clair.</p>
          <p>Les avis, votes et demandes de pool sont facultatifs. Pour les votes, un repère local de la simulation reste dans l’onglet pour limiter les doublons. Seuls le sujet, le message et les options que vous choisissez sont transmis au salon Discord privé de l’administrateur pour améliorer le service. Les messages restent sur Discord jusqu’à suppression. Pour demander un retrait, utilisez le contact indiqué ci-dessus en précisant la date et le sujet du message.</p>
          {platform === 'vercel' && <p>Vercel Web Analytics sert à compter les visites et les pages vues. {SITE_CONFIG.name} retire les paramètres et les fragments des URL de page envoyées à cet outil. Les messages, les clics et les valeurs du simulateur ne sont pas envoyés comme événements. <a className="underline" href="https://vercel.com/docs/analytics/privacy-policy" rel="noreferrer">Données traitées par Vercel</a>.</p>}
          <p>Les éventuels liens « Voir l’offre » sont rémunérés et signalés sur place. Les marchands peuvent verser une commission après un achat. Leurs conditions s’appliquent après le clic. Les commissions ne modifient ni les calculs, ni les prix de référence, ni le classement du matériel.</p>
          {analyticsReady && <p>Avec votre accord, Umami Cloud mesure les visites, les pages, les modèles visibles, les cryptomonnaies simulées, les outils utilisés et le nombre de demandes de pool confirmées. La provenance est réduite à des domaines publics connus. Le pays et le type d’appareil sont déduits des données techniques. Aucun vote ni commentaire ne part vers Umami. Votre choix est mémorisé sur cet appareil pendant 180 jours. Aucune valeur de calcul, chaîne de recherche ou adresse de portefeuille n’est envoyée. Le prestataire reçoit les données techniques de connexion, dont l’adresse IP et le navigateur. Vous pouvez retirer votre accord en pied de page. <a className="underline" href="https://umami.is/privacy">Confidentialité Umami</a>.</p>}
          {adsReady && <p>InMobi CMP recueille vos choix pour Google AdSense. Après accord, Google peut utiliser des traceurs pour sélectionner et mesurer la publicité. Modifiez ou retirez votre accord à tout moment via « Gérer mes consentements » en pied de page. <a className="underline" href="https://policies.google.com/technologies/partner-sites">Utilisation des données par Google</a>.</p>}
          <p>Les requêtes web peuvent néanmoins inclure une adresse IP et des paramètres dans les journaux techniques de l’hébergeur. Les sites externes appliquent leurs propres règles.</p>
          <p>Le site ne reçoit ni ne redistribue les récompenses. Une connexion de minage nécessite une adresse publique de destination. Les transactions inscrites sur une blockchain publique sont consultables par tous. Ne communiquez jamais de phrase de récupération.</p>
        </section>

        <section className="space-y-3 text-sm text-slate-700">
          <h2 className="text-lg font-extrabold text-slate-900">
            5. Sources des tarifs électriques et données réseau
          </h2>
          <ul className="space-y-2 text-xs">
            {ENERGY_SOURCE_REFERENCES.map((src) => (
              <li
                key={src.scope}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-0.5"
              >
                <div className="font-bold text-slate-900">{src.scope}</div>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 underline break-all"
                >
                  {src.label}
                </a>
                <p className="text-slate-600">{src.note}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
