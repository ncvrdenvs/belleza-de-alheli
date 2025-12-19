
"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import type { Brand } from "@/types";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { useState, useEffect, useCallback, useMemo } from "react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useDebounce } from "use-debounce";
import { mainCategories, ageGroups } from "@/lib/data/product-classification";


interface FilterSidebarProps {
  brands: Brand[];
}

export function FilterSidebar({ brands }: FilterSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
  
  const initialPriceRange: [number, number] = [
    Number(searchParams.get('minPrice') || 0),
    Number(searchParams.get('maxPrice') || 100000)
  ];
  const [livePriceRange, setLivePriceRange] = useState<[number, number]>(initialPriceRange);


  const createQueryString = useCallback((paramsToUpdate: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(paramsToUpdate).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    // always reset page on filter change
    params.set('page', '1');
    return params.toString();
  }, [searchParams]);

  const updateUrl = (params: Record<string, string | undefined>) => {
    router.push(`${pathname}?${createQueryString(params)}`, { scroll: false });
  };

  useEffect(() => {
    updateUrl({ q: debouncedSearchQuery || undefined });
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchQuery]);

   useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
    setLivePriceRange([
        Number(searchParams.get('minPrice') || 0),
        Number(searchParams.get('maxPrice') || 100000)
    ]);
  }, [searchParams]);


  const handleArrayFilterChange = (key: string, value: string, checked: boolean) => {
    const currentValues = searchParams.get(key)?.split(',') || [];
    const newValues = checked
      ? [...currentValues, value]
      : currentValues.filter(v => v !== value);
    updateUrl({ [key]: newValues.filter(Boolean).join(',') || undefined });
  };

  const handleSingleFilterChange = (key: string, value: string) => {
    // Para filtros de selección única (radio buttons)
    updateUrl({ [key]: value || undefined });
  };

  const handleSliderChange = (value: [number, number]) => {
     updateUrl({ minPrice: String(value[0]), maxPrice: String(value[1]) });
  };
  
  const selectedCategory = searchParams.get('categories') || '';
  const selectedBrands = searchParams.get('brands')?.split(',') || [];
  const selectedStatuses = searchParams.get('status')?.split(',') || [];
  const selectedAgeGroups = searchParams.get('ageGroups')?.split(',') || [];
  const priceRange: [number, number] = [Number(searchParams.get('minPrice') || 0), Number(searchParams.get('maxPrice') || 100000)];

  const areFiltersActive = useMemo(() => {
    return selectedCategory.length > 0 || selectedBrands.length > 0 || selectedStatuses.length > 0 || priceRange[0] > 0 || priceRange[1] < 100000 || (searchParams.get('q') || '').length > 0 || selectedAgeGroups.length > 0;
  }, [searchParams, selectedCategory, selectedBrands, selectedStatuses, priceRange, selectedAgeGroups]);


  const handleResetFilters = () => {
    router.push(pathname, { scroll: false });
  };
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <form onSubmit={(e) => e.preventDefault()} className="relative">
          <Input 
            placeholder="Buscar productos..." 
            className="pr-10" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Button variant="ghost" size="icon" type="submit" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8">
            <Search className="h-4 w-4" />
          </Button>
        </form>
         {areFiltersActive && (
          <Button variant="ghost" onClick={handleResetFilters} className="w-full justify-center text-primary hover:text-primary/90">
            <X className="mr-2 h-4 w-4" />
            Limpiar Filtros
          </Button>
        )}
      </div>

      <Accordion type="multiple" defaultValue={["status", "categories", "brands", "price", "ageGroups"]} className="w-full">
        <AccordionItem value="status">
          <AccordionTrigger className="font-headline text-lg">Estado</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="status-sale"
                  checked={selectedStatuses.includes('sale')}
                  onCheckedChange={(checked) => handleArrayFilterChange('status', 'sale', !!checked)}
                />
                <label
                  htmlFor="status-sale"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  En Oferta
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="status-new"
                  checked={selectedStatuses.includes('new')}
                  onCheckedChange={(checked) => handleArrayFilterChange('status', 'new', !!checked)}
                />
                <label
                  htmlFor="status-new"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Nuevos Lanzamientos
                </label>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
         <AccordionItem value="categories">
          <AccordionTrigger className="font-headline text-lg">Categorías</AccordionTrigger>
          <AccordionContent>
            <RadioGroup 
              value={selectedCategory} 
              onValueChange={(value) => handleSingleFilterChange('categories', value)}
              className="space-y-2"
            >
              {mainCategories.map((category) => (
                <div key={category} className="flex items-center space-x-2">
                  <RadioGroupItem 
                    id={`category-${category}`}
                    value={category}
                  />
                  <label
                    htmlFor={`category-${category}`}
                    className="text-sm font-medium leading-none cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {category}
                  </label>
                </div>
              ))}
            </RadioGroup>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="brands">
          <AccordionTrigger className="font-headline text-lg">Marcas</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {brands.map((brand) => (
                <div key={brand.id} className="flex items-center space-x-2">
                  <Checkbox 
                    id={`brand-${brand.id}`}
                    checked={selectedBrands.includes(brand.name)}
                    onCheckedChange={(checked) => handleArrayFilterChange('brands', brand.name, !!checked)}
                  />
                  <label
                    htmlFor={`brand-${brand.id}`}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {brand.name}
                  </label>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

         <AccordionItem value="ageGroups">
            <AccordionTrigger className="font-headline text-lg">Tipo de Edad</AccordionTrigger>
            <AccordionContent>
                <div className="space-y-2">
                {ageGroups.map((ageGroup) => (
                    <div key={ageGroup} className="flex items-center space-x-2">
                    <Checkbox 
                        id={`ageGroup-${ageGroup}`}
                        checked={selectedAgeGroups.includes(ageGroup)}
                        onCheckedChange={(checked) => handleArrayFilterChange('ageGroups', ageGroup, !!checked)}
                    />
                    <label
                        htmlFor={`ageGroup-${ageGroup}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                        {ageGroup}
                    </label>
                    </div>
                ))}
                </div>
            </AccordionContent>
        </AccordionItem>

        <AccordionItem value="price">
          <AccordionTrigger className="font-headline text-lg">Rango de Precios</AccordionTrigger>
          <AccordionContent>
            <div className="p-1">
              <Slider
                max={100000}
                step={1000}
                onValueChange={(value) => setLivePriceRange(value as [number, number])}
                onValueCommit={(value) => handleSliderChange(value as [number, number])}
                value={livePriceRange}
              />
              <div className="mt-4 flex justify-between text-sm text-muted-foreground">
                <span>{formatCurrency(livePriceRange[0])}</span>
                <span>{formatCurrency(livePriceRange[1])}</span>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
