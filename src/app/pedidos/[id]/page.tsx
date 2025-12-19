'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  useDoc,
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
  type WithId,
  FirestorePermissionError,
} from '@/firebase';
import { collection, query, doc, updateDoc, where } from 'firebase/firestore';
import { Empty } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, dateFormat } from '@/lib/utils';
import { ShoppingBag, Home, Truck, Package, CreditCard, XCircle, AlertCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import type { Order, OrderItem, ProductData } from '@/types';
import { OrderStatusStepper } from '@/components/orders/order-status-stepper';
import { errorEmitter } from '@/firebase/error-emitter';
import { useNotification } from '@/context/notification-context';
import { useCart } from '@/context/cart-context';

function OrderDetailsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-1/2" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="mt-1 h-4 w-1/2" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Skeleton className="h-16 w-16 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
                <Skeleton className="h-4 w-1/4" />
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-2/3" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { id: orderId } = useParams() as { id: string };
  const { showNotification } = useNotification();
  const router = useRouter();
  const { clearCart } = useCart();

  // Estados para modales
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const orderRef = useMemoFirebase(() => {
    if (!firestore || !user || !orderId) return null;
    return doc(firestore, 'users', user.uid, 'orders', orderId);
  }, [firestore, user, orderId]);

  const itemsRef = useMemoFirebase(() => {
    if (!orderRef) return null;
    return collection(orderRef, 'items');
  }, [orderRef]);

  const { data: order, isLoading: isOrderLoading } = useDoc<Order>(orderRef);
  const { data: items, isLoading: areItemsLoading } = useCollection<OrderItem>(itemsRef);

  const productIds = useMemo(() => items?.map(item => item.productId), [items]);

  const { data: productsData, isLoading: areProductsLoading } = useCollection<ProductData>(
    useMemoFirebase(() => {
      if (!firestore || !productIds || productIds.length === 0) return null;
      return query(collection(firestore, 'products'), where('__name__', 'in', productIds));
    }, [firestore, productIds]),
  );

  const productsMap = useMemo(() => {
    if (!productsData) return new Map();
    return new Map(productsData.map(p => [p.id, p]));
  }, [productsData]);

  const isLoading = isUserLoading || isOrderLoading || areItemsLoading || areProductsLoading;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <OrderDetailsSkeleton />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto flex h-[60vh] items-center justify-center">
        <Empty
          icon={<ShoppingBag className="h-16 w-16" strokeWidth={1} />}
          title="Pedido no encontrado"
          description="No pudimos encontrar los detalles para este pedido."
        />
      </div>
    );
  }

  const subtotal = items?.reduce((acc, item) => acc + item.price * item.quantity, 0) || 0;
  const shippingCost = order.total - subtotal;

  // Función para completar pago
  const handleCompletarPago = async () => {
    if (!order || !items || !firestore || !user) return;

    setIsProcessing(true);
    try {
      // Preparar items para Mercado Pago
      const mpItems = items.map(item => ({
        id: item.productId,
        title: item.name,
        quantity: item.quantity,
        unit_price: item.price,
        currency_id: 'CLP',
      }));

      // Agregar costo de envío si existe
      if (shippingCost > 0) {
        mpItems.push({
          id: 'shipping',
          title: 'Costo de Envío',
          quantity: 1,
          unit_price: shippingCost,
          currency_id: 'CLP',
        });
      }

      // Crear nueva preferencia de Mercado Pago
      const response = await fetch('/api/mercadopago/preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: mpItems,
          payer: { email: user.email, name: user.displayName },
          orderId: order.id,
          origin: window.location.origin,
        }),
      });

      const data = await response.json();

      // Verificar si hubo error en la respuesta
      if (!response.ok) {
        throw new Error(data.error || `Error del servidor: ${response.status}`);
      }

      if (data.init_point) {
        // Limpiar el carrito antes de redirigir
        clearCart();
        // Redirigir a Mercado Pago
        window.location.href = data.init_point;
      } else {
        throw new Error(data.error || 'No se recibió el link de pago del servidor');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      showNotification({
        type: 'error',
        title: 'Error',
        message: `No se pudo generar el link de pago: ${errorMessage}`,
      });
      setIsProcessing(false);
    }
  };

  // Función para cancelar pedido
  const handleCancelarPedido = async () => {
    if (!orderRef) return;

    setIsProcessing(true);
    try {
      await updateDoc(orderRef, {
        status: 'cancelado',
        cancelledAt: new Date().toISOString(),
      });

      showNotification({
        type: 'success',
        title: 'Pedido Cancelado',
        message: 'Tu pedido ha sido cancelado exitosamente.',
      });

      setShowCancelDialog(false);
    } catch (error) {
      console.error('Error al cancelar pedido:', error);
      showNotification({
        type: 'error',
        title: 'Error',
        message: 'No se pudo cancelar el pedido. Por favor, intenta nuevamente.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!orderRef) return;
    try {
      await updateDoc(orderRef, { status: 'Delivered' });
      showNotification({
        type: 'success',
        title: '¡Pedido Recibido!',
        message: 'Gracias por confirmar la entrega de tu pedido.',
      });
    } catch (error) {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: orderRef.path,
          operation: 'update',
          requestResourceData: { status: 'Delivered' },
        }),
      );
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumb className="mb-8">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/" className="flex items-center gap-2">
                <Home className="h-4 w-4" /> Inicio
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/pedidos">Mis Pedidos</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">Detalle del Pedido</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <header className="mb-8">
        <div className="flex items-center gap-4">
          <div className="flex-grow">
            <h1 className="text-3xl font-bold tracking-tight">Pedido #{order.id.substring(0, 8)}</h1>
            <p className="text-muted-foreground">Realizado el {dateFormat(order.date)}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* ⚠️ Card de Acción para Pedidos Pendientes */}
          {order.status === 'pendiente' && (
            <Card className="border-yellow-200 bg-yellow-50/50">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-1 h-5 w-5 text-yellow-600" />
                  <div className="flex-1">
                    <CardTitle className="text-lg text-yellow-900">Pago Pendiente</CardTitle>
                    <p className="mt-1 text-sm text-yellow-700">
                      Tu pedido está en espera de confirmación de pago. Por favor, completa el proceso para finalizar tu compra. Los artículos no se reservarán hasta que se reciba el pago.
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    onClick={() => setShowPaymentDialog(true)}
                    disabled={isProcessing}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    Completar Pago
                  </Button>
                  <Button
                    onClick={() => setShowCancelDialog(true)}
                    disabled={isProcessing}
                    variant="destructive"
                    className="flex-1"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Cancelar Pedido
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
          
          <OrderStatusStepper order={order} />
          <Card>
            <CardHeader>
              <CardTitle>Productos</CardTitle>
            </CardHeader>
            <CardContent>
              <ul role="list" className="divide-y divide-border">
                {items?.map(item => {
                  const product = productsMap.get(item.productId);
                  return (
                    <li key={item.productId} className="flex py-4">
                      <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md border bg-muted">
                        {product?.imagePreview ? (
                          <Image
                            src={product.imagePreview}
                            alt={product.name}
                            fill
                            className="object-cover object-center"
                          />
                        ) : (
                          <Package className="h-full w-full p-4 text-muted-foreground/30" />
                        )}
                      </div>

                      <div className="ml-4 flex flex-1 flex-col justify-center">
                        <h3 className="text-sm font-medium text-foreground hover:text-primary">
                          <Link href={`/producto/${item.productId}`}>{product?.name || 'Producto no disponible'}</Link>
                        </h3>
                        <p className="text-xs text-muted-foreground">Cantidad: {item.quantity}</p>
                      </div>
                      <div className="flex flex-col items-end justify-center">
                        <p className="font-medium text-foreground">{formatCurrency(item.price * item.quantity)}</p>
                        <p className="text-xs text-muted-foreground">({formatCurrency(item.price)} c/u)</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
            <CardContent>
              <div className="flex justify-end gap-2">
                <Button>
                  <ShoppingBag className="mr-2 h-4 w-4" /> Volver a Comprar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Resumen de Pago</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <dl className="space-y-2">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-medium">{formatCurrency(subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Envío</dt>
                  <dd className="font-medium">{formatCurrency(shippingCost)}</dd>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-lg font-bold">
                  <dt>Total</dt>
                  <dd>{formatCurrency(order.total)}</dd>
                </div>
              </dl>
            </CardContent>
            {order.status === 'enviado' && (
              <CardContent>
                <Button className="w-full" onClick={handleConfirmDelivery}>
                  Confirmar Entrega
                </Button>
              </CardContent>
            )}
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Detalles de Envío</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <h4 className="mb-1 font-medium">Dirección de Envío</h4>
                <p className="text-muted-foreground">
                  {user?.displayName || 'Cliente'} <br />
                  {order?.customerEmail || user?.email} <br />
                  Calle Falsa 123, Depto 4B
                  <br />
                  Santiago, Región Metropolitana
                  <br />
                  Chile
                </p>
              </div>
              <div>
                <h4 className="mb-1 font-medium">Método de Envío</h4>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Truck className="h-4 w-4" />
                  Envío Rápido
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal de Confirmación para Completar Pago */}
      <AlertDialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Completar Pago</AlertDialogTitle>
            <AlertDialogDescription>
              Serás redirigido a Mercado Pago para completar el pago de este pedido. ¿Deseas continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCompletarPago}
              disabled={isProcessing}
              className="bg-green-600 hover:bg-green-700"
            >
              {isProcessing ? 'Procesando...' : 'Continuar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal de Confirmación para Cancelar Pedido */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar Pedido</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas cancelar este pedido? Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>No, Mantener Pedido</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelarPedido}
              disabled={isProcessing}
              className="bg-red-600 hover:bg-red-700"
            >
              {isProcessing ? 'Cancelando...' : 'Sí, Cancelar Pedido'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
