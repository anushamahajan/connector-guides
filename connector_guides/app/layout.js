import './globals.css';
import Link from 'next/link';
export const metadata = { title: 'OAuth Path: how hard is your OAuth app?', description: 'Look up an app. Get a sourced guide to creating and getting an OAuth app approved.' };
export default function RootLayout({ children }) {
  return <html lang="en"><body>
    <header className="top"><div className="wrap"><Link href="/" className="brand">OAuth Path</Link><nav><Link href="/">Library</Link><Link href="/about">How it works</Link></nav></div></header>
    <main className="wrap">{children}</main>
    <footer className="wrap foot">Hand-checked guides read against provider docs on 2026-12-05. Generated guides are an automatic read of public docs. Nothing here was submitted to any provider.</footer>
  </body></html>;
}
