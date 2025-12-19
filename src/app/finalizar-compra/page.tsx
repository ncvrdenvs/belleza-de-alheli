'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/cart-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Image from 'next/image';
import { formatCurrency, cn } from '@/lib/utils';
import { Loader2, ShoppingCart, Truck, CreditCard, Check, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { Client, SiteConfig } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import dynamic from 'next/dynamic';
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useShipping } from '@/hooks/useShipping';

const PaymentGateway = dynamic(
  () => import('@/components/checkout/payment-gateway').then(mod => mod.PaymentGateway),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="mr-2 h-8 w-8 animate-spin" />
        <span>Cargando pasarela de pago...</span>
      </div>
    ),
  }
);


const steps = [
    { id: 1, name: 'Carrito', icon: ShoppingCart },
    { id: 2, name: 'Envío', icon: Truck },
    { id: 3, name: 'Pago', icon: CreditCard },
];

function CheckoutSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/2" />
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex gap-4">
                            <Skeleton className="h-24 w-24 rounded-md" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-5 w-3/4" />
                                <Skeleton className="h-4 w-1/4" />
                                <Skeleton className="h-8 w-24" />
                            </div>
                        </div>
                        <Skeleton className="h-10 w-full" />
                    </CardContent>
                </Card>
            </div>
            <div className="lg:col-span-1">
                <Card className="bg-muted/30">
                    <CardHeader>
                        <Skeleton className="h-6 w-1/2" />
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2 border-b pb-4">
                            <Skeleton className="h-5 w-full" />
                            <Skeleton className="h-5 w-full" />
                            <Skeleton className="h-5 w-2/3" />
                        </div>
                        <Skeleton className="h-6 w-full mt-2" />
                        <Skeleton className="h-12 w-full" />
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

