
'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ProductData } from '@/types';
import { Button } from '@/components/ui/button';
import { formatCurrency, getStarRating } from '@/lib/utils';
import { ShoppingBag, Package, Heart } from 'lucide-react';
import { AddToCartButton } from '@/components/common/cart/add-to-cart-button';
import { useWishlist } from '@/context/wishlist-context';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ProductListItemProps {
  product: ProductData;
}

export function ProductListItem({ product }: ProductListItemProps) {
  const hasSale = product.salePrice && product.salePrice > 0 && product.salePrice < product.value;
  const { isWishlisted, addToWishlist, removeFromWishlist } = useWishlist();
  const isProductWishlisted = isWishlisted(product.id);
  const isOutOfStock = product.stock === 0;

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isProductWishlisted) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  return (
    <div className="group relative flex gap-6 items-center border p-4 rounded-lg">
      <div className="relative aspect-square w-32 overflow-hidden rounded-md bg-muted flex-shrink-0">
         <Link href={`/producto/${product.id}`}>
            {product.imagePreview ? (
            <Image
                src={product.imagePreview}
                alt={product.name}
                fill
                sizes="128px"
                className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
            />
            ) : (
            <div className="flex h-full w-full items-center justify-center">
                <Package className="h-12 w-12 text-muted-foreground/30" />
            </div>
            )}
        </Link>
      </div>
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <h3 className="text-sm text-muted-foreground">{product.category1 || 'Categoría'}</h3>
          <h4 className="mt-1 font-semibold text-lg text-foreground">
            <Link href={`/producto/${product.id}`}>
              {product.name}
            </Link>
          </h4>
          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{product.description}</p>
        </div>
        <div className="mt-4 flex items-center justify-between">
            <div className="flex items-baseline gap-2">
                <p className={`text-lg font-bold ${hasSale ? 'text-primary' : 'text-foreground'}`}>
                {formatCurrency(hasSale ? product.salePrice : product.value)}
                </p>
                {hasSale && (
                <p className="text-sm text-muted-foreground line-through">
                    {formatCurrency(product.value)}
                </p>
                )}
            </div>
            <div className="flex items-center gap-2">
                 <AddToCartButton
                    product={product}
                    variantId={product.id}
                    asChild
                    >
                    <Button size="sm" disabled={isOutOfStock}>
                        <ShoppingBag className="mr-2 h-4 w-4" />
                        {isOutOfStock ? 'Agotado' : 'Añadir al Carrito'}
                    </Button>
                </AddToCartButton> 
                 <TooltipProvider>
                    <Tooltip>
                    <TooltipTrigger asChild>
                        <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-9 w-9"
                        onClick={handleWishlistToggle}
                        >
                        <Heart className={cn("h-4 w-4", isProductWishlisted && "fill-destructive text-destructive")} />
                        <span className="sr-only">Lista de Deseos</span>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{isProductWishlisted ? 'Quitar de la lista de deseos' : 'Añadir a la lista de deseos'}</p>
                    </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
        </div>
      </div>
    </div>
  );
}
