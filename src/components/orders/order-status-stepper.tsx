'use client';
import { Check, Package, ShoppingBag, Truck } from 'lucide-react';
import type { Order, OrderStatus } from '@/types';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '../ui/card';

interface OrderStatusStepperProps {
    order: Order;
}

const orderSteps: { status: OrderStatus; title: string; description: string, icon: React.ElementType }[] = [
    { status: 'pendiente', title: 'Pedido Realizado', description: 'Hemos recibido tu pedido.', icon: ShoppingBag},
    { status: 'pagado', title: 'Pagado', description: 'Tu pago ha sido confirmado.', icon: Check},
    { status: 'preparando', title: 'En Proceso', description: 'Tu pedido se está preparando.', icon: Package},
    { status: 'enviado', title: 'Enviado', description: 'Tu pedido está en camino.', icon: Truck },
    { status: 'entregado', title: 'Entregado', description: '¡Disfruta tu compra!', icon: Check },
];

// Cancelado es un estado final que no forma parte del flujo normal.
const cancelledStep = { status: 'cancelado', title: 'Cancelado', description: 'Este pedido ha sido cancelado.' };

export function OrderStatusStepper({ order }: OrderStatusStepperProps) {
    const currentStatusIndex = orderSteps.findIndex(step => step.status === order.status);

    return (
        <Card>
            <CardContent className="p-6">
                {orderSteps.map((step, index) => {
                    const isCompleted = currentStatusIndex > index;
                    const isActive = currentStatusIndex === index;
                    
                    const stepClass = cn('relative flex items-start pb-8', {
                        'stepper-completed': isCompleted,
                        'stepper-active': isActive,
                    });

                    return (
                        <div key={step.status} className={stepClass}>
                            {index < orderSteps.length -1 && (
                                <div className={cn("absolute left-5 top-5 -ml-px mt-0.5 h-full w-0.5", 
                                    isCompleted ? "bg-primary" : "bg-muted"
                                )}></div>
                            )}
                            <div className="relative flex items-center">
                                <div className={cn(
                                    "flex h-10 w-10 items-center justify-center rounded-full ring-8 ring-background",
                                    isCompleted ? "bg-primary text-primary-foreground" :
                                    isActive ? "border-2 border-primary bg-background text-primary" :
                                    "border-2 border-border bg-background text-muted-foreground"
                                )}>
                                    <step.icon className="h-5 w-5" />
                                </div>
                                <div className="ml-4 min-w-0">
                                    <div className={cn("font-semibold", isActive ? "text-primary" : "")}>{step.title}</div>
                                    <div className="text-sm text-muted-foreground">{step.description}</div>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </CardContent>
        </Card>
    );
}