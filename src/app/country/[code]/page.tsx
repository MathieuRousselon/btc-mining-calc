import { permanentRedirect } from 'next/navigation';

export default async function LegacyCountry({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  permanentRedirect('/pays/' + encodeURIComponent(code.toLowerCase()));
}
