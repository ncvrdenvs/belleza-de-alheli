'use client';
import Link from 'next/link';
import { Home, Package, Users, Settings, Search, LogOut, LayoutGrid, TicketPercent, Menu, Store, Tag, Shield, Mail, ShoppingCart, UserCog, X } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { usePathname, useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useUser, useAuth, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { useState, useEffect, useMemo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme-toggle';
import { Empty } from '@/components/ui/empty';
import { doc, getDoc, collectionGroup, query, where, Timestamp, collection, limit } from 'firebase/firestore';
import { Logo } from '@/components/common/logo';
import { Separator } from '@/components/ui/separator';
import { NotificationBell, type Notification } from '@/components/common/notification-bell';
import type { Order, Client } from '@/types';
import { formatCurrency, toDate } from '@/lib/utils';


const navGroups = [
    {
        title: 'General',
        items: [
            { href: "/admin", label: "Resumen", icon: Home },
        ]
    },
    {
        title: 'Tienda',
        items: [
            { href: "/admin/ventas", label: "Ventas", icon: ShoppingCart },
            { href: "/admin/products", label: "Productos", icon: Package },
            { href: "/admin/brands", label: "Marcas", icon: Tag },
            { href: "/admin/promociones", label: "Promociones", icon: TicketPercent },
        ]
    },
    {
        title: 'Clientes',
        items: [
            { href: "/admin/clientes", label: "Clientes", icon: Users },
            { href: "/admin/roles", label: "Roles y Permisos", icon: Shield },
        ]
    },
    {
        title: 'Configuración',
        items: [
            { href: "/admin/apariencia", label: "Apariencia", icon: LayoutGrid },
            { href: "/admin/notificaciones", label: "Notificaciones", icon: Mail },
            { href: "/admin/configuracion", label: "Ajustes", icon: Settings },
        ]
    }
];


function NavLink({ href, label, icon: Icon, currentPath }: { href: string; label: string; icon: React.ElementType; currentPath: string; }) {
  const isActive = href === "/admin" ? currentPath === href : currentPath.startsWith(href);
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
        isActive && "bg-muted text-primary"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}

function AdminLoader() {
    return (
        <div className="flex h-screen items-center justify-center bg-background dots-loader-container">
            <section className="dots-container">
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
            </section>
        </div>
    )
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Cargar photoURL desde Firestore
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile } = useDoc<{ photoURL?: string }>(userDocRef);
  
  // Close sidebar when pathname changes
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery) {
        router.push(`/admin/products?q=${encodeURIComponent(trimmedQuery)}`);
    } else {
        router.push(`/admin/products`);
    }
  };

  const twentyFourHoursAgo = useMemo(() => {
    const d = new Date();    
    d.setHours(d.getHours() - 24);
    return Timestamp.fromDate(d);
  }, []);

  const newSalesQuery = useMemoFirebase(() => 
    (firestore && isAdmin === true) ? query(collectionGroup(firestore, 'orders'), limit(100)) : null
  , [firestore, isAdmin]);

  const newUsersQuery = useMemoFirebase(() =>
    (firestore && isAdmin === true) ? query(collection(firestore, 'users'), where('createdAt', '>=', twentyFourHoursAgo), limit(100)) : null
  , [firestore, twentyFourHoursAgo, isAdmin]);

  const { data: allSales } = useCollection<Order>(newSalesQuery);
  const { data: newUsers } = useCollection<Client>(newUsersQuery);

  const notifications = useMemo((): Notification[] => {
    const now = new Date();
    const twentyFourHoursAgoTime = now.getTime() - (24 * 60 * 60 * 1000);
    
    const uniqueNotifications = new Map<string, Notification>();

    const recentSales = (allSales || []).filter(sale => {
        const saleDate = toDate(sale.createdAt);
        const validStatuses = ['pagado', 'preparando', 'enviado', 'entregado'];
        const status = sale.status?.toLowerCase().trim();
        return saleDate && saleDate.getTime() >= twentyFourHoursAgoTime && validStatuses.includes(status);
    });

    recentSales.forEach(sale => {
        const id = `sale-${sale.id}`;
        if (!uniqueNotifications.has(id)) {
            const saleDate = toDate(sale.createdAt) || new Date();
            
             uniqueNotifications.set(id, {
                id,
                type: 'sale',
                text: `Nueva venta de ${formatCurrency(sale.total)}`,
                href: `/admin/ventas/${sale.id}?userId=${sale.customerId}`,
                date: saleDate,
            });
        }
    });

    (newUsers || []).forEach(user => {
        const id = `user-${user.id}`;
        if (!uniqueNotifications.has(id)) {
            uniqueNotifications.set(id, {
              id,
              type: 'user',
              text: `Nuevo usuario: ${user.name}`,
              href: `/admin/clientes/${user.id}`,
              date: user.createdAt?.toDate() || new Date(),
            });
        }
    });

    return Array.from(uniqueNotifications.values()).sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [allSales, newUsers]);

  
  useEffect(() => {
    if (isUserLoading) return;

    if (!user) {
      router.push('/iniciar-sesion');
      return;
    }

    const checkAdminStatus = async () => {
        if (user.email === 'soportebellezaalheli@gmail.com' || user.email === 'cardenasnelson032@gmail.com') {
            setIsAdmin(true);
            return;
        }

        if (!firestore) {
            console.error("Firestore not available");
            setIsAdmin(false);
            router.push('/');
            return;
        }
        const adminRoleRef = doc(firestore, 'roles_admin', user.uid);
        try {
            const docSnap = await getDoc(adminRoleRef);
            if (docSnap.exists()) {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
                router.push('/');
            }
        } catch (error) {
            console.error("Error checking admin status:", error);
            setIsAdmin(false);
            router.push('/');
        }
    };
    checkAdminStatus();

  }, [user, isUserLoading, router, firestore]);

  const handleLogout = async () => {
    if (!auth) return;
    await auth.signOut();
    router.push('/iniciar-sesion');
  };
  
  if (isUserLoading || isAdmin === null) {
    return <AdminLoader />;
  }

  if (!isAdmin) {
      return (
         <div className="flex h-screen flex-col items-center justify-center bg-background text-center p-4">
            <Empty
                icon={<Shield className="h-16 w-16 text-destructive" strokeWidth={1} />}
                title="Acceso Denegado"
                description="No tienes permisos para acceder a esta página."
                action={<Button onClick={() => router.push('/')}>Ir a la tienda</Button>}
            />
        </div>
    )
  }

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Logo />
              <span className="font-playfair text-lg font-bold text-pink-600 dark:text-pink-400">
                Belleza de Alhelí
              </span>
            </Link>
          </div>
           <div className="flex-1 overflow-y-auto">
             <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
                {navGroups.map((group, index) => (
                    <div key={index} className="my-2">
                        <p className="px-3 text-xs font-semibold uppercase text-muted-foreground/80 tracking-wider">{group.title}</p>
                         <div className="mt-2 space-y-1">
                            {group.items.map(item => (
                                <NavLink key={item.href} {...item} currentPath={pathname} />
                            ))}
                        </div>
                    </div>
                ))}
            </nav>
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
          <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Alternar menú de navegación</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0 w-[280px]">
               <SheetHeader className="p-4 border-b">
                 <div className="flex items-center justify-between">
                   <SheetTitle className="flex items-center gap-2 text-lg font-semibold m-0">
                     <Logo />
                     <span>Admin</span>
                   </SheetTitle>
                   <SheetClose asChild>
                     <Button variant="ghost" size="icon" className="h-8 w-8">
                       <X className="h-5 w-5" />
                       <span className="sr-only">Cerrar menú</span>
                     </Button>
                   </SheetClose>
                 </div>
                 <SheetDescription className="sr-only">
                   Navegación principal del panel de administración
                 </SheetDescription>
               </SheetHeader>
               <nav className="flex-1 overflow-y-auto p-4">{navGroups.map(group => (
                    <div key={group.title} className="space-y-2">
                        <p className="px-3 text-xs font-semibold uppercase text-muted-foreground/70 tracking-wider mt-4 first:mt-0">
                            {group.title}
                        </p>
                        {group.items.map(item => (
                            <SheetClose asChild key={item.href}>
                                <Link
                                    href={item.href}
                                    className={cn(
                                        "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground transition-colors",
                                        pathname.startsWith(item.href) && "bg-muted text-foreground"
                                    )}
                                    onClick={() => setIsSidebarOpen(false)}
                                >
                                    <item.icon className="h-5 w-5" />
                                    {item.label}
                                </Link>
                            </SheetClose>
                        ))}
                    </div>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar productos..."
                  className="w-full appearance-none bg-background pl-8 shadow-none md:w-2/3 lg:w-1/3"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </form>
          </div>
          <NotificationBell notifications={notifications} />
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" className="rounded-full">
                <Avatar>
                  <AvatarImage 
                    src={userProfile?.photoURL || ''} 
                    alt={user?.email || 'Avatar de usuario'} 
                  />
                  <AvatarFallback>{user?.email?.[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="sr-only">Alternar menú de usuario</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/')}>
                <Store className="mr-2 h-4 w-4" />
                Ir a la Tienda
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/admin/configuracion')}>
                <Settings className="mr-2 h-4 w-4" />
                Configuración
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                Cerrar Sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-muted/20">
          {children}
        </main>
      </div>
    </div>
  )
}
