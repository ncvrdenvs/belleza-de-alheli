
"use client";

import { useCart } from "@/context/cart-context";
import type { ProductData } from "@/types";
import { Slot } from "@radix-ui/react-slot"

interface AddToCartButtonProps {
  product: ProductData;
  variantId: string;
  quantity?: number;
  children: React.ReactNode;
  asChild?: boolean;
}

export function AddToCartButton({
  product,
  variantId,
  quantity = 1,
  children,
  asChild = false,
}: AddToCartButtonProps) {
  const { addToCart } = useCart();
  const Comp = asChild ? Slot : 'button';

  const handleAddToCart = () => {
    // With variants removed for simplicity, we use the product's main properties.
    addToCart({
      productId: product.id,
      variantId: variantId, // Can be the same as product.id if no variants
      quantity: quantity,
      name: product.name,
      price: product.salePrice || product.value, // Use salePrice if available
      image: product.imagePreview || '', // Use imagePreview
      stock: product.stock,
    });
  };

  return <Comp onClick={handleAddToCart}>{children}</Comp>;
}
