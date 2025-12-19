'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { AlertCircle, History } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useSearchParams } from 'next/navigation';

function PendingContent() {
    const searchParams = useSearchParams();
    const paymentId = searchParams.get('payment_id');
    const status = searchParams.get('status');

    return (
         <Card className="w-full max-w-lg text-center">
            <CardHeader>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100">
                <AlertCircle className="h-10 w-10 text-yellow-600" />
            </div>
            <CardTitle className="mt-4 text-2xl font-bold">Pago Pendiente</CardTitle>
            <CardDescription className="text-muted-foreground">Tu pago está siendo procesado.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="rounded-md bg-muted/50 p-4 text-sm text-left">
                    <p><strong>ID de Pago:</strong> <span className="font-mono">{paymentId}</span></p>
                    <p><strong>Estado:</strong> <span className="font-medium text-yellow-600">{status}</span></p>
                </div>
                <p className="text-muted-foreground">Recibirás una notificación por correo electrónico una vez que el pago se complete.</p>
            </CardContent>
            <CardFooter>
                <Button asChild className="w-full">
                    <Link href="/pedidos">
                        <History className="mr-2 h-4 w-4" />
                        Ver Mis Pedidos
                    </Link>
                </Button>
            </CardFooter>
        </Card>
    );
}

export default function OrderPendingPage() {
  return (
    <div className="container mx-auto flex min-h-[calc(100vh-10rem)] items-center justify-center p-4">
        <Suspense fallback={<div>Cargando...</div>}>
            <PendingContent />
        </Suspense>
    </div>
  );
}
