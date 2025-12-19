
'use client';

import Image from 'next/image';
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AddToCartButton } from '@/components/common/cart/add-to-cart-button';
import { formatCurrency, getStarRating } from '@/lib/utils';
import type { Product } from '@/types';
import { ShoppingBag } from 'lucide-react';

interface ProductQuickViewProps {
  product: Product;
}

export function ProductQuickView({ product }: ProductQuickViewProps) {
  const image = product.imagePreview;
  const hasSale = product.salePrice && product.salePrice > 0 && product.salePrice < product.value;

  const currentVariant = {
      id: product.id,
      name: product.name,
      stock: product.stock,
      price: hasSale ? product.salePrice : product.value,
  }

  return (
    <DialogContent className="max-w-3xl">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="aspect-square relative w-full overflow-hidden rounded-lg bg-muted">
          {image && (
            <Image
              src={image}
              alt={product.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 90vw, 45vw"
            />
          )}
        </div>
        <div className="flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-headline text-3xl">{product.name}</DialogTitle>
          </DialogHeader>
          {product.rating && product.reviewCount && (
              <div className="my-4 flex items-center">
                <div className="flex items-center">
                {getStarRating(product.rating).map((star, i) => (
                    <div key={i}>{star}</div>
                ))}
                </div>
                <p className="ml-2 text-sm text-muted-foreground">
                {product.rating} ({product.reviewCount} reseñas)
                </p>
            </div>
          )}
          <div className="flex items-baseline gap-4">
            <span className={`text-3xl font-bold ${hasSale ? 'text-primary' : 'text-foreground'}`}>
              {formatCurrency(hasSale ? product.salePrice! : product.value)}
            </span>
            {hasSale && (
              <span className="text-xl font-medium text-muted-foreground line-through">
                {formatCurrency(product.value)}
              </span>
            )}
          </div>
          <p className="mt-4 text-muted-foreground line-clamp-3">{product.description}</p>
          
          <div className="mt-auto pt-6">
            <AddToCartButton
              product={product}
              variantId={currentVariant.id}
              asChild
            >
              <Button size="lg" className="w-full" disabled={currentVariant.stock === 0}>
                 {currentVariant.stock > 0 ? (
                  <>
                    <ShoppingBag className="mr-2 h-5 w-5" />
                    Añadir al Carrito
                  </>
                ) : (
                  'Agotado'
                )}
              </Button>
            </AddToCartButton>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}
