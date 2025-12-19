'use client';

import { useWishlist } from '@/context/wishlist-context';
import { ProductCard } from '@/components/products/product-card';
import { Empty } from '@/components/ui/empty';
import { Button } from '@/components/ui/button';
import { Heart } from 'lucide-react';
import Link from 'next/link';

export default function FavoritosPage() {
  const { wishlistItems } = useWishlist();

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16 sm:px-6 lg:px-8">
      <div className="mb-8 sm:mb-12 text-center">
        <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">Mis Favoritos</h1>
        <p className="mt-2 sm:mt-4 max-w-2xl mx-auto text-sm sm:text-base lg:text-lg text-muted-foreground">
          Aquí están los productos que has guardado.
        </p>
      </div>

      {wishlistItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-8">
          {wishlistItems.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <Empty
          title="Tu lista de favoritos está vacía"
          description="Añade productos a tus favoritos para verlos aquí."
          icon={<Heart className="h-12 w-12 sm:h-16 sm:w-16" strokeWidth={1} />}
          action={
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/tienda">Explorar productos</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
