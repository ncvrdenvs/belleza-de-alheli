'use client';
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, collectionGroup, limit } from "firebase/firestore";
import { Empty } from "@/components/ui/empty";
import { useDebounce } from "use-debounce";
import { Skeleton } from '@/components/ui/skeleton';
import type { Order } from '@/types';
import { cn, dateFormat, formatCurrency } from '@/lib/utils';
import { Search, Eye, ShoppingCart, ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from 'next/navigation';

interface OrdersTableProps {
    filter: 'todos' | 'pendientes' | 'enviados';
}

export function OrdersTable({ filter = 'todos' }: OrdersTableProps) {
    const firestore = useFirestore();
    const router = useRouter();

    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearchQuery] = useDebounce(searchQuery, 300);

    const ordersRef = useMemoFirebase(() => {
        if (!firestore) return null;
        // Use collectionGroup to query all 'orders' subcollections across all 'users'
        return query(collectionGroup(firestore, 'orders'), orderBy('date', 'desc'), limit(500));
    }, [firestore]);

    const { data: orders, isLoading } = useCollection<Order>(ordersRef);

    const filteredOrders = useMemo(() => {
        if (!orders) return [];
        let filtered = orders;

        // Main filter by tab
        if (filter === 'pendientes') {
            // ✅ "Por Atender" = pendiente, pagado y preparando
            filtered = orders.filter(order => ['pendiente', 'pagado', 'preparando'].includes(order.status));
        } else if (filter === 'enviados') {
            // ✅ "En Camino / Entregados" = enviado y entregado
            filtered = orders.filter(order => ['enviado', 'entregado'].includes(order.status));
        }
        // ✅ "Historial Completo" = muestra todos los estados

        // Search filter (only for 'todos' tab)
        if (filter === 'todos' && debouncedSearchQuery) {
            const lowercasedQuery = debouncedSearchQuery.toLowerCase();
            filtered = filtered.filter(order =>
                order.id.toLowerCase().includes(lowercasedQuery) ||
                (order.customerName && order.customerName.toLowerCase().includes(lowercasedQuery)) ||
                (order.customerEmail && order.customerEmail.toLowerCase().includes(lowercasedQuery))
            );
        }

        // ✅ Historial Completo muestra TODOS los estados (pendiente, cancelado, todos)
        // No hay filtro adicional para el tab "todos"

        return filtered;

    }, [orders, debouncedSearchQuery, filter]);

    // Reset page when filter/search changes
    React.useEffect(() => {
        setCurrentPage(1);
    }, [filter, debouncedSearchQuery]);

    const paginatedOrders = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;
        return filteredOrders.slice(startIndex, startIndex + pageSize);
    }, [filteredOrders, currentPage]);

    return (
        <div>
            {filter === 'todos' && (
                <div className="flex items-center justify-between p-4 border-b">
                    <div className="relative flex-1 md:grow-0">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar por ID, nombre o email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[336px]"
                        />
                    </div>
                </div>
            )}
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>ID Pedido</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, index) => (
                            <TableRow key={index}>
                                <TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell>
                            </TableRow>
                        ))
                    ) : paginatedOrders.length > 0 ? (
                        paginatedOrders.map(order => (
                            <TableRow key={order.id}>
                                <TableCell className="font-mono text-xs">#{order.id.substring(0, 7)}</TableCell>
                                <TableCell>{dateFormat(order.date)}</TableCell>
                                <TableCell>{order.customerName}</TableCell>
                                <TableCell>{formatCurrency(order.total)}</TableCell>
                                <TableCell>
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
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button variant="ghost" size="icon" onClick={() => router.push(`/admin/ventas/${order.id}?userId=${order.customerId}`)}>
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center">
                                <Empty
                                    icon={<ShoppingCart className="h-12 w-12" strokeWidth={1} />}
                                    title="No hay pedidos en esta sección"
                                />
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            {filteredOrders.length > 0 && (
                <div className="flex items-center justify-between border-t p-4">
                    <div className="text-sm text-muted-foreground">
                        {filteredOrders.length > 0 ?
                            `Mostrando del ${(currentPage - 1) * pageSize + 1} al ${Math.min(currentPage * pageSize, filteredOrders.length)} de ${filteredOrders.length} resultados`
                            : 'No se encontraron resultados'}
                    </div>
                    {Math.ceil(filteredOrders.length / pageSize) > 1 && (
                        <div className="flex items-center gap-2">
                            <p className="text-sm text-muted-foreground">
                                Página {currentPage} de {Math.ceil(filteredOrders.length / pageSize)}
                            </p>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setCurrentPage(prev => Math.min(Math.ceil(filteredOrders.length / pageSize), prev + 1))}
                                disabled={currentPage === Math.ceil(filteredOrders.length / pageSize)}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
