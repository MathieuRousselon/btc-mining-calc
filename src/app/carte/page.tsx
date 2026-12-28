import { Simulator } from '@/components/Simulator';

export const revalidate=60;
export const metadata={title:'Carte mondiale des coûts de minage',description:'Comparez le coût résidentiel ou industriel de l’électricité et la rentabilité d’une machine dans 175 pays.', alternates:{canonical:'/carte'}};
export default function MapPage(){return <Simulator view="map"/>;}
