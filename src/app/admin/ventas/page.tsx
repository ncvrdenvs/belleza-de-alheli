'use client';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CreateOrderModal } from '@/components/admin/ventas/create-order-modal';
import { OrdersTable } from '@/components/admin/ventas/orders-table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { PlusCircle } from 'lucide-react';
import { AdminBreadcrumb } from '@/components/common/admin-breadcrumb';

export default function SalesPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <>
            <div className="space-y-4 sm:space-y-6">
                <AdminBreadcrumb items={[{ label: 'Ventas' }]} />
                
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Ventas</h1>
                        <p className="text-sm sm:text-base text-muted-foreground">Revisa y gestiona todos los pedidos de tu tienda.</p>
                    </div>
                     <Button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Crear Pedido
                    </Button>
                </div>
                
                <Tabs defaultValue="pendientes" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 h-auto">
                        <TabsTrigger value="pendientes" className="text-xs sm:text-sm py-2">
                            <span className="hidden sm:inline">⏳ Por Atender</span>
                            <span className="sm:hidden">⏳ Pendientes</span>
                        </TabsTrigger>
                        <TabsTrigger value="enviados" className="text-xs sm:text-sm py-2">
                            <span className="hidden sm:inline">🚚 En Camino / Entregados</span>
                            <span className="sm:hidden">🚚 Enviados</span>
                        </TabsTrigger>
                        <TabsTrigger value="todos" className="text-xs sm:text-sm py-2">
                            <span className="hidden sm:inline">📂 Historial Completo</span>
                            <span className="sm:hidden">📂 Todos</span>
                        </TabsTrigger>
                    </TabsList>
                    <Card className="mt-4">
                        <CardContent className="p-0">
                            <TabsContent value="pendientes" className="m-0">
                                <OrdersTable filter="pendientes" />
                            </TabsContent>
                            <TabsContent value="enviados" className="m-0">
                                <OrdersTable filter="enviados" />
                            </TabsContent>
                            <TabsContent value="todos" className="m-0">
                                <OrdersTable filter="todos" />
                            </TabsContent>
                        </CardContent>
                    </Card>
                </Tabs>

            </div>
             {isModalOpen && (
                <CreateOrderModal 
                    onClose={() => setIsModalOpen(false)} 
                    onOrderCreated={() => {
                        setIsModalOpen(false);
                    }}
                />
            )}
        </>
    );
}