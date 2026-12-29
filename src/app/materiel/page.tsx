import Catalog from '@/components/ModernAsicCatalog';
export const metadata = {
  title: 'Matériel de minage et comparateur de machines',
  description: 'Comparez puissance, consommation, rendement et bruit des machines de minage puis simulez leur rentabilité.',
  alternates: {canonical:'/materiel'}
};
export default function Hardware(){
  return <main className="wrap page stack">
    <h1>Matériel de minage</h1>
    <Catalog/>
  </main>;
}
