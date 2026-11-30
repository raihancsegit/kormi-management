import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'কর্মী শক্তি ওএস — সেন্ট্রাল কমান্ড ও ইন্টেলিজেন্স ড্যাশবোর্ড',
  description: 'Nationwide Grassroots-to-Central Cadre Social OS, Web Command & Vigilance Intelligence Platform',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-obsidian-950 text-slate-100 min-h-screen flex flex-col font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
