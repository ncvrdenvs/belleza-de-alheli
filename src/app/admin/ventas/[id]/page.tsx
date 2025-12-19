
'use client';
import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useDoc, useCollection, useFirestore, useMemoFirebase, FirestorePermissionError, useUser } from '@/firebase';
import { doc, collection, query, where, updateDoc, getDoc } from 'firebase/firestore';
import type { Order, OrderItem, ProductData, OrderStatus, EmailTemplate } from '@/types';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { dateFormat, formatCurrency } from '@/lib/utils';
import { Empty } from '@/components/ui/empty';
import { ShoppingBag, Truck, Save, Loader2, Package } from 'lucide-react';
import Image from 'next/image';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNotification } from '@/context/notification-context';
import { errorEmitter } from '@/firebase/error-emitter';
import { sendEmail } from '@/lib/mail';


function OrderDetailsSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-4 w-1/3 mt-1" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-4">
                            <Skeleton className="h-16 w-16 rounded-md" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-3 w-1/4" />
                            </div>
                            <Skeleton className="h-4 w-16" />
                        </div>
                    </CardContent>
                </Card>
            </div>
             <div className="lg:col-span-1 space-y-6">
                <Card>
                    <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                    <CardContent className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-6 w-1/2 mt-2" />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                         <Skeleton className="h-10 w-full" />
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

