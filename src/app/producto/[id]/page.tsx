'use client';

import { useState, useEffect } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { formatCurrency, getStarRating } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ShoppingBag, Star, ShieldCheck, Truck, ThumbsUp, MapPin, Package, Heart, Share2, Minus, Plus, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AddToCartButton } from '@/components/common/cart/add-to-cart-button';
import { Separator } from '@/components/ui/separator';
import { useDoc, useFirestore, useMemoFirebase, useUser,  } from '@/firebase';
import { Product, type Order } from '@/types';
import { doc, getDoc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from '@/components/ui/empty';
import { useNotification } from '@/context/notification-context';
import { useWishlist } from '@/context/wishlist-context';
import { useCart } from '@/context/cart-context';

export default function ProductDetailPage() {
  const { id } = useParams() as { id: string };
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const { showNotification } = useNotification();
  const { addToCart, clearCart } = useCart();
  const { isWishlisted, addToWishlist, removeFromWishlist } = useWishlist();

  const productDocRef = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'products', id);
  }, [firestore, id]);

  const { data: product, isLoading: isProductLoading } = useDoc<Product>(productDocRef);
  
  const [quantity, setQuantity] = useState(1);
  const [isCheckingUser, setIsCheckingUser] = useState(false);
  
  const isLoading = isProductLoading || isUserLoading;

  const hasSale = product && !!product.salePrice && product.salePrice > 0 && product.salePrice < product.value;

  const handleBuyNow = async () => {
    setIsCheckingUser(true);
    
    if (!user) {
        router.push('/iniciar-sesion?redirect=' + encodeURIComponent(window.location.pathname));
        return;
    }

    try {
        if (!product || !firestore) {
            showNotification({ type: 'error', title: 'Error', message: 'Producto no disponible.' });
            return;
        }

        addToCart({
            productId: product.id,
            variantId: product.id,
            quantity: quantity,
            name: product.name,
            price: hasSale ? product.salePrice! : product.value,
            image: product.imagePreview || '',
            stock: product.stock,
        }, false); 

        router.push('/finalizar-compra');

    } catch (error) {
        console.error("Error en proceso de compra:", error);
         showNotification({ type: 'error', title: 'Error', message: 'Ocurrió un error al procesar la solicitud.' });
    } finally {
        setIsCheckingUser(false);
    }
  };


  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full" />
          <div className="space-y-6">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </div>
    );
  }


  if (!product || !product.enabled) {
    return (
      <div className="container mx-auto flex h-[60vh] items-center justify-center">
        <Empty title="Producto no encontrado" description="Este producto no existe o no está disponible en este momento." />
      </div>
    );
  }

  const isProductWishlisted = isWishlisted(product.id);
  
  const handleWishlistToggle = () => {
    if (isProductWishlisted) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };
  
  const handleQuantityChange = (amount: number) => {
    setQuantity(prev => Math.max(1, Math.min(prev + amount, product.stock)));
  }

  const mainImage = product.imagePreview;

  return (
    <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-4">
          <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
            {mainImage ? (
              <Image
                src={mainImage}
                alt={product.name}
                width={800}
                height={800}
                className="h-full w-full object-cover object-center"
                priority
              />
            ) : (
                <div className="flex h-full w-full items-center justify-center">
                    <Package className="h-24 w-24 text-muted-foreground/30" />
                </div>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex items-center">
            {product.rating && product.rating > 0 && product.reviewCount && product.reviewCount > 0 && (
            <>
                <div className="flex items-center">
                  {getStarRating(product.rating).map((star, i) => (
                    <div key={i}>{star}</div>
                  ))}
                </div>
                <p className="ml-3 text-sm text-muted-foreground">
                  {product.rating} ({product.reviewCount} reseñas)
                </p>
            </>
            )}
             <p className="ml-3 text-sm text-muted-foreground">Modelo: {product.model}</p>
          </div>

          <div className="mt-6">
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
          </div>
          
          <Separator className="my-8" />
          
           {/* New sections from image */}
          <div className="space-y-4 text-sm">

             <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Envío a</span>
                <span className="flex items-center gap-1 font-semibold"><MapPin className="h-4 w-4" /> Chile</span>
            </div>
            
            <div className="rounded-lg border bg-muted/50 p-4 space-y-4">
                <div className="flex items-center gap-3">
                    <ThumbsUp className="h-5 w-5 text-yellow-500" />
                    <span className="font-bold">Compromiso de la Tienda</span>
                </div>

                <div className="flex items-start gap-3">
                    <Truck className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="font-semibold">Envío gratis</p>
                        <p className="text-muted-foreground">Los envíos son los días viernes</p>
                    </div>
                </div>

                <div className="flex items-start gap-3">
                    <Package className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                     <div>
                        <p className="font-semibold">Política de devoluciones y reembolsos</p>
                        <p className="text-muted-foreground text-xs">Devoluciones fáciles en 30 días.</p>
                    </div>
                </div>

                <div className="flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                     <div>
                        <p className="font-semibold">Seguridad &amp; Privacidad</p>
                        <p className="text-muted-foreground text-xs">Pagos seguros. No compartiremos tus datos.</p>
                    </div>
                </div>
            </div>
          </div>
          
          <Separator className="my-8" />


          <div className="mt-auto">
            
            {/* Quantity Selector */}
            {product.stock > 0 && (
              <div>
                <p className="font-medium mb-2">Cantidad</p>
                <div className="flex items-center gap-4">
                    <div className="flex items-center border rounded-md">
                        <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1}>
                            <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-10 text-center font-semibold">{quantity}</span>
                        <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(1)} disabled={quantity >= product.stock}>
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">{product.stock} disponibles</p>
                </div>
              </div>
            )}
             {product.stock === 0 && (
                <p className="text-destructive font-bold text-center mb-4">¡Agotado!</p>
            )}

            <div className="mt-6 grid grid-cols-1 gap-4">
               <Button 
                size="lg" 
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold h-12 text-base" 
                disabled={product.stock === 0 || isCheckingUser}
                onClick={handleBuyNow}
               >
                  {isCheckingUser ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (product.stock > 0 ? 'Comprar' : 'Agotado')}
                </Button>
              <AddToCartButton
                product={{...product, variants: []}}
                variantId={product.id}
                quantity={quantity}
                asChild
              >
                <Button size="lg" variant="outline" className="w-full h-12 text-base" disabled={product.stock === 0}>
                  {product.stock > 0 ? 'Agregar al carrito' : 'Agotado'}
                </Button>
              </AddToCartButton>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
                <Button variant="ghost" className="bg-muted/50">
                    <Share2 className="mr-2 h-4 w-4" />
                    Compartir
                </Button>
                <Button 
                    variant="ghost" 
                    className="bg-muted/50"
                    onClick={handleWishlistToggle}
                >
                    <Heart className={cn("mr-2 h-4 w-4", isProductWishlisted && "fill-destructive text-destructive")} />
                    {isProductWishlisted ? 'En favoritos' : 'Favorito'}
                </Button>
            </div>
          </div>

        </div>
      </div>

       <div className="mt-16">
            <h2 className="font-headline text-2xl font-bold mb-6">Descripción del Producto</h2>
             <div className="prose prose-sm max-w-none text-muted-foreground">
                <p>{product.description}</p>
            </div>
        </div>
    </div>
  );
}