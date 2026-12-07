import Library from '@/components/Library';
import { allGuides, normalize } from '@/lib/guides';
export default function Home() {
  const guides = allGuides().map(normalize).map(g => ({ slug: g.slug, name: g.name, tier: g.tier || g.metrics?.tier || 'B', difficulty: g.difficulty, headline: g.headline, metrics: g.metrics }));
  return <Library guides={guides} />;
}
