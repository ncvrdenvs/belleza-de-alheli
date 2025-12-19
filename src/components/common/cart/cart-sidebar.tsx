
"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetDescription } from "@/components/ui/sheet";
import { useCart } from "@/context/cart-context";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { X, ShoppingBag, Minus, Plus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import React from "react";
import { useUser } from "@/firebase";

export function CartSidebar() {
  const { cartItems, removeFromCart, updateQuantity, cartCount, subtotal, isCartOpen, setIsCartOpen } = useCart();
  const { user } = useUser();

  const checkoutHref = user ? '/finalizar-compra' : '/iniciar-sesion?redirect=/finalizar-compra';


  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent className="flex w-full flex-col sm:max-w-md p-0">
        <div className="flex h-full flex-col overflow-y-auto bg-card shadow-xl">
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            <div className="flex items-start justify-between">
              <SheetHeader>
                <SheetTitle>Carrito de Compras</SheetTitle>
                <SheetDescription>
                    Artículos en tu carrito de compras.
                </SheetDescription>
              </SheetHeader>
              <div className="ml-3 flex h-7 items-center">
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="relative -m-2 p-2 text-muted-foreground hover:text-foreground"
                >
                  <span className="absolute -inset-0.5"></span>
                  <span className="sr-only">Cerrar panel</span>
                  <X className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-8">
              <div className="flow-root">
                {cartCount > 0 ? (
                  <ul role="list" className="-my-6 divide-y divide-border">
                    {cartItems.map((item) => {
                      return (
                        <li key={item.variantId} className="flex py-6">
                          <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-border">
                            {item.image && <Image src={item.image} alt={item.name} width={96} height={96} className="h-full w-full object-cover object-center" />}
                          </div>

                          <div className="ml-4 flex flex-1 flex-col">
                            <div>
                              <div className="flex justify-between text-base font-medium text-foreground">
                                <h3>
                                  <Link href={`/producto/${item.productId}`} onClick={() => setIsCartOpen(false)} className="hover:text-primary transition-colors">{item.name}</Link>
                                </h3>
                                <p className="ml-4">{formatCurrency(item.price)}</p>
                              </div>
                            </div>
                            <div className="flex flex-1 items-end justify-between text-sm">
                               <div className="flex items-center border rounded-md">
                                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.variantId, item.quantity - 1)} disabled={item.quantity <= 1}>
                                      <Minus className="h-4 w-4" />
                                  </Button>
                                  <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.variantId, item.quantity + 1)} disabled={item.quantity >= item.stock}>
                                      <Plus className="h-4 w-4" />
                                  </Button>
                              </div>

                              <div className="flex">
                                <button
                                  type="button"
                                  onClick={() => removeFromCart(item.variantId)}
                                  className="font-medium text-primary hover:text-primary/80"
                                >
                                  Eliminar
                                </button>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-4 text-center py-16">
                    <ShoppingBag className="h-24 w-24 text-muted-foreground/30" strokeWidth={1} />
                    <h3 className="font-headline text-xl">Tu carrito está vacío</h3>
                    <p className="text-muted-foreground">Parece que aún no has añadido nada a tu carrito.</p>
                    <Button asChild onClick={() => setIsCartOpen(false)}>
                      <Link href="/tienda">Empezar a Comprar</Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {cartCount > 0 && (
             <SheetFooter className="border-t border-border px-4 py-6 sm:px-6">
              <div className="flex flex-col space-y-4 w-full">
                <div className="flex justify-between text-base font-medium text-foreground">
                    <p>Subtotal</p>
                    <p>{formatCurrency(subtotal)}</p>
                </div>
                <Button asChild size="lg" className="w-full" onClick={() => setIsCartOpen(false)}>
                    <Link href={checkoutHref}>Finalizar Compra</Link>
                </Button>
                <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => setIsCartOpen(false)}
                    >
                    Seguir comprando
                </Button>
              </div>
            </SheetFooter>
          )}

        </div>
      </SheetContent>
    </Sheet>
  );
}
