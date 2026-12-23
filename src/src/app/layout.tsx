import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Asanagi Umi — Control Center', description: 'Asanagi Umi Discord bot dashboard' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="th"><body>{children}</body></html>; }
