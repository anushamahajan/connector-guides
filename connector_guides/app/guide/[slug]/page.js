import { notFound } from 'next/navigation';
import GuideView from '@/components/GuideView';
import { allGuides, getGuide, normalize } from '@/lib/guides';
export const dynamicParams = false;
export const generateStaticParams = () => allGuides().map(g => ({ slug: g.slug }));
export default async function Page({ params }) {
  const { slug } = await params; const g = getGuide(slug); if (!g) notFound();
  return <GuideView g={normalize(g)} />;
}
