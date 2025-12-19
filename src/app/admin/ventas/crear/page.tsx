'use client';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCreateOrder } from '@/hooks/use-create-order';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { useNotification } from '@/context/notification-context';
import type { Order } from '@/types';
import { useRouter } from 'next/navigation';

export default function CreateSalePage() {
    const { createOrder, loading, error, success } = useCreateOrder();
    const { showNotification } = useNotification();
    const router = useRouter();

    const handleFinalizarVenta = async () => {
        const newOrderData: Omit<Order, 'id' | 'createdAt' | 'status'> = {
            customerName: "María Pérez (Venta Manual)",
            customerEmail: "maria.perez.manual@example.com",
            customerPhone: "+56912345678",
            items: [
                {
                    productId: "8I6Cgpl6e1rYy5bYMEtD", // Asegúrate que este ID exista
                    title: "Base de Maquillaje 'Flawless Skin'",
                    quantity: 1,
                    price: 39990,
                    image: "https://images.unsplash.com/photo-1550281378-521929a11c42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw5fHxtYWtldXAlMjBmb3VuZGF0aW9ufGVufDB8fHx8MTc2MjY1NjU3OXww&ixlib=rb-4.1.0&q=80&w=1080"
                }
            ],
            subtotal: 39990,
            shippingCost: 0,
            total: 39990,
            paymentMethod: "manual",
            shippingAddress: {
                street: "Venta en tienda",
                city: "N/A",
                state: "N/A",
                zipCode: "N/A"
            }
        };

        const orderId = await createOrder(newOrderData);

        if (orderId) {
            showNotification({
                type: 'success',
                title: '¡Venta Registrada!',
                message: `El pedido #${orderId.substring(0, 7)} ha sido creado con éxito.`
            });
            router.push('/admin/ventas');
        } else if (error) {
            showNotification({
                type: 'error',
                title: 'Error al crear la venta',
                message: error
            });
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                 <CardHeader>
                    <CardTitle>Crear Venta Manual</CardTitle>
                    <CardDescription>
                        Este formulario permite registrar una venta manualmente en el sistema. El stock se descontará automáticamente.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                   <div className="p-5 bg-muted/50 rounded-lg shadow-inner">
                        <h3 className="font-semibold text-lg">Venta de Ejemplo</h3>
                        <p className="text-sm text-muted-foreground mt-2">
                            Al hacer clic en "Confirmar Venta", se creará un pedido de ejemplo para "Base de Maquillaje 'Flawless Skin'".
                            Asegúrate de que el producto con ID `8I6Cgpl6e1rYy5bYMEtD` exista y tenga stock.
                        </p>
                        
                        {error && <p className="text-red-500 mt-4 text-sm font-medium">Error: {error}</p>}
                    </div>
                </CardContent>
                <CardFooter>
                     <Button 
                        onClick={handleFinalizarVenta}
                        disabled={loading}
                    >
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {loading ? "Procesando..." : "Confirmar Venta"}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
