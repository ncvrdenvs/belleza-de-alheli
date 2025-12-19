
'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import {
  Search,
  User,
  ShoppingBag,
  Menu,
  Heart,
  LogOut,
  Shield,
  ClipboardList,
  Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '@/context/cart-context';
import { CartSidebar } from '@/components/common/cart/cart-sidebar';
import { MobileNav } from './mobile-nav';
import { MegaMenu } from './mega-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '../ui/dropdown-menu';
import { Logo } from '../common/logo';
import { useWishlist } from '@/context/wishlist-context';
import { WishlistPopover } from '../common/wishlist/wishlist-popover';
import { cn } from '@/lib/utils';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { doc, getDoc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { classification } from '@/lib/data/product-classification';
import { ChevronDown } from 'lucide-react';

const mainNavLinks = [
  { href: '/tienda', label: 'Tienda' },
  { href: '/pedidos', label: 'Pedidos' },
  { href: '/contacto', label: 'Contacto' },
];

const mobileAdminLink = { href: '/admin', label: 'Admin', icon: Shield };

function SearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');

  useEffect(() => {
    const queryFromUrl = searchParams.get('q') || '';
    if (queryFromUrl !== searchQuery) {
      setSearchQuery(queryFromUrl);
    }
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuery = searchQuery.trim();

    const params = new URLSearchParams(searchParams);
    if (trimmedQuery) {
      params.set('q', trimmedQuery);
    } else {
      params.delete('q');
    }
    params.set('page', '1');

    if (pathname === '/tienda') {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    } else {
      router.push(`/tienda?${params.toString()}`);
    }
  };

  return (
    <form onSubmit={handleSearch} className="relative w-full">
      <Input
        type="search"
        placeholder="Buscar productos..."
        className="w-full h-10 rounded-full bg-muted/60 pl-5 pr-12 text-sm"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
      <Button
        type="submit"
        variant="ghost"
        size="icon"
        className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full"
      >
        <Search className="h-4 w-4 text-muted-foreground" />
        <span className="sr-only">Buscar</span>
      </Button>
    </form>
  );
}

export function Header() {
  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const [isClient, setIsClient] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Cargar photoURL desde Firestore
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile } = useDoc<{ photoURL?: string }>(userDocRef);

  useEffect(() => {
    setIsClient(true);
  }, []);
  
  const handleLogout = async () => {
    if (!auth) return;
    await auth.signOut();
    router.push('/iniciar-sesion');
  };


  useEffect(() => {
    if (user && firestore) {
      const checkAdminStatus = async () => {
        if (user.email === 'soportebellezaalheli@gmail.com') {
          setIsAdmin(true);
          return;
        }
        const adminRoleRef = doc(firestore, 'roles_admin', user.uid);
        try {
          const docSnap = await getDoc(adminRoleRef);
          setIsAdmin(docSnap.exists());
        } catch (error) {
          console.error('Error checking admin status:', error);
          setIsAdmin(false);
        }
      };
      checkAdminStatus();
    } else {
      setIsAdmin(false);
    }
  }, [user, firestore]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto flex h-20 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center">
          <Link href="/" className="mr-9 flex items-center gap-3">
            <div className="w-10 h-10">
              <Logo />
            </div>
            <span className="hidden lg:inline font-playfair text-2xl font-bold tracking-tight text-pink-600 dark:text-pink-400">
              Belleza de Alhelí
            </span>
          </Link>
            <nav className="hidden items-center space-x-6 lg:flex">
              <MegaMenu />

              {mainNavLinks.map((link) => {
                const isActive = isClient ? pathname.startsWith(link.href) : false;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'text-sm font-medium text-muted-foreground transition-colors hover:text-primary',
                      isActive && 'text-primary'
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden lg:flex flex-1 max-w-lg mx-4">
            <Suspense
              key="header-search-suspense"
              fallback={
                <div className="w-full h-10 rounded-full bg-muted/60" suppressHydrationWarning>
                  <span className="sr-only">Cargando búsqueda...</span>
                </div>
              }
            >
              <SearchBar />
            </Suspense>
          </div>

          <div className="flex items-center justify-end gap-1 sm:gap-2">
             {/* Theme Toggle - Solo en Desktop */}
             <div className="hidden lg:flex items-center">
                <ThemeToggle />
              </div>
              
            {/* User Avatar/Login */}
            <div className="flex items-center">
              {!isClient ? (
                <Skeleton className="h-8 w-8 rounded-full" />
              ) : user ? (
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0">
                            <Avatar className="h-8 w-8">
                                <AvatarImage 
                                  src={userProfile?.photoURL || ''} 
                                  alt={user.displayName || user.email || 'Avatar de usuario'} 
                                />
                                <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                            </Avatar>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel>
                          <p>Mi Cuenta</p>
                          <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => router.push('/perfil')}>
                            <User className="mr-2 h-4 w-4" />
                            <span>Mi Perfil</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => router.push('/pedidos')}>
                            <ClipboardList className="mr-2 h-4 w-4" />
                            <span>Mis Pedidos</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => router.push('/favoritos')}>
                            <Heart className="mr-2 h-4 w-4" />
                            <span>Favoritos</span>
                        </DropdownMenuItem>
                         <DropdownMenuItem onClick={() => router.push('/settings')}>
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Configuración</span>
                        </DropdownMenuItem>
                        {isAdmin && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => router.push('/admin')}>
                                    <Shield className="mr-2 h-4 w-4" />
                                    <span>Panel de Admin</span>
                                </DropdownMenuItem>
                            </>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout}>
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Cerrar Sesión</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button variant="ghost" size="icon" asChild className="h-9 w-9">
                  <Link href="/iniciar-sesion">
                    <User className="h-5 w-5" />
                    <span className="sr-only">Iniciar Sesión</span>
                  </Link>
                </Button>
              )}
            </div>
            
            {/* Favoritos - Ocultar en móvil pequeño */}
             <div className="hidden sm:flex items-center">
                <FirebaseClientProvider>
                <WishlistPopover>
                <Button variant="ghost" size="icon" className="relative h-9 w-9">
                    <Heart className="h-5 w-5" />
                    {wishlistCount > 0 && (
                    <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {wishlistCount}
                    </span>
                    )}
                    <span className="sr-only">Lista de deseos</span>
                </Button>
                </WishlistPopover>
            </FirebaseClientProvider>
             </div>

            {/* Carrito - Siempre visible */}
            <Button
              variant="ghost"
              size="icon"
              className="relative h-9 w-9"
              onClick={() => setIsCartOpen(true)}
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {cartCount}
                </span>
              )}
              <span className="sr-only">Carrito de Compras</span>
            </Button>

            {/* Menu Hamburguesa - Solo móvil */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-9 w-9"
              onClick={() => setIsMobileNavOpen(true)}
            >
              <Menu className="h-6 w-6" />
              <span className="sr-only">Abrir menú</span>
            </Button>
          </div>
        </div>
      </header>
      <CartSidebar />
      <MobileNav
        navLinks={mainNavLinks}
        adminLink={isAdmin ? mobileAdminLink : undefined}
        isOpen={isMobileNavOpen}
        setIsOpen={setIsMobileNavOpen}
      />
    </>
  );
}
