
'use client';

import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { ThemeProvider } from '@/components/theme-provider';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { CartProvider } from '@/context/cart-context';
import { NotificationProvider } from '@/context/notification-context';
import { WishlistProvider } from '@/context/wishlist-context';

export function InnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminPage = pathname.startsWith('/admin');
  const isAuthPage = pathname.startsWith('/iniciar-sesion') || pathname.startsWith('/registro') || pathname.startsWith('/recuperar-contrasena');
  const showHeaderFooter = !isAdminPage && !isAuthPage;

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <FirebaseClientProvider>
        <NotificationProvider>
          <CartProvider>
            <WishlistProvider>
              <div className="flex min-h-screen flex-col">
                  {showHeaderFooter && <Header />}
                  <main className="flex-grow bg-background">
                      {children}
                  </main>
                  {showHeaderFooter && <Footer />}
              </div>
            </WishlistProvider>
          </CartProvider>
        </NotificationProvider>
      </FirebaseClientProvider>
    </ThemeProvider>
  );
}
