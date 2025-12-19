import type { Metadata } from 'next';
import './globals.css';
import { InnerLayout } from '@/components/layout/inner-layout';


// AQUÍ ESTÁ EL CAMBIO 👇
export const metadata: Metadata = {
  title: 'Belleza de Alhelí',
  description: 'Tu destino para los mejores productos de maquillaje y belleza.',
  icons: {
    icon: '/logo.png', 
  },
};
// ---------------------

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500;1,600;1,700&display=swap" rel="stylesheet" />
        <link
            rel="stylesheet"
            href="https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/css/flag-icons.min.css"
        />
      </head>
      <body className="font-body antialiased">
        <InnerLayout>
          {children}
        </InnerLayout>
      </body>
    </html>
  );
}
