
'use client';

import { useMemo, useState, useEffect } from 'react';
import { ProductCard } from '@/components/products/product-card';
import { FilterSidebar } from '@/components/pages/shop/filter-sidebar';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { LayoutGrid, List, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product, Brand, Promotion } from '@/types';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from '@/components/ui/empty';
import { ProductListItem } from '@/components/products/product-list-item';
import { cn } from '@/lib/utils';
import React, { Suspense } from 'react';

const ITEMS_PER_PAGE = 6;

function ShopPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const searchQuery = searchParams.get('q') || '';
  const selectedCategories = useMemo(() => searchParams.get('categories')?.split(',') || [], [searchParams]);
  const priceRange: [number, number] = [
    Number(searchParams.get('minPrice') || 0),
    Number(searchParams.get('maxPrice') || 100000)
  ];
  const selectedStatuses = useMemo(() => searchParams.get('status')?.split(',') || [], [searchParams]);
  const selectedColors = useMemo(() => searchParams.get('colors')?.split(',') || [], [searchParams]);
  const selectedBrands = useMemo(() => searchParams.get('brands')?.split(',') || [], [searchParams]);
  const selectedAgeGroups = useMemo(() => searchParams.get('ageGroups')?.split(',') || [], [searchParams]);
  const productIds = useMemo(() => searchParams.get('productIds')?.split(',') || [], [searchParams]);
  const sortBy = searchParams.get('sortBy') || 'featured';
  const currentPage = Number(searchParams.get('page') || '1');

  const productsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'products'), where('enabled', '==', true));
  }, [firestore]);
  const { data: products, isLoading: isLoadingProducts } = useCollection<Product>(productsRef);

  const brandsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'brands'), where('estado', '==', 'Activo'));
  }, [firestore]);
  const { data: brands, isLoading: isLoadingBrands } = useCollection<Brand>(brandsRef);

  const activePromotionsRef = useMemoFirebase(() => {
      if(!firestore) return null;
      return query(collection(firestore, 'promotions'), where('status', '==', 'active'));
  }, [firestore]);
  const { data: activePromotions, isLoading: isLoadingPromotions } = useCollection<Promotion>(activePromotionsRef);

  const createQueryString = (paramsToUpdate: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(paramsToUpdate)) {
      if (value === undefined || value === '') {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    }
    return params.toString();
  };
  
  const handleSortChange = (value: string) => {
    router.push(`${pathname}?${createQueryString({ sortBy: value, page: '1' })}`, { scroll: false });
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
       router.push(`${pathname}?${createQueryString({ page: String(page) })}`, { scroll: false });
    }
  };

  const productsOnSaleIds = useMemo(() => {
    if (!activePromotions) return new Set<string>();
    const now = new Date();
    const ids = new Set<string>();
    activePromotions.forEach(promo => {
        const endDate = promo.endDate?.toDate();
        if (!endDate || endDate > now) {
            (promo.productIds || []).forEach(id => ids.add(id));
        }
    });
    return ids;
  }, [activePromotions]);

  const filteredAndSortedProducts = useMemo(() => {
    if (!products) return [];

    let filtered: Product[] = [...products].filter(p => p.value > 0);

    if (priceRange[0] > 0 || priceRange[1] < 100000) {
      filtered = filtered.filter(p => {
        const price = p.salePrice || p.value;
        return price >= priceRange[0] && price <= priceRange[1];
      });
    }

    if (productIds.length > 0 && productIds[0] !== '') {
        const idSet = new Set(productIds);
        filtered = filtered.filter(p => idSet.has(p.id));
    }

    if (searchQuery) {
      const lowercasedQuery = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(lowercasedQuery) ||
        (p.description && p.description.toLowerCase().includes(lowercasedQuery)) ||
        p.model.toLowerCase().includes(lowercasedQuery)
      );
    }
    
    if (selectedCategories.length > 0 && selectedCategories[0] !== '') {
      filtered = filtered.filter(p => {
        const productCategories = [p.category1, p.category2].filter(Boolean);
        return selectedCategories.every(sc => productCategories.includes(sc));
      });
    }

    if (selectedBrands.length > 0 && selectedBrands[0] !== '') {
        filtered = filtered.filter(p => p.brandName && selectedBrands.includes(p.brandName));
    }

    if (selectedAgeGroups.length > 0 && selectedAgeGroups[0] !== '') {
        filtered = filtered.filter(p => {
             // If the product is for "Todos", it matches any age filter
             if (p.ageGroup === 'Todos') return true;
             // If "Todos" is selected in the filter, show everything (or just 'Todos' items? usage usually implies "Show me items for X". If I select "Adults", I want "Adults" + "Everyone". If I select "Todos"... well usually that implies clearing the filter, but here it's an attribute).
             // Let's stick to the plan: "If product's age group is 'Todos', it is included regardless of which specific age filter is active."
             return p.ageGroup && selectedAgeGroups.includes(p.ageGroup);
        });
    }
    
    if (selectedStatuses.length > 0 && selectedStatuses[0] !== '') {
        const threeWeeksAgo = new Date();
        threeWeeksAgo.setDate(threeWeeksAgo.getDate() - 21);

        filtered = filtered.filter(p => {
            const isOnSale = (p.salePrice && p.salePrice > 0 && p.salePrice < p.value) || productsOnSaleIds.has(p.id);
            if (!p.createdAt) return false;
            
            const createdAtDate = typeof p.createdAt.toDate === 'function' ? p.createdAt.toDate() : new Date(p.createdAt as any);
            const isNew = createdAtDate > threeWeeksAgo;

            if (selectedStatuses.includes('sale') && selectedStatuses.includes('new')) {
                return isOnSale || isNew;
            }
            if (selectedStatuses.includes('sale')) {
                return isOnSale;
            }
            if (selectedStatuses.includes('new')) {
                return isNew;
            }
            return true;
        });
    }
    
    switch (sortBy) {
      case 'price-asc':
        filtered.sort((a, b) => (a.salePrice || a.value) - (b.salePrice || b.value));
        break;
      case 'price-desc':
        filtered.sort((a, b) => (b.salePrice || b.value) - (a.salePrice || a.value));
        break;
      case 'featured':
      default:
         filtered.sort((a, b) => {
            const dateA = a.createdAt ? (typeof a.createdAt.toDate === 'function' ? a.createdAt.toDate() : new Date(a.createdAt as any)) : new Date(0);
            const dateB = b.createdAt ? (typeof b.createdAt.toDate === 'function' ? b.createdAt.toDate() : new Date(b.createdAt as any)) : new Date(0);
            return dateB.getTime() - dateA.getTime();
         });
        break;
    }

    return filtered;
  }, [products, searchQuery, selectedCategories, sortBy, selectedStatuses, productIds, productsOnSaleIds, priceRange, selectedAgeGroups, selectedBrands]);

  const totalPages = Math.ceil(filteredAndSortedProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredAndSortedProducts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const isLoading = isLoadingProducts || isLoadingBrands || isLoadingPromotions;

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <h1 className="font-headline text-4xl font-bold tracking-tight">Nuestra Colección</h1>
        <p className="mt-2 max-w-2xl mx-auto text-lg text-muted-foreground">
          Explora nuestra selección de maquillaje de alta calidad, diseñado para inspirar creatividad.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        <aside className="lg:col-span-1">
          <FilterSidebar
            brands={brands || []}
          />
        </aside>

        <main className="lg:col-span-3">
          <div className="flex flex-col sm:flex-row items-center justify-between rounded-lg border bg-card p-4 mb-6 gap-4">
            <p className="text-sm text-muted-foreground">
              Mostrando {paginatedProducts.length} de {filteredAndSortedProducts.length} productos
            </p>
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <Select value={sortBy} onValueChange={handleSortChange}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Destacados</SelectItem>
                  <SelectItem value="price-asc">Precio: Bajo a Alto</SelectItem>
                  <SelectItem value="price-desc">Precio: Alto a Bajo</SelectItem>
                </SelectContent>
              </Select>
              <div className="hidden md:flex">
                 <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="icon" onClick={() => setViewMode('grid')}><LayoutGrid className="h-5 w-5"/></Button>
                 <Button variant={viewMode === 'list' ? 'secondary' : 'ghost'} size="icon" onClick={() => setViewMode('list')}><List className="h-5 w-5"/></Button>
              </div>
            </div>
          </div>

          {isLoading ? (
             <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 xl:gap-x-8">
                {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="space-y-4">
                        <Skeleton className="aspect-[4/5] w-full" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-1/3" />
                    </div>
                ))}
            </div>
          ) : paginatedProducts.length > 0 ? (
              <div className={cn(
                "grid gap-x-6 gap-y-10",
                viewMode === 'grid' 
                    ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" 
                    : "grid-cols-1"
              )}>
                {paginatedProducts.map((product) => (
                  viewMode === 'grid' 
                    ? <ProductCard key={product.id} product={product} />
                    : <ProductListItem key={product.id} product={product} />
                ))}
              </div>
          ) : (
             <Empty 
                title="No se encontraron productos"
                description="Intenta ajustar tus filtros de búsqueda o revisa más tarde."
              />
          )}


          {totalPages > 0 && (
            <Pagination className="mt-12">
              <PaginationContent>
                <PaginationItem>
                  <Button
                    variant="ghost"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                </PaginationItem>
                <PaginationItem>
                  <span className="text-sm font-medium">
                    Página {currentPage} de {totalPages}
                  </span>
                </PaginationItem>
                 <PaginationItem>
                   <Button
                    variant="ghost"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </main>
      </div>
    </div>
  );
}

export default function ShopPage() {
    return (
        <Suspense fallback={<div>Cargando...</div>}>
            <ShopPageContent />
        </Suspense>
    )
}
