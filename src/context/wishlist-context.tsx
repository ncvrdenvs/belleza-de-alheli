'use client';

import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import type { Product } from '@/types';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/firebase';

interface WishlistContextType {
  wishlistItems: Product[];
  addToWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
  isWishlisted: (productId: string) => boolean;
  wishlistCount: number;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const getInitialWishlist = (): Product[] => {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const item = window.localStorage.getItem('wishlist');
    return item ? JSON.parse(item) : [];
  } catch (error) {
    console.error('Error reading wishlist from localStorage', error);
    return [];
  }
};

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    setIsMounted(true);
    setWishlistItems(getInitialWishlist());
  }, []);

  useEffect(() => {
    if (isMounted) {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('wishlist', JSON.stringify(wishlistItems));
        }
      } catch (error) {
        console.error('Error saving wishlist to localStorage', error);
      }
    }
  }, [wishlistItems, isMounted]);

  useEffect(() => {
    if (!isUserLoading && !user) {
      clearWishlist();
    }
  }, [user, isUserLoading]);

  const addToWishlist = (product: Product) => {
    setWishlistItems((prevItems) => {
      const isAlreadyInWishlist = prevItems.some((item) => item.id === product.id);
      if (isAlreadyInWishlist) {
        toast({
          title: 'Ya en Favoritos',
          description: `"${product.name}" ya está en tu lista de deseos.`,
        });
        return prevItems;
      }
      toast({
        title: 'Añadido a Favoritos',
        description: `"${product.name}" se ha añadido a tu lista de deseos.`,
      });
      return [...prevItems, product];
    });
  };

  const removeFromWishlist = (productId: string) => {
    setWishlistItems((prevItems) => {
      const itemToRemove = prevItems.find((item) => item.id === productId);
      const newItems = prevItems.filter((item) => item.id !== productId);
      if (itemToRemove) {
        toast({
          title: 'Eliminado de Favoritos',
          description: `"${itemToRemove.name}" se ha eliminado de tu lista de deseos.`,
        });
      }
      return newItems;
    });
  };

  const clearWishlist = () => {
    setWishlistItems([]);
  };

  const isWishlisted = (productId: string) => {
    return wishlistItems.some((item) => item.id === productId);
  };

  const wishlistCount = useMemo(() => {
    if (!isMounted) return 0;
    return wishlistItems.length;
  }, [wishlistItems, isMounted]);

  const value = {
    wishlistItems,
    addToWishlist,
    removeFromWishlist,
    clearWishlist,
    isWishlisted,
    wishlistCount,
  };

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist debe ser usado dentro de un WishlistProvider');
  }
  return context;
}
