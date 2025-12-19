'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CheckCircle, Home } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/context/cart-context';
import { useUser } from '@/firebase'; // Import useUser

function SuccessContent() {
    const searchParams = useSearchParams();
    const [isConfirmed, setIsConfirmed] = React.useState(false);
    const [orderError, setOrderError] = React.useState<string | null>(null);
    const [isProcessing, setIsProcessing] = React.useState(false);
    const { user } = useUser();
    const { cartItems, subtotal, clearCart } = useCart();
    
    const paymentId = searchParams.get('payment_id');
    const status = searchParams.get('status');
    const orderId = searchParams.get('external_reference'); // ← MP devuelve esto automáticamente

    // 🔍 DEBUGGING: Ver todos los parámetros de la URL
    console.log('🔍 [SUCCESS PAGE] Parámetros de URL:', {
        paymentId,
        status,
        orderId,
        allParams: Object.fromEntries(searchParams.entries())
    });

    useEffect(() => {
        console.log('🔍 useEffect ejecutado:', {
            status,
            hasUser: !!user,
            paymentId,
            isConfirmed
        });

        const confirmOrder = async () => {
            // Solo procesar si: pago aprobado, hay usuario, hay paymentId y no se ha confirmado
            if ((status === 'approved' || status === 'success') && user && paymentId && !isConfirmed) {
                console.log('✅ Todas las condiciones cumplidas, confirmando pago...');
                setIsConfirmed(true); // Bloquear múltiples llamadas
                setIsProcessing(true);
                setOrderError(null);
                
                try {
                    console.log('📤 Enviando petición a /api/orders/confirm con datos:', {
                        paymentId,
                        userId: user.uid
                    });

                    const response = await fetch('/api/orders/confirm', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            paymentId,
                            userId: user.uid
                        })
                    });

                    console.log('📥 Respuesta recibida:', {
                        ok: response.ok,
                        status: response.status,
                        statusText: response.statusText
                    });

                    if (!response.ok) {
                        const errorText = await response.text();
                        console.error('❌ Error HTTP:', errorText);
                        throw new Error(`Error ${response.status}: ${errorText}`);
                    }

                    const result = await response.json();
                    console.log('📦 Resultado JSON:', result);
                    
                    if (!result.success) {
                        throw new Error(result.error || 'Error desconocido al procesar el pedido');
                    }

                    // ✅ Limpiar carrito solo si todo fue exitoso
                    console.log('🧹 Limpiando carrito...');
                    clearCart();
                    console.log('✅ Pago confirmado exitosamente:', result);
                    
                } catch (error: any) {
                    console.error("❌ Error al confirmar pago:", error);
                    setOrderError(error.message || 'Error al procesar el pedido');
                    setIsConfirmed(false); // Permitir reintentar
                } finally {
                    setIsProcessing(false);
                }
            } else {
                console.log('⏭️ Condiciones no cumplidas, saltando confirmación');
            }
        };
        confirmOrder();
    }, [status, user, paymentId, isConfirmed, clearCart]);

    return (
        <Card className="w-full max-w-lg text-center">
        <CardHeader>
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${orderError ? 'bg-yellow-100' : 'bg-green-100'}`}>
            <CheckCircle className={`h-10 w-10 ${orderError ? 'text-yellow-600' : 'text-green-600'}`} />
          </div>
          <CardTitle className="mt-4 text-2xl font-bold">¡Pago Exitoso!</CardTitle>
          <CardDescription className="text-muted-foreground">
            {isProcessing ? 'Finalizando tu pedido...' : 'Tu pedido ha sido procesado correctamente.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md bg-muted/50 p-4 text-sm text-left">
            <p><strong>ID de Pago:</strong> <span className="font-mono">{paymentId}</span></p>
            <p><strong>ID de Pedido:</strong> <span className="font-mono">{orderId}</span></p>
            <p><strong>Estado:</strong> <span className="font-medium text-green-600">{status}</span></p>
          </div>
          
          {orderError && (
            <div className="rounded-md bg-yellow-50 border border-yellow-200 p-4 text-sm text-left">
              <p className="font-semibold text-yellow-800">⚠️ Advertencia</p>
              <p className="text-yellow-700 mt-1">
                Tu pago fue exitoso, pero hubo un problema al registrar el pedido: {orderError}
              </p>
              <p className="text-yellow-600 mt-2 text-xs">
                Por favor, contacta a soporte con tu ID de pago para que podamos ayudarte.
              </p>
            </div>
          )}
          
          {!orderError && !isProcessing && (
            <p className="text-muted-foreground">Recibirás un correo electrónico de confirmación en breve.</p>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Link href="/pedidos" className="w-full">
            <Button className="w-full" variant="default">
              Ver Mis Pedidos
            </Button>
          </Link>
          <Link href="/" className="w-full">
            <Button className="w-full" variant="outline">
              <Home className="mr-2 h-4 w-4" />
              Volver al Inicio
            </Button>
          </Link>
        </CardFooter>
      </Card>
    )
}

export default function OrderSuccessPage() {
  return (
    <div className="container mx-auto flex min-h-[calc(100vh-10rem)] items-center justify-center p-4">
        <Suspense fallback={<div>Cargando...</div>}>
            <SuccessContent />
        </Suspense>
    </div>
  );
}
