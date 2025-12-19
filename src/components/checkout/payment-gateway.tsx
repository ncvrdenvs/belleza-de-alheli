'use client';

import React, { useState, useEffect } from 'react';
import { initMercadoPago, Wallet } from '@mercadopago/sdk-react';
import { useCart } from '@/context/cart-context';
import { Loader2 } from 'lucide-react';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { useShipping } from '@/hooks/useShipping';

const publicKey = process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY;

if (publicKey) {
  initMercadoPago(publicKey, {
    locale: 'es-CL',
  });
}

interface PaymentGatewayProps {
  onPaymentSuccess?: (paymentData: any) => void;
}

export function PaymentGateway({ onPaymentSuccess }: PaymentGatewayProps) {
  const { cartItems, subtotal } = useCart();
  const { user } = useUser();
  const firestore = useFirestore();
  const [preferenceId, setPreferenceId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ✅ USAR HOOK COMPARTIDO en el nivel del componente
  const shippingInfo = useShipping(subtotal);
  const { finalShippingCost, total: totalWithShipping } = shippingInfo;

  const effectRan = React.useRef(false);

  useEffect(() => {
    if (!publicKey) {
      setError('La clave pública de Mercado Pago no está configurada. Por favor, revisa tus variables de entorno.');
      setIsLoading(false);
      return;
    }

    if (cartItems.length === 0) {
      setIsLoading(false);
      return;
    }

    const createOrderAndPreference = async () => {
      setIsLoading(true);
      setError(null);
      try {
        if (!firestore) throw new Error('Firestore no está inicializado');

        // ✅ USAR valores del hook (ya calculados arriba)

        // 1. Generar ID del pedido
        const orderId = doc(collection(firestore, 'orders')).id;

        // 2. Guardar pedido pendiente en Firestore ANTES de ir a Mercado Pago
        if (!user || !firestore) {
          throw new Error('Usuario no autenticado o Firestore no disponible');
        }

        try {
          const userDoc = await getDoc(doc(firestore, 'users', user.uid));
          const userData = userDoc.data();

          const pendingOrder = {
            id: orderId,
            status: 'pendiente', // ← Estado pendiente hasta que se confirme el pago

            // Cliente
            customerId: user.uid,
            customerName: user.displayName || userData?.name || 'Cliente',
            customerEmail: user.email || userData?.email || '',
            customerPhone: userData?.phone || '',

            // Económico
            subtotal: subtotal,
            shippingCost: finalShippingCost,
            total: totalWithShipping,
            paymentMethod: 'mercado_pago',

            // Envío
            shippingAddress: {
              street: userData?.address || userData?.street || 'No especificada',
              city: userData?.city || 'No especificada',
              state: userData?.region || 'No especificada',
              zipCode: userData?.postalCode || '',
            },

            // Items - Guardar también como array en el documento principal
            items: cartItems.map(item => ({
              id: item.productId || item.variantId,
              productId: item.productId || item.variantId,
              variantId: item.variantId,
              title: item.name,
              name: item.name,
              quantity: item.quantity,
              price: item.price,
              image: item.image || '',
              variant: '',
            })),

            // Timestamps
            createdAt: new Date().toISOString(),
            date: new Date().toISOString(),
          };

          // Guardar el pedido pendiente
          await setDoc(doc(firestore, 'users', user.uid, 'orders', orderId), pendingOrder);

          // Guardar items en subcolección
          for (const item of cartItems) {
            const itemRef = doc(collection(firestore, 'users', user.uid, 'orders', orderId, 'items'));
            await setDoc(itemRef, {
              id: itemRef.id,
              productId: item.productId || item.variantId,
              variantId: item.variantId,
              title: item.name,
              name: item.name,
              quantity: item.quantity,
              price: item.price,
              image: item.image || '',
              variant: '', // CartItem no tiene variant, usar string vacío
            });
          }
        } catch (error) {
          console.error('❌ Error al guardar pedido pendiente:', error);
          throw new Error('No se pudo crear el pedido. Por favor, intenta nuevamente.');
        }

        // 3. Crear Preferencia de Mercado Pago
        const items = cartItems.map(item => ({
          id: item.variantId,
          title: item.name,
          quantity: item.quantity,
          unit_price: item.price,
          currency_id: 'CLP',
        }));

        // Agregar envío como item si no es gratuito
        if (finalShippingCost > 0) {
          items.push({
            id: 'shipping',
            title: 'Costo de Envío',
            quantity: 1,
            unit_price: finalShippingCost,
            currency_id: 'CLP',
          });
        }

        const response = await fetch('/api/mercadopago/preference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items,
            payer: { email: user?.email, name: user?.displayName },
            orderId: orderId,
            origin: window.location.origin,
          }),
        });

        const data = await response.json();

        if (data.id) {
          setPreferenceId(data.id);
        } else {
          setError(data.error || 'Error obteniendo el ID de pago desde el servidor.');
        }
      } catch (err: any) {
        console.error(err);
        setError('Error de conexión al crear la preferencia de pago.');
      } finally {
        setIsLoading(false);
      }
    };

    if (cartItems.length > 0 && !preferenceId && firestore && !effectRan.current) {
      effectRan.current = true;
      createOrderAndPreference();
    }
  }, [cartItems, preferenceId, user, firestore, subtotal, finalShippingCost, totalWithShipping]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="mr-2 h-8 w-8 animate-spin" />
        <span>Cargando pasarela de pago...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="mb-4 text-destructive">{error}</p>
        <Button onClick={() => window.location.reload()}>Reintentar</Button>
      </div>
    );
  }

  if (preferenceId) {
    return (
      <div className="w-full">
        <Wallet
          initialization={{ preferenceId: preferenceId }}
          customization={{ texts: { valueProp: 'smart_option' } }}
          onError={error => {
            setError('Error al cargar Mercado Pago. Por favor, recarga la página.');
          }}

        />
      </div>
    );
  }

  return <p className="p-8 text-center text-muted-foreground">Iniciando proceso de pago...</p>;
}
