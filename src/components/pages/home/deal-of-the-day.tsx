'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CountdownTimer } from '@/components/ui/countdown';
import { ShoppingBag, Package } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import type { Promotion, WithId } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useState, useEffect } from 'react';

function DealOfTheDaySkeleton() {
    return (
        <section className="bg-secondary/50 py-16 sm:py-24">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
                    <Skeleton className="aspect-square w-full rounded-lg" />
                    <div>
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-6 w-full mt-4" />
                        <Skeleton className="h-6 w-2/3 mt-2" />
                        <div className="my-8 space-y-2">
                            <Skeleton className="h-4 w-1/4" />
                            <Skeleton className="h-16 w-full" />
                        </div>
                        <Skeleton className="h-12 w-48" />
                    </div>
                </div>
            </div>
        </section>
    );
}

export function DealOfTheDay() {
  const firestore = useFirestore();
  const [promotion, setPromotion] = useState<WithId<Promotion> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchFeaturedPromotion = async () => {
      setIsLoading(true);
      try {
        const promoQuery = query(collection(firestore, 'promotions'), where('status', '==', 'active'), where('isFeatured', '==', true));
        const promoSnap = await getDocs(promoQuery);
        
        if (promoSnap.empty) {
          setIsLoading(false);
          return;
        }

        const now = new Date();
        const validPromos = promoSnap.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as WithId<Promotion>))
          .filter(p => {
            const endDate = p.endDate?.toDate();
            // A promotion is valid if it has no end date, or the end date is in the future.
            return !endDate || endDate > now;
          });

        setPromotion(validPromos[0] || null);
      } catch (error) {
        console.error("Error fetching featured promotion:", error);
        setPromotion(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeaturedPromotion();
  }, [firestore]);
  
  const saleEndDate = promotion?.endDate?.toDate();
  const promoImage = promotion?.imageUrl;
  
  if (isLoading) {
    return <DealOfTheDaySkeleton />;
  }

  if (!promotion) {
    return null; // Don't render if no valid featured promotion is found
  }
  
  const productIdsQuery = (promotion.productIds || []).join(',');

  return (
    <section className="bg-secondary/50 py-16 sm:py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="relative aspect-square overflow-hidden rounded-lg shadow-xl">
            {promoImage ? (
              <Image
                src={promoImage}
                alt={promotion.description}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
                <div className="h-full w-full bg-muted flex items-center justify-center">
                    <Package className="h-24 w-24 text-muted-foreground/30" />
                </div>
            )}
            <div className="absolute left-4 top-4 rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">
              PROMOCIÓN
            </div>
          </div>
          <div>
            <h2 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">
              {promotion.code}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              {promotion.description}
            </p>
            
            {saleEndDate && (
                <div className="my-8">
                    <p className="mb-2 font-semibold">¡La promoción termina en:</p>
                    <CountdownTimer targetDate={saleEndDate} />
                </div>
            )}

            <div className="mt-8 flex gap-4">
              <Button size="lg" asChild>
                <Link href={`/tienda?productIds=${productIdsQuery}`}>
                  <ShoppingBag className="mr-2 h-5 w-5" />
                  Ver Promociones
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
