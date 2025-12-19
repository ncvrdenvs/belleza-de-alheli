
'use client';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useWishlist } from "@/context/wishlist-context";
import { useCart } from "@/context/cart-context";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { X, ShoppingBag, Heart } from "lucide-react";
import React from "react";
import type { Product } from "@/types";

export function WishlistPopover({ children }: { children: React.ReactNode }) {
  const { wishlistItems, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [isOpen, setIsOpen] = React.useState(false);

  const handleAddToCart = (product: Product) => {
    addToCart({
        productId: product.id,
        variantId: product.id,
        name: product.name,
        price: product.salePrice || product.value,
        image: product.imagePreview || '',
        stock: product.stock,
        quantity: 1,
    });
  }
  
  const recentWishlistItems = wishlistItems.slice(-3).reverse();

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
          {children}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
         <div className="flex h-full flex-col overflow-y-auto bg-card shadow-xl">
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            <div className="flex items-start justify-between">
               <h2 className="text-lg font-medium text-foreground">Lista de deseos</h2>
            </div>

            <div className="mt-8">
              <div className="flow-root">
                {recentWishlistItems.length > 0 ? (
                  <ul role="list" className="-my-6 divide-y divide-border">
                    {recentWishlistItems.map((item) => (
                      <li key={item.id} className="flex py-6">
                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border border-border">
                          {item.imagePreview && <Image src={item.imagePreview} alt={item.name} width={64} height={64} className="h-full w-full object-cover object-center" />}
                        </div>

                        <div className="ml-4 flex flex-1 flex-col">
                          <div>
                            <div className="flex justify-between text-sm font-medium text-foreground">
                              <h3>
                                <Link href={`/producto/${item.id}`} onClick={() => setIsOpen(false)}>{item.name}</Link>
                              </h3>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">{formatCurrency(item.salePrice || item.value)}</p>
                          </div>
                          <div className="flex flex-1 items-end justify-between text-sm">
                            <Button variant="ghost" size="sm" onClick={() => handleAddToCart(item)}>
                                <ShoppingBag className="h-4 w-4 mr-2" /> Añadir
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => removeFromWishlist(item.id)}>
                                <X className="h-4 w-4 mr-2" /> Quitar
                            </Button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-4 text-center py-10">
                    <Heart className="h-16 w-16 text-muted-foreground/30" strokeWidth={1} />
                    <h3 className="font-headline text-lg">Tu lista de deseos está vacía</h3>
                    <p className="text-muted-foreground text-sm">Añade productos para verlos aquí.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          {wishlistItems.length > 0 && (
            <div className="border-t border-border px-4 py-4 sm:px-6">
              <Button asChild className="w-full" onClick={() => setIsOpen(false)}>
                <Link href="/favoritos">Ver todos los favoritos</Link>
              </Button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
