'use client';
import { ProductCard } from '@/components/products/product-card';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';
import { Product } from '@/types';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function NewProducts() {
  const firestore = useFirestore();

  const newProductsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'products'),
      orderBy('createdAt', 'desc'),
      limit(8) // Fetch a bit more to ensure we get 3 enabled ones
    );
  }, [firestore]);

  const { data, isLoading } = useCollection<Product>(newProductsRef);

  const products = useMemo(() => {
    if (!data) return [];
    return data.filter(p => p.enabled).slice(0, 3);
  }, [data]);


  return (
    <section className="py-12 sm:py-16 lg:py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
            <h2 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold">Nuevos Lanzamientos</h2>
            <p className="text-muted-foreground mt-2 text-sm sm:text-base">Descubre lo último que ha llegado a nuestra tienda.</p>
        </div>
        
        {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="space-y-4">
                        <Skeleton className="aspect-[4/5] w-full rounded-lg" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-1/3" />
                    </div>
                ))}
            </div>
        ) : products && products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {products.map(product => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        ) : (
             <p className="text-muted-foreground col-span-full text-center text-sm sm:text-base">No hay nuevos productos en este momento.</p>
        )}

        <div className="mt-8 sm:mt-12 text-center">
            <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/tienda">
                Ver todas las colecciones
                <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
        </div>
      </div>
    </section>
  );
}
