
'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { formatCurrency, getStarRating } from '@/lib/utils';
import { ShoppingBag, Heart, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { AddToCartButton } from '@/components/common/cart/add-to-cart-button';
import { cn } from '@/lib/utils';
import { useWishlist } from '@/context/wishlist-context';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isWishlisted, addToWishlist, removeFromWishlist } = useWishlist();
  const hasSale = !!product.salePrice && product.salePrice > 0 && product.salePrice < product.value;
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

  const getCreatedAtDate = () => {
    if (!product.createdAt) return null;
    if (typeof product.createdAt.toDate === 'function') {
      return product.createdAt.toDate();
    }
    return new Date(product.createdAt as any);
  };

  const createdAtDate = getCreatedAtDate();
  const isNew = createdAtDate && (new Date().getTime() - createdAtDate.getTime() < 3 * 24 * 60 * 60 * 1000);


  return (
      <div className="group relative flex flex-col">
        <Link href={`/producto/${product.id}`} className="block">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-muted">
            {product.imagePreview ? (
              <Image
                src={product.imagePreview}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                  <Package className="h-16 w-16 text-muted-foreground/30" />
              </div>
            )}
            <div className="absolute left-3 top-3">
              {isOutOfStock && <Badge variant="secondary">AGOTADO</Badge>}
            </div>
             <div className="absolute right-3 top-3">
              {hasSale && <Badge variant="destructive">OFERTA</Badge>}
              {isNew && !hasSale && <Badge variant="default">NUEVO</Badge>}
            </div>
          </div>
        </Link>
        <div className="mt-4 flex flex-1 flex-col justify-between">
          <div>
            <h3 className="text-sm text-muted-foreground">{product.category1 || 'Categoría'}</h3>
            <h4 className="mt-1 font-semibold text-foreground">
              <Link href={`/producto/${product.id}`}>
                {product.name}
              </Link>
            </h4>
            {(product.rating || 0) > 0 && (
              <div className="mt-1 flex items-center">
                {getStarRating(product.rating || 0).map((star, i) => <div key={i}>{star}</div>)}
              </div>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className={`text-lg font-bold ${hasSale ? 'text-primary' : 'text-foreground'}`}>
              {formatCurrency(hasSale ? product.salePrice! : product.value)}
            </p>
            {hasSale && (
              <p className="text-sm text-muted-foreground line-through">
                {formatCurrency(product.value)}
              </p>
            )}
          </div>
        </div>
         <div className="mt-4 flex items-center justify-center space-x-2">
           <AddToCartButton
            product={product}
            variantId={product.id}
            asChild
          >
            <Button variant="outline" size="icon" className="shadow-md z-10 w-full flex-1" disabled={isOutOfStock}>
              <ShoppingBag className="h-5 w-5 mr-2" />
              {isOutOfStock ? 'Agotado' : 'Añadir'}
            </Button>
          </AddToCartButton> 
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="shadow-md z-10"
                  onClick={handleWishlistToggle}
                >
                  <Heart className={cn("h-5 w-5", isProductWishlisted && "fill-destructive text-destructive")} />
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
  );
}
