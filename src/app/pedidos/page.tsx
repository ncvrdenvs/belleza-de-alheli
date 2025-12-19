
'use client';

import React from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from '@/components/ui/button';
import { Badge } from "@/components/ui/badge";
import { useCollection, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { collection, query, orderBy, Timestamp } from "firebase/firestore";
import { Empty } from "@/components/ui/empty";
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, cn, dateFormat } from '@/lib/utils';
import { ShoppingBag, Home } from 'lucide-react';
import type { Order } from '@/types';


function OrderCardSkeleton() {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div className="space-y-1">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-48" />
                </div>
                <Skeleton className="h-8 w-24" />
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-md" />
                    <Skeleton className="h-16 w-16 rounded-md" />
                </div>
            </CardContent>
             <CardFooter className="flex justify-between items-center">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-10 w-32" />
            </CardFooter>
        </Card>
    )
}

export default function OrdersPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const ordersRef = useMemoFirebase(() => {
      if (!firestore || !user) return null;
      return query(collection(firestore, 'users', user.uid, 'orders'), orderBy('date', 'desc'));
    }, [firestore, user]);
    
    const { data: orders, isLoading } = useCollection<Order>(ordersRef);

    const isLoadingData = isUserLoading || isLoading;

    return (
        <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
            <Breadcrumb className="mb-8">
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/" className="flex items-center gap-2"><Home className="h-4 w-4" /> Inicio</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbPage className="font-semibold">
                            Mis Pedidos
                        </BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
            
            <div className="space-y-6">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight">Historial de Pedidos</h1>
                    <p className="text-muted-foreground">Aquí puedes ver todos los pedidos que has realizado.</p>
                </div>

                {isLoadingData ? (
                    <div className="space-y-6">
                        <OrderCardSkeleton />
                        <OrderCardSkeleton />
                    </div>
                ) : orders && orders.length > 0 ? (
                    <div className="space-y-6">
                        {orders.map(order => (
                            <Card key={order.id}>
                                <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <CardTitle className="text-lg">Pedido #{order.id.substring(0, 8)}</CardTitle>
                                        <CardDescription>Realizado el {dateFormat(order.date)}</CardDescription>
                                    </div>
                                     <Badge 
                                        variant={order.status === 'entregado' ? 'default' : 'secondary'}
                                        className={cn(
                                            'capitalize text-xs',
                                            order.status === 'enviado' && 'bg-blue-100 text-blue-800',
                                            order.status === 'pendiente' && 'bg-yellow-100 text-yellow-800',
                                            order.status === 'cancelado' && 'bg-red-100 text-red-800',
                                            order.status === 'entregado' && 'bg-green-100 text-green-800',
                                            order.status === 'pagado' && 'bg-green-100 text-green-800',
                                            order.status === 'preparando' && 'bg-purple-100 text-purple-800'
                                        )}
                                    >
                                        {order.status}
                                    </Badge>
                                </CardHeader>
                                <CardFooter className="flex flex-col sm:flex-row justify-between items-center bg-muted/50 p-4">
                                     <div className="text-lg font-bold">
                                        Total: {formatCurrency(order.total)}
                                    </div>
                                    <Button asChild className="mt-4 sm:mt-0">
                                        <Link href={`/pedidos/${order.id}`}>Ver Detalles del Pedido</Link>
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Empty
                        title="Aún no tienes pedidos"
                        description="Explora nuestros productos y realiza tu primera compra."
                        icon={<ShoppingBag className="h-16 w-16" strokeWidth={1} />}
                        action={<Button asChild><Link href="/tienda">Ir a la tienda</Link></Button>}
                    />
                )}
            </div>
        </div>
    );
}
