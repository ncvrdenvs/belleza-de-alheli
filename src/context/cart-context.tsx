
"use client";

import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import type { CartItem } from '@/types';
import { useToast } from "@/components/ui/use-toast";
import { useUser } from '@/firebase';

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: CartItem, openCart?: boolean) => void;
  removeFromCart: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const getInitialCart = (): CartItem[] => {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const item = window.localStorage.getItem('cart');
    return item ? JSON.parse(item) : [];
  } catch (error) {
    console.error("Error reading cart from localStorage", error);
    return [];
  }
};


export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();

   useEffect(() => {
    setIsMounted(true);
    setCartItems(getInitialCart());
  }, []);

  useEffect(() => {
    if (isMounted) {
        try {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('cart', JSON.stringify(cartItems));
        }
        } catch (error) {
        console.error("Error saving cart to localStorage", error);
        }
    }
  }, [cartItems, isMounted]);

  const addToCart = (newItem: CartItem, openCart = true) => {
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.variantId === newItem.variantId);
      const stock = newItem.stock ?? Infinity;

      if (existingItem) {
        const newQuantity = existingItem.quantity + newItem.quantity;
        if (newQuantity > stock) {
           toast({
            title: "Stock insuficiente",
            description: `No puedes añadir más unidades de ${existingItem.name}. Solo quedan ${stock} disponibles.`,
            variant: "destructive",
          });
          return prevItems;
        }
        toast({
            title: "Producto ya en el carrito",
            description: `Se ha actualizado la cantidad de "${existingItem.name}".`,
        });
        return prevItems.map(item =>
          item.variantId === newItem.variantId
            ? { ...item, quantity: newQuantity, stock: newItem.stock } 
            : item
        );
      }

      if (newItem.quantity > stock) {
         toast({
            title: "Stock insuficiente",
            description: `No puedes añadir ${newItem.quantity} unidades de ${newItem.name}. Solo quedan ${stock} disponibles.`,
            variant: "destructive",
          });
        return prevItems;
      }
      toast({
        title: "Producto añadido",
        description: `"${newItem.name}" se ha añadido a tu carrito.`,
      });
      return [...prevItems, newItem];
    });
    if(openCart) setIsCartOpen(true);
  };

  const removeFromCart = (variantId: string) => {
    setCartItems(prevItems => prevItems.filter(item => item.variantId !== variantId));
  };
  
  const clearCart = () => {
    setCartItems([]);
  }

  const updateQuantity = (variantId: string, quantity: number) => {
    const item = cartItems.find(item => item.variantId === variantId);
    if (!item) return;

    if (quantity <= 0) {
      removeFromCart(variantId);
      return;
    }
    
    if (quantity > (item.stock ?? Infinity)) {
      toast({
        title: "Límite de stock alcanzado",
        description: `Solo puedes seleccionar hasta ${item.stock} unidades de ${item.name}.`,
        variant: "destructive",
      });
      return;
    }

    setCartItems(prevItems =>
      prevItems.map(i =>
        i.variantId === variantId ? { ...i, quantity } : i
      )
    );
  };

  const cartCount = useMemo(() => {
    if (!isMounted) return 0;
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems, isMounted]);

  const subtotal = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cartItems]);


  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartCount,
    subtotal,
    isCartOpen,
    setIsCartOpen,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart debe ser usado dentro de un CartProvider');
  }
  return context;
}
