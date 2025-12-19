'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { productTree as initialProductTreeData, type ProductTreeNode } from '@/lib/data/product-tree-data';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';

interface AppearanceData {
    categoryImages: ProductTreeNode[];
}

export function MegaMenu() {
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);
  const firestore = useFirestore();

  const appearanceRef = useMemoFirebase(() => firestore ? doc(firestore, 'site_config', 'appearance') : null, [firestore]);
  const { data: appearanceData, isLoading: isLoadingAppearance } = useDoc<AppearanceData>(appearanceRef);

  const categoryData = appearanceData?.categoryImages || initialProductTreeData;
  const isShopPage = isClient ? (pathname.startsWith('/tienda') || pathname.startsWith('/shop')) : false;

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={cn(
            "flex items-center text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus:outline-none",
            isShopPage && "text-primary"
        )}>
          Categorías
          <ChevronDown className="relative top-[1px] ml-1 h-4 w-4 transition duration-200" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-screen max-w-5xl p-8" align="start" sideOffset={10}>
         <div className="mb-6">
            <h2 className="text-lg font-bold tracking-tight">Explora nuestras categorías</h2>
            <p className="text-sm text-muted-foreground">Encuentra todo lo que necesitas para tu look.</p>
        </div>
        
        {isLoadingAppearance ? (
             <div className="grid grid-cols-5 gap-8">
                 {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex flex-col space-y-4">
                        <Skeleton className="aspect-square w-full rounded-md" />
                        <Skeleton className="h-6 w-3/4 mx-auto" />
                        <div className="space-y-2">
                             <Skeleton className="h-4 w-1/2 mx-auto" />
                             <Skeleton className="h-4 w-2/3 mx-auto" />
                             <Skeleton className="h-4 w-1/2 mx-auto" />
                        </div>
                    </div>
                ))}
             </div>
        ) : (
            <div className="grid grid-cols-5 gap-8">
                {categoryData.map((category) => {
                    const sortedChildren = category.children 
                        ? [...category.children].sort((a, b) => a.name.localeCompare(b.name))
                        : [];

                    return (
                        <div key={category.id} className="flex flex-col space-y-4">
                            <Link href={`/tienda?categories=${category.name}`} className="group">
                                <div className="relative aspect-square w-full overflow-hidden rounded-md bg-muted mb-3">
                                    {category.image ? (
                                        <Image 
                                            src={category.image} 
                                            alt={category.name} 
                                            fill 
                                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-muted">
                                            <span className="text-muted-foreground">No image</span>
                                        </div>
                                    )}
                                </div>
                                <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                                    {category.name}
                                </h3>
                            </Link>
                            <ul className="flex flex-col space-y-2">
                                {sortedChildren.map((child) => (
                                    <li key={child.id}>
                                        <Link 
                                            href={`/tienda?categories=${category.name},${child.name}`}
                                            className="text-sm text-muted-foreground hover:text-primary transition-colors block py-0.5"
                                        >
                                            {child.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    );
                })}
            </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
