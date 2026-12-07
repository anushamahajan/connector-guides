import Library from '@/components/Library';
import { allGuides, normalize, cardOf } from '@/lib/guides';
export default function Home() {
  return <Library guides={allGuides().map(normalize).map(cardOf)} />;
}