function OrderSummary({ shippingCost, freeShippingThreshold }: { shippingCost: number; freeShippingThreshold: number; }) {
    const { subtotal } = useCart();
    
    const isFreeShipping = subtotal >= freeShippingThreshold;
    const finalShippingCost = isFreeShipping ? 0 : shippingCost;
    const total = subtotal + finalShippingCost;

    return (
        <Card className="sticky top-24">
            <CardHeader>
                <CardTitle>Resumen de compra</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                        <span>Producto</span>
                        <span>{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Envío</span>
                        <span className={cn(isFreeShipping && "font-medium text-green-600")}>
                           {isFreeShipping ? 'Gratis' : formatCurrency(finalShippingCost)}
                        </span>
                    </div>
                     {!isFreeShipping && subtotal > 0 && (
                        <p className="text-xs text-muted-foreground text-right">
                           Envío gratis en pedidos sobre {formatCurrency(freeShippingThreshold)}
                        </p>
                    )}
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-4">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                </div>
            </CardContent>
        </Card>
    )
}

export default function CheckoutPage() {
  const { cartItems, subtotal } = useCart();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [currentStep, setCurrentStep] = useState(1);
  const [profile, setProfile] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showProfileModal, setShowProfileModal] = useState(false);
  
  // ✅ Usar hook compartido para cálculo de envío
  const shippingInfo = useShipping(subtotal);
  const { finalShippingCost, isFreeShipping, shippingCost, freeShippingThreshold } = shippingInfo;


  useEffect(() => {
    if (isUserLoading || shippingInfo.isLoading) return;

    if (!user) {
      router.push('/iniciar-sesion?redirect=/finalizar-compra');
      return;
    }
    
    if (!firestore) return;

    const userDocRef = doc(firestore, 'users', user.uid);
    getDoc(userDocRef).then(docSnap => {
        if(docSnap.exists()) {
            const userData = docSnap.data() as Client;
            setProfile(userData);
            if (!userData.rut || !userData.address) {
                setShowProfileModal(true);
            }
        } else {
            setShowProfileModal(true);
        }
    }).finally(() => {
        setIsLoading(false);
    })

  }, [user, isUserLoading, firestore, router, shippingInfo.isLoading]);
  
  // CORRECCIÓN: Esta función ahora solo redirige al éxito
  // No crea orden ni descuenta stock (eso se hace en /order/success)
  const handlePaymentSuccess = (paymentData: any) => {
      if (paymentData?.payment_id && paymentData?.status) {
          router.push(`/order/success?payment_id=${paymentData.payment_id}&status=${paymentData.status}`);
      }
  };

  if (isLoading || isUserLoading || shippingInfo.isLoading) {
    return (
       <div className="bg-background">
          <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
            <CheckoutSkeleton />
          </div>
       </div>
    )
  }
  
  if (cartItems.length === 0 && currentStep === 1) {
      return (
          <div className="container mx-auto text-center py-20">
            <h2 className="text-2xl font-semibold mb-4">Tu carrito está vacío</h2>
            <Button asChild>
                <Link href="/tienda">Ir a la tienda</Link>
            </Button>
        </div>
      )
  }
  
  const handleContinue = () => {
    if(currentStep < 3) {
        setCurrentStep(s => s + 1);
    }
  }

  const handleBack = () => {
      if(currentStep > 1) {
          setCurrentStep(s => s - 1);
      }
  }


  return (
    <div className="bg-background">
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
         <AlertDialog open={showProfileModal} onOpenChange={setShowProfileModal}>
             <AlertDialogContent>
                <AlertDialogHeader className="flex flex-col items-center text-center">
                    <div className="rounded-full bg-destructive/10 p-3 mb-2">
                        <AlertTriangle className="h-8 w-8 text-destructive" />
                    </div>
                    <AlertDialogTitle>Perfil Incompleto</AlertDialogTitle>
                    <AlertDialogDescription>
                        Debes rellenar tu información personal, como el RUT y la dirección, antes de poder continuar con la compra.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogAction asChild>
                    <Button onClick={() => router.push('/perfil')}>Ir a mi Perfil</Button>
                </AlertDialogAction>
            </AlertDialogContent>
        </AlertDialog>

         <div className="max-w-2xl mx-auto mb-12">
            <nav aria-label="Progress">
              <ol role="list" className="flex items-center">
                {steps.map((step, stepIdx) => (
                  <li key={step.name} className={cn("relative flex-1", stepIdx !== steps.length - 1 ? 'pr-8 sm:pr-20' : '')}>
                    {stepIdx < currentStep ? (
                      <>
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                          <div className="h-0.5 w-full bg-primary"></div>
                        </div>
                        <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="h-5 w-5" />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                          <div className="h-0.5 w-full bg-muted"></div>
                        </div>
                         <div className={cn("relative flex h-8 w-8 items-center justify-center rounded-full",
                          stepIdx + 1 === currentStep ? 'bg-primary border-2 border-primary text-primary-foreground' : 'bg-background border-2 border-primary text-primary'
                         )}>
                           <step.icon className="h-5 w-5" />
                        </div>
                      </>
                    )}
                     <p className="absolute -bottom-6 w-max text-xs font-medium text-muted-foreground">{step.name}</p>
                  </li>
                ))}
              </ol>
            </nav>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start mt-20">
            <div className="lg:col-span-2 space-y-6">
               {currentStep === 1 && (
                 <Card>
                    <CardHeader>
                       <CardTitle>Revisa tu carrito</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {cartItems.map(item => (
                            <div key={item.variantId} className="flex flex-col sm:flex-row items-start gap-4 border-b pb-4">
                                <div className="flex items-start gap-4 flex-1">
                                    <Image src={item.image} alt={item.name} width={80} height={80} className="rounded-md border" />
                                    <div className="text-sm">
                                        <p className="font-medium">{item.name}</p>
                                        <p className="text-xs text-muted-foreground">Envíos desde Chile, San Fernando</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center border rounded-md">
                                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-lg">{formatCurrency(item.price * item.quantity)}</p>
                                        <p className="text-xs text-muted-foreground line-through">{formatCurrency(item.price * item.quantity * 1.01)}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
               )}
               {currentStep === 2 && (
                 <div>
                    <h2 className="text-2xl font-bold mb-4">Revisa la forma de entrega</h2>
                    <Card>
                        <CardContent className="p-6">
                            <RadioGroup defaultValue="domicilio" className="space-y-4">
                                <div className="flex items-start gap-4 rounded-md border p-4">
                                    <RadioGroupItem value="domicilio" id="domicilio" className="mt-1"/>
                                    <div className="flex-1">
                                        <Label htmlFor="domicilio" className="font-semibold">Enviar a domicilio</Label>
                                        <div className="text-sm text-muted-foreground mt-2">
                                            <p>{profile?.address}</p>
                                            <p>Residencial</p>
                                        </div>
                                    </div>
                                    <span className={cn("font-semibold", isFreeShipping && "text-green-600")}>
                                      {isFreeShipping ? 'Gratis' : formatCurrency(finalShippingCost)}
                                    </span>
                                </div>
                            </RadioGroup>
                            <div className="mt-4 pt-4 border-t">
                                <Button variant="link" className="p-0 text-primary" onClick={() => router.push('/perfil')}>Modificar domicilio o elegir otro</Button>
                            </div>
                        </CardContent>
                    </Card>
                 </div>
               )}
               {currentStep === 3 && (
                   <Card>
                       <CardHeader>
                           <CardTitle>Finaliza tu Compra</CardTitle>
                           <CardDescription>Completa el pago de forma segura con Mercado Pago.</CardDescription>
                       </CardHeader>
                       <CardContent>
                            <PaymentGateway onPaymentSuccess={handlePaymentSuccess} />      


                 </CardContent>
                   </Card>
               )}

                 <div className="flex justify-between items-center gap-4 mt-6">
                    <Button variant="outline" size="lg" onClick={currentStep === 1 ? () => router.push('/tienda') : handleBack}>
                        {currentStep === 1 ? 'Seguir Comprando' : 'Volver'}
                    </Button>
                    {currentStep < 3 && (
                      <Button onClick={handleContinue} size="lg">Continuar</Button>
                    )}
                 </div>
            </div>
            <div className="lg:col-span-1">
                <OrderSummary 
                    shippingCost={shippingCost} 
                    freeShippingThreshold={freeShippingThreshold} 
                />
            </div>
        </div>
      </div>
    </div>
  );
}