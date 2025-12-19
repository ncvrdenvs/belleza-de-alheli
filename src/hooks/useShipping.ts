'use client';

import { useMemo } from 'react';
import { useDoc, useMemoFirebase, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { SiteConfig } from '@/types';

/**
 * Hook compartido para calcular costos de envío
 * Centraliza la lógica de envío que antes estaba duplicada
 * en payment-gateway.tsx y finalizar-compra/page.tsx
 */
export function useShipping(subtotal: number) {
    const firestore = useFirestore();
    
    // Obtener configuración del sitio
    const configDocRef = useMemoFirebase(
        () => firestore ? doc(firestore, 'site_config', 'main') : null,
        [firestore]
    );
    const { data: siteConfig, isLoading: isLoadingConfig } = useDoc<SiteConfig>(configDocRef);
    
    
    // ⚠️ Valores por defecto solo como FALLBACK si no hay configuración
    const DEFAULT_FREE_SHIPPING_THRESHOLD = 20000; // $20.000 CLP
    const DEFAULT_SHIPPING_COST = 5500; // $5.500 CLP
    
    // Calcular valores de envío usando la configuración de Firestore
    const result = useMemo(() => {
        // ✅ Leer valores de la configuración de Firestore
        const shippingCost = siteConfig?.shippingCost ?? DEFAULT_SHIPPING_COST;
        const freeShippingThreshold = siteConfig?.freeShippingThreshold ?? DEFAULT_FREE_SHIPPING_THRESHOLD;
        
        const isFreeShipping = subtotal >= freeShippingThreshold;
        const finalShippingCost = isFreeShipping ? 0 : shippingCost;
        const total = subtotal + finalShippingCost;
        
        return {
            shippingCost,
            freeShippingThreshold,
            isFreeShipping,
            finalShippingCost,
            total,
            isLoading: isLoadingConfig
        };
    }, [subtotal, siteConfig, isLoadingConfig]);
    
    return result;
}
