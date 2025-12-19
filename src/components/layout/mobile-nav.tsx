
"use client";

import Link from "next/link";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Search, User, Shield, LogOut, X, ClipboardList, Heart, Settings } from "lucide-react";
import { Logo } from "../common/logo";
import { Separator } from "../ui/separator";
import { ThemeToggle } from "../theme-toggle";
import { useUser, useAuth } from "@/firebase";
import { Input } from "../ui/input";
import { useRouter } from "next/navigation";
import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { classification } from "@/lib/data/product-classification";

interface MobileNavProps {
  navLinks: { href: string; label: string }[];
  adminLink?: { href: string; label: string; icon: React.ElementType };
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export function MobileNav({ navLinks, adminLink, isOpen, setIsOpen }: MobileNavProps) {
  const { user } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState('');

  const handleSearch = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedQuery = searchQuery.trim();
      if (trimmedQuery) {
          router.push(`/tienda?q=${encodeURIComponent(trimmedQuery)}`);
          setIsOpen(false);
      }
  };
  
  const handleLogout = async () => {
    if (!auth) return;
    await auth.signOut();
    setIsOpen(false);
    router.push('/iniciar-sesion');
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent side="left" className="flex w-full flex-col p-0 sm:max-w-xs">
        <SheetHeader className="flex-row items-center justify-between border-b p-4">
          <SheetTitle>
            <Link href="/" className="inline-flex items-center gap-3" onClick={() => setIsOpen(false)}>
              <Logo className="h-8 w-8" />
              <span className="font-headline text-xl font-bold text-primary">Belleza de Alhelí</span>
            </Link>
          </SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon">
              <X className="h-6 w-6" />
              <span className="sr-only">Cerrar</span>
            </Button>
          </SheetClose>
          <SheetDescription className="sr-only">Menú de navegación móvil</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          <form onSubmit={handleSearch} className="relative mb-4">
            <Input 
                placeholder="Buscar productos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
            />
            <Button type="submit" size="icon" variant="ghost" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8">
                <Search className="h-4 w-4" />
            </Button>
          </form>
          <nav className="flex flex-col space-y-2">
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="categories" className="border-none">
                <AccordionTrigger className="py-2 text-base font-medium text-foreground/80 hover:text-foreground hover:no-underline">
                  Categorías
                </AccordionTrigger>
                <AccordionContent>
                  <Accordion type="single" collapsible className="w-full pl-4">
                    {Object.entries(classification).map(([category, subcategories]) => (
                      <AccordionItem key={category} value={category} className="border-none">
                        <AccordionTrigger className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:no-underline">
                          {category}
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="flex flex-col space-y-2 pl-4">
                            <Link
                                href={`/tienda?categories=${category}`}
                                className="text-sm text-muted-foreground hover:text-primary"
                                onClick={() => setIsOpen(false)}
                            >
                                Ver todo {category}
                            </Link>
                            {subcategories.map((subcategory) => (
                              <Link
                                key={subcategory}
                                href={`/tienda?categories=${category},${subcategory}`}
                                className="text-sm text-muted-foreground hover:text-primary"
                                onClick={() => setIsOpen(false)}
                              >
                                {subcategory}
                              </Link>
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 text-base font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                onClick={() => setIsOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {user && (
            <>
                <Separator className="my-4" />
                <p className="px-3 text-xs font-semibold uppercase text-muted-foreground">Mi Cuenta</p>
                <nav className="mt-2 flex flex-col space-y-1">
                     <Link href="/perfil" onClick={() => setIsOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-2 text-base font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground">
                        <User className="h-5 w-5" /> Mi Perfil
                    </Link>
                     <Link href="/pedidos" onClick={() => setIsOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-2 text-base font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground">
                        <ClipboardList className="h-5 w-5" /> Mis Pedidos
                    </Link>
                     <Link href="/favoritos" onClick={() => setIsOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-2 text-base font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground">
                        <Heart className="h-5 w-5" /> Favoritos
                    </Link>
                    {adminLink && (
                        <Link
                            href={adminLink.href}
                            className="flex items-center gap-3 rounded-md px-3 py-2 text-base font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                            onClick={() => setIsOpen(false)}
                        >
                            <adminLink.icon className="h-5 w-5" />
                            {adminLink.label}
                        </Link>
                    )}
                </nav>
            </>
          )}

        </div>

         <div className="flex items-center justify-between border-t p-4">
          <ThemeToggle />
          {user ? (
            <Button variant="ghost" onClick={handleLogout}>
              <LogOut className="mr-2 h-5 w-5" /> Cerrar Sesión
            </Button>
          ) : (
            <Button asChild onClick={() => setIsOpen(false)}>
              <Link href="/iniciar-sesion">
                <User className="mr-2 h-5 w-5" /> Iniciar Sesión
              </Link>
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
