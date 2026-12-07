import { notFound } from 'next/navigation';
import GuideView from '@/components/GuideView';
import { allGuides, getGuide, normalize } from '@/lib/guides';

export const generateStaticParams = () => allGuides().map(g => ({ slug: g.slug }));
export default async function Page({ params, searchParams }) {
  const { slug } = await params; const sp = await searchParams; const g = getGuide(slug); if (!g) notFound();
  return <GuideView g={normalize(g)} openAll={sp?.open === '1'} />;
}
