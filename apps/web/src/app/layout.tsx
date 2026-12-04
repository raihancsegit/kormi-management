import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  icons: { icon: '/al-logo.png', apple: '/al-logo.png' },
  title: 'বাংলাদেশ আওয়ামী লীগ — কেন্দ্রীয় কর্মী ও সাংগঠনিক অ্যাডমিন ড্যাশবোর্ড',
  description: 'জয় বাংলা • বাংলাদেশ আওয়ামী লীগ কেন্দ্রীয় অ্যাডমিনিস্ট্রেশন, তৃণমূল কর্মী ব্যবস্থাপনা ও মনিটরিং প্ল্যাটফর্ম',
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
