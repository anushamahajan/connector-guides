import { notFound } from 'next/navigation';
import GuideView from '@/components/GuideView';
import { decode } from '@/lib/token';
import { normalize } from '@/lib/guides';
export const metadata = { robots: 'noindex' };
export default async function Page({ params }) {
  const { token } = await params; const g = decode(token);
  if (!g || !g.name || !g.difficulty) notFound();
  return <GuideView g={{ ...normalize(g), slug: 'gen-' + (g.slug || 'x') }} share />;
}
