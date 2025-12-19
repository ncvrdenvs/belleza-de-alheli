
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { cn } from '@/lib/utils';
import React from 'react';

import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { ImagePlaceholder } from '@/types';

export function HeroCarousel() {
  const firestore = useFirestore();
  const appearanceRef = useMemoFirebase(() => firestore ? doc(firestore, 'site_config', 'appearance') : null, [firestore]);
  const { data: appearanceData, isLoading } = useDoc<{ carouselImages: ImagePlaceholder[] }>(appearanceRef);

  // SOLO usar imágenes de Firestore, NO fallback al código
  const carouselItems = appearanceData?.carouselImages || [];

  const [api, setApi] = React.useState<any>();
  const [current, setCurrent] = React.useState(0);

  React.useEffect(() => {
    if (!api) {
      return;
    }

    setCurrent(api.selectedScrollSnap());

    const onSelect = () => {
      setCurrent(api.selectedScrollSnap());
    };

    api.on("select", onSelect);

    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  // Si está cargando, mostrar skeleton
  if (isLoading) {
    return (
      <section className="w-full py-4 sm:py-6 lg:py-8">
        <div className="relative w-full overflow-hidden rounded-lg bg-muted/60 animate-pulse" style={{ aspectRatio: '21/9' }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-muted-foreground">Cargando carrusel...</p>
          </div>
        </div>
      </section>
    );
  }

  // Si NO hay imágenes en Firestore, NO mostrar nada
  if (!carouselItems || carouselItems.length === 0) {
    return null;
  }


  return (
    <section className="w-full py-4 sm:py-6 lg:py-8">
      <Carousel
        setApi={setApi}
        className="w-full"
        plugins={[Autoplay({ delay: 5000, stopOnInteraction: true })]}
        opts={{
          loop: true,
        }}
      >
        <CarouselContent className="-ml-2 sm:-ml-4">
          {carouselItems.map((item, index) => {
            return (
              <CarouselItem key={item.id || index} className="pl-2 sm:pl-4">
                  {item.type === 'promo' ? (
                     <div className="relative flex h-[40vh] min-h-[320px] sm:h-[50vh] sm:min-h-[400px] lg:h-[600px] w-full items-center justify-center rounded-lg bg-[#D0E1F2] p-6 sm:p-8 text-center">
                        <div className="z-10 flex flex-col items-center justify-center text-foreground">
                            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">{item.title}</h2>
                            <p className="mt-2 text-base sm:text-lg">{item.subtitle}</p>
                            <Button asChild className="mt-4 sm:mt-6 rounded-full bg-white text-black hover:bg-white/90" size="lg">
                                <Link href={item.href || '#'}>{item.buttonText}</Link>
                            </Button>
                        </div>
                    </div>
                  ) : (
                    <div className="relative w-full overflow-hidden rounded-lg" style={{ aspectRatio: '21/9' }}>
                      {/* Overlay sutil para mejorar contraste */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent z-[1]" />
                      
                      <Image
                        src={item.imageUrl}
                        alt={item.description}
                        fill
                        className="object-cover object-center"
                        style={{
                          objectFit: 'cover',
                          objectPosition: 'center',
                        }}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 100vw"
                        data-ai-hint={item.imageHint}
                        priority={index === 0}
                        quality={90}
                      />
                    </div>
                  )}
              </CarouselItem>
            );
          })}
        </CarouselContent>
        {/* Navigation Arrows - Hide on small mobile */}
        <CarouselPrevious className="hidden sm:flex absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 h-9 w-9 sm:h-10 sm:w-10 text-black bg-white/80 hover:bg-white border-none" />
        <CarouselNext className="hidden sm:flex absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 h-9 w-9 sm:h-10 sm:w-10 text-black bg-white/80 hover:bg-white border-none" />
      </Carousel>
      {/* Dots Indicators */}
      <div className="py-3 sm:py-4 text-center text-sm text-muted-foreground">
         <div className="flex items-center justify-center gap-2">
            {carouselItems.map((_, i) => (
            <button
                key={i}
                onClick={() => api?.scrollTo(i)}
                className={cn(
                    'h-2 w-2 rounded-full transition-all',
                    current === i ? 'bg-primary w-8' : 'bg-muted-foreground/30'
                )}
                aria-label={`Go to slide ${i + 1}`}
            />
            ))}
        </div>
      </div>
    </section>
  );
}
