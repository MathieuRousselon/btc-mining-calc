import Link from 'next/link';
import { Metadata } from 'next';
import SecurityChecklist from '@/components/SecurityChecklist';
import { AFFILIATE_CONFIG } from '@/config/affiliates';

export const metadata: Metadata = {
  alternates: { canonical: '/securite' },
  title: 'Cybersécurité & Algorithmes PoW — Architecture et Cryptographie du Minage',
  description:
    'Guide technique sur la sécurisation réseau des fermes de minage (VLAN, Stratum V2, Hardware Wallets) et les 9 algorithmes Proof of Work.',
};

export default function SecurityAndCryptoPage() {
  return (
    <main className="py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* En-tête */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-8 rounded-3xl shadow-sm border border-slate-800 space-y-3">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
            Cybersécurité &amp; Cryptographie
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold">
            Cybersécurité &amp; Algorithmes de Preuve de Travail
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed max-w-3xl">
            Une installation de minage fonctionne 24h/24 sur votre réseau local et manipule des flux financiers irréversibles. Voici les standards d&apos;isolation réseau, de protection cryptographique des flux Stratum et les spécificités mathématiques des 9 algorithmes intégrés au simulateur.
          </p>
        </div>

        {/* Module interactif d'audit */}
        <SecurityChecklist />

        {/* Section 1 : Architecture & Défense Réseau */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-xs space-y-6">
          <h2 className="text-xl font-extrabold text-slate-900 border-b border-slate-100 pb-3">
            1. Architecture réseau et surfaces d&apos;attaque
          </h2>

          <div className="grid md:grid-cols-2 gap-6 text-sm">
            <div className="p-5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <h3 className="font-bold text-slate-900">Segmentation par VLAN et pare-feu</h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Les contrôleurs d&apos;ASICs embarquent des noyaux Linux anciens et des interfaces web peu durcies. Placez-les sur un <strong>VLAN dédié</strong> avec une règle pare-feu bloquant tout routage vers votre réseau domestique (plages privées <code className="bg-slate-200 px-1 rounded">192.168.0.0/16</code>, <code className="bg-slate-200 px-1 rounded">10.0.0.0/8</code>) et n&apos;autorisant que les ports sortants des pools.
              </p>
            </div>

            <div className="p-5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="font-bold text-slate-900">Stratum V1 vs Stratum V2 (MitM)</h3>
                <p className="text-slate-600 text-xs leading-relaxed">
                  <strong>Stratum V1</strong> envoie les identifiants de worker en JSON non chiffré sur TCP : un attaquant sur le réseau local ou chez le FAI peut altérer les paquets pour détourner silencieusement une partie de votre hashrate. <strong>Stratum V2</strong> introduit un chiffrement authentifié (protocole Noise AEAD).
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/pools"
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-900"
                >
                  Découvrir nos futures pools natives Stratum V2 →
                </Link>
              </div>
            </div>

            <div className="p-5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <h3 className="font-bold text-slate-900">Intégrité des firmwares et DevFee caché</h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Des firmwares modifiés circulent avec des malwares qui détournent 2 % à 5 % de puissance de calcul ou bloquent l&apos;accès SSH. Téléchargez uniquement depuis les dépôts officiels et vérifiez l&apos;empreinte <strong>SHA-256</strong> avant tout flashage sur carte SD.
              </p>
            </div>

            <div className="p-5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <h3 className="font-bold text-slate-900">Gestion des UTXO et Self-Custody</h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Recevoir des paiements quotidiens sur une plateforme d&apos;échange expose vos fonds au gel de compte et aux conditions de l&apos;intermédiaire. Configurez un seuil de paiement raisonnable vers une adresse générée par un <strong>portefeuille matériel hors-ligne</strong>.
              </p>
            </div>
          </div>

          {/* Encadré Hardware Wallets */}
          <div className="p-5 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <div className="font-bold text-amber-950 text-sm">
                Sécurisez vos clés privées hors d&apos;Internet (Cold Storage)
              </div>
              <p className="text-xs text-amber-900">
                Isolez vos récompenses de minage dans un élément sécurisé certifié (EAL5+/EAL6+) pour signer vos transactions sans jamais exposer votre phrase de récupération.
              </p>
            </div>
            <div className="flex gap-3">
              <a
                href={AFFILIATE_CONFIG.ledgerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition"
              >
                Découvrir Ledger →
              </a>
              <a
                href={AFFILIATE_CONFIG.trezorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-xs font-bold rounded-xl transition"
              >
                Découvrir Trezor →
              </a>
            </div>
          </div>
        </section>

        {/* Section 2 : Référentiel Cryptographique des 9 Algorithmes */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-xs space-y-6">
          <h2 className="text-xl font-extrabold text-slate-900 border-b border-slate-100 pb-3">
            2. Référentiel cryptographique des 9 algorithmes du simulateur
          </h2>

          <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
            Chaque blockchain utilise une fonction de hachage et une constante de normalisation spécifiques pour convertir la difficulté du réseau en probabilité de trouver un bloc valide :
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="p-3.5">Cryptomonnaie</th>
                  <th className="p-3.5">Algorithme</th>
                  <th className="p-3.5">Matériel</th>
                  <th className="p-3.5">Facteur</th>
                  <th className="p-3.5">Architecture cryptographique</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Bitcoin (BTC)</td>
                  <td className="p-3.5 font-mono">Double SHA-256</td>
                  <td className="p-3.5">ASIC</td>
                  <td className="p-3.5 font-mono">2³²</td>
                  <td className="p-3.5">Construction Merkle-Damgård purement parallèle, ajustement tous les 2016 blocs.</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Kaspa (KAS)</td>
                  <td className="p-3.5 font-mono">kHeavyHash</td>
                  <td className="p-3.5">ASIC</td>
                  <td className="p-3.5 font-mono">2</td>
                  <td className="p-3.5">Multiplication matricielle encapsulée dans Keccak sur architecture BlockDAG (10 blocs/s).</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Alephium (ALPH)</td>
                  <td className="p-3.5 font-mono">Blake3</td>
                  <td className="p-3.5">ASIC</td>
                  <td className="p-3.5 font-mono">Hashrate</td>
                  <td className="p-3.5">Arbre de Merkle binaire parallélisable avec consensus BlockFlow sur 16 shards.</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Litecoin + Doge</td>
                  <td className="p-3.5 font-mono">Scrypt</td>
                  <td className="p-3.5">ASIC</td>
                  <td className="p-3.5 font-mono">2³²</td>
                  <td className="p-3.5">Fonction memory-hard (PBKDF2 + Salsa20/8) avec minage fusionné AuxPoW.</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Monero (XMR)</td>
                  <td className="p-3.5 font-mono">RandomX</td>
                  <td className="p-3.5">CPU</td>
                  <td className="p-3.5 font-mono">1</td>
                  <td className="p-3.5">Exécution de code machine généré aléatoirement, optimisé pour les caches CPU.</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Zcash (ZEC)</td>
                  <td className="p-3.5 font-mono">Equihash</td>
                  <td className="p-3.5">ASIC</td>
                  <td className="p-3.5 font-mono">24 576</td>
                  <td className="p-3.5">Problème généralisé des anniversaires (2¹³ × 3), 20 % alloués au fonds protocole.</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Ethereum Classic</td>
                  <td className="p-3.5 font-mono">Etchash</td>
                  <td className="p-3.5">ASIC / GPU</td>
                  <td className="p-3.5 font-mono">1</td>
                  <td className="p-3.5">Dépendance à un fichier DAG en mémoire vidéo limité à une croissance lente.</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Ravencoin (RVN)</td>
                  <td className="p-3.5 font-mono">KAWPOW</td>
                  <td className="p-3.5">GPU</td>
                  <td className="p-3.5 font-mono">2³²</td>
                  <td className="p-3.5">Variante ProgPoW combinant Keccak et séquences mathématiques aléatoires sur GPU.</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">Ergo (ERG)</td>
                  <td className="p-3.5 font-mono">Autolykos v2</td>
                  <td className="p-3.5">GPU</td>
                  <td className="p-3.5 font-mono">1</td>
                  <td className="p-3.5">Preuve de travail asymétrique memory-hard résistante aux pools centralisées.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