export default function OrderDetailPage() {
    const { id } = useParams() as { id: string };
    const searchParams = useSearchParams();
    const userId = searchParams.get('userId');
    const firestore = useFirestore();
    const { showNotification } = useNotification();
    const { user } = useUser();

    const [selectedStatus, setSelectedStatus] = useState<OrderStatus | ''>('');
    const [trackingNumber, setTrackingNumber] = useState('');
    const [isSavingStatus, setIsSavingStatus] = useState(false);
    const [isSavingTracking, setIsSavingTracking] = useState(false);

    const orderRef = useMemoFirebase(() => {
        if (!firestore || !id || !userId) return null;
        return doc(firestore, 'users', userId, 'orders', id);
    }, [firestore, id, userId]);

    const itemsRef = useMemoFirebase(() => {
        if (!orderRef) return null;
        return collection(orderRef, 'items');
    }, [orderRef]);
    
    const { data: order, isLoading: isOrderLoading, error: orderError } = useDoc<Order>(orderRef);
    const { data: items, isLoading: areItemsLoading } = useCollection<OrderItem>(itemsRef);
    
    useEffect(() => {
        if (order) {
            setSelectedStatus(order.status);
            setTrackingNumber(order.trackingNumber || '');
        }
    }, [order]);
    
    const productIds = useMemo(() => items?.map(item => item.productId), [items]);

    const { data: productsData, isLoading: areProductsLoading } = useCollection<ProductData>(
        useMemoFirebase(() => {
            if (!firestore || !productIds || productIds.length === 0) return null;
            return query(collection(firestore, 'products'), where('__name__', 'in', productIds));
        }, [firestore, productIds])
    );
    
    const productsMap = useMemo(() => {
        if (!productsData) return new Map();
        return new Map(productsData.map(p => [p.id, p]));
    }, [productsData]);

    const isLoading = isOrderLoading || areItemsLoading || (items && items.length > 0 && areProductsLoading);

    const handleUpdateStatus = async () => {
        if (!orderRef || !selectedStatus || selectedStatus === order?.status) return;
        
        setIsSavingStatus(true);
        try {
            if (!userId) {
                showNotification({ type: 'error', title: 'Error', message: 'Falta identificación del usuario para este pedido.' });
                return;
            }

            // Usamos la API para actualizar y enviar correo
            const response = await fetch(`/api/orders/${id}/status`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status: selectedStatus,
                    email: order?.customerEmail,
                    customerName: order?.customerName,
                    userId: userId 
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Error al actualizar estado en el servidor');
            }

            // Actualización optimista local no es estrictamente necesaria si recargamos o confiamos en onSnapshot,
            // pero la API ya actualizó la BD.
            
            showNotification({ type: 'success', title: 'Estado Actualizado', message: `El pedido ahora está ${selectedStatus} y se ha notificado al cliente.` });
        } catch (error: any) {
            console.error("Error updating status:", error);
            showNotification({ type: 'error', title: 'Error', message: error.message || 'No se pudo actualizar el estado.' });
        } finally {
            setIsSavingStatus(false);
        }
    };
    
    const handleUpdateTracking = async () => {
        if (!orderRef || !trackingNumber || trackingNumber === order?.trackingNumber) return;
        setIsSavingTracking(true);
        try {
            await updateDoc(orderRef, { trackingNumber });
            showNotification({ type: 'success', title: 'Seguimiento Actualizado', message: 'El número de seguimiento ha sido guardado.' });
             if (order?.status === 'enviado' && user) {
                // Aquí podrías enviar un email
            }
        } catch (error) {
             errorEmitter.emit('permission-error', new FirestorePermissionError({ path: orderRef.path, operation: 'update', requestResourceData: { trackingNumber } }));
        } finally {
            setIsSavingTracking(false);
        }
    }


    if (isLoading) {
        return <OrderDetailsSkeleton />
    }

    if (!order || orderError) {
        return <Empty title="Pedido no encontrado" description="Revisa que el ID del pedido y el usuario sean correctos." icon={<ShoppingBag />} />
    }
    
    const subtotal = items?.reduce((acc, item) => acc + (item.price * item.quantity), 0) || 0;

    return (
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                             <CardTitle>Pedido #{order.id.substring(0, 7)}</CardTitle>
                            <CardDescription>
                                Realizado el {order.createdAt ? dateFormat(order.createdAt) : 'N/A'} por {order.customerName}
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <h3 className="font-semibold mb-2">Productos</h3>
                    <ul className="space-y-4">
                        {items && items.map(item => {
                            const product = productsMap.get(item.productId);
                            return (
                                <li key={item.productId} className="flex items-center gap-4">
                                     <div className="w-16 h-16 rounded-md border bg-muted flex-shrink-0 overflow-hidden">
                                        {product?.imagePreview ? (
                                            <Image src={product.imagePreview} alt={product.name || item.title} width={64} height={64} className="object-cover" />
                                        ) : <Package className="h-full w-full text-muted-foreground/30 p-2" />}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium">{product?.name || item.title}</p>
                                        <p className="text-sm text-muted-foreground">{item.quantity} x {formatCurrency(item.price)}</p>
                                    </div>
                                    <p className="font-semibold">{formatCurrency(item.quantity * item.price)}</p>
                                </li>
                            )
                        })}
                    </ul>
                </CardContent>
            </Card>
        </div>
        <div className="lg:col-span-1 space-y-6 sticky top-6">
            <Card>
                <CardHeader>
                    <CardTitle>Gestionar Pedido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="space-y-2">
                        <Label htmlFor="status">Estado del Pedido</Label>
                        <div className="flex gap-2">
                            <Select value={selectedStatus} onValueChange={(value) => setSelectedStatus(value as OrderStatus)}>
                                <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pendiente">Pendiente</SelectItem>
                                    <SelectItem value="pagado">Pagado</SelectItem>
                                    <SelectItem value="preparando">Preparando</SelectItem>
                                    <SelectItem value="enviado">Enviado</SelectItem>
                                    <SelectItem value="entregado">Entregado</SelectItem>
                                    <SelectItem value="cancelado">Cancelado</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button onClick={handleUpdateStatus} disabled={isSavingStatus || selectedStatus === order.status}>
                                {isSavingStatus ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            </Button>
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="tracking">N° de Seguimiento</Label>
                        <div className="flex gap-2">
                            <Input id="tracking" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Ej: 1234567890" />
                             <Button onClick={handleUpdateTracking} disabled={isSavingTracking || trackingNumber === order.trackingNumber}>
                                {isSavingTracking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Resumen</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Envío</span>
                            <span>{formatCurrency(order.shippingCost)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-lg border-t pt-2 mt-2">
                            <span>Total</span>
                            <span>{formatCurrency(order.total)}</span>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                     <p className="text-xs text-muted-foreground">ID Cliente: <span className="font-mono">{userId}</span></p>
                </CardFooter>
            </Card>
        </div>
       </div>
    )
}
