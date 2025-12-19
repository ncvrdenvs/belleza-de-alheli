'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2, Search, Loader2, Package, User } from 'lucide-react';
import { useCreateOrder } from '@/hooks/use-create-order';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import Image from 'next/image';
import type { ProductData, Client } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useNotification } from '@/context/notification-context';
import { useDebounce } from 'use-debounce';

interface CreateOrderModalProps {
  onClose: () => void;
  onOrderCreated: () => void;
}

export const CreateOrderModal = ({ onClose, onOrderCreated }: CreateOrderModalProps) => {
  const { createOrder, loading } = useCreateOrder();
  const firestore = useFirestore();
  const { showNotification } = useNotification();
  
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  const [debouncedClientSearchTerm] = useDebounce(clientSearchTerm, 300);

  const [cart, setCart] = useState<any[]>([]);
  const [productSearchTerm, setProductSearchTerm] = useState('');

   const productsRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'products'), where('enabled', '==', true));
    }, [firestore]);
    const { data: availableProducts, isLoading: isLoadingProducts } = useCollection<ProductData>(productsRef);
    
    const clientsRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'));
    }, [firestore]);
    const { data: availableClients, isLoading: isLoadingClients } = useCollection<Client>(clientsRef);


  const addToCart = (product: ProductData) => {
    const existing = cart.find(item => item.productId === product.id);
    if (existing) {
      setCart(cart.map(item => 
        item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, {
        productId: product.id,
        title: product.name,
        price: product.salePrice || product.value,
        image: product.imagePreview || '',
        quantity: 1
      }]);
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const totalAmount = useMemo(() => {
    return cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  }, [cart]);


  const handleSubmit = async () => {
    if (!selectedClient) {
      showNotification({ type: 'error', title: 'Error', message: 'Debes seleccionar un cliente.' });
      return;
    }
    if (cart.length === 0) {
        showNotification({type: 'error', title: 'Error', message: 'Agrega al menos un producto al pedido.'})
        return;
    }

    const orderData = {
      customerName: selectedClient.name,
      customerEmail: selectedClient.email,
      customerPhone: selectedClient.phone || '',
      items: cart,
      subtotal: totalAmount,
      shippingCost: 0,
      total: totalAmount,
      paymentMethod: 'manual_efectivo',
      shippingAddress: { 
        street: selectedClient.address || 'Venta Mostrador', 
        city: selectedClient.city || '-', 
        state: selectedClient.region || '-', 
        zipCode: selectedClient.postalCode || '-' 
      },
      status: 'pagado' as 'pagado',
    };

    const orderId = await createOrder(selectedClient.id, orderData);
    if (orderId) {
        showNotification({type: 'success', title: 'Éxito', message: 'El pedido se ha creado correctamente.'});
        onOrderCreated();
        onClose();
    }
  };

  const filteredProducts = useMemo(() => {
    if (!availableProducts) return [];
    return availableProducts.filter(p => 
      p.name?.toLowerCase().includes(productSearchTerm.toLowerCase())
    );
  }, [availableProducts, productSearchTerm]);

  const filteredClients = useMemo(() => {
      if(!availableClients) return [];
      if(!debouncedClientSearchTerm) return [];
      return availableClients.filter(c => 
        c.name?.toLowerCase().includes(debouncedClientSearchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(debouncedClientSearchTerm.toLowerCase())
      );
  }, [availableClients, debouncedClientSearchTerm]);

  return (
    <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="max-w-5xl h-[90vh] flex flex-col p-0 gap-0">
             <DialogHeader className="p-6 border-b">
                <DialogTitle>Nueva Venta Manual</DialogTitle>
                <DialogDescription>
                    Busca productos, añádelos al carrito y completa los datos del cliente para registrar una venta.
                </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 flex-1 overflow-hidden">
                {/* Product Selector */}
                <div className="flex flex-col border-r">
                    <div className="p-4 border-b">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                            <Input 
                            type="text" 
                            placeholder="Buscar maquillaje..." 
                            className="w-full pl-10"
                            onChange={(e) => setProductSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <ScrollArea className="flex-1">
                        <div className="p-4 space-y-2">
                        {isLoadingProducts ? <p className="text-center text-muted-foreground">Cargando productos...</p> : 
                         filteredProducts.map(product => (
                        <div key={product.id} className="bg-muted/50 p-2 rounded-lg border flex items-center justify-between hover:border-primary/50 transition cursor-pointer" onClick={() => addToCart(product)}>
                            <div className="flex items-center gap-3">
                            <div className="h-12 w-12 bg-background rounded overflow-hidden flex-shrink-0">
                                {product.imagePreview ? <Image src={product.imagePreview} alt={product.name} width={48} height={48} className="h-full w-full object-cover"/> : <Package className="h-full w-full text-muted-foreground/30 p-2" />}
                            </div>
                            <div>
                                <p className="font-medium text-sm">{product.name}</p>
                                <p className="text-xs text-primary font-bold">{formatCurrency(product.salePrice || product.value)}</p>
                            </div>
                            </div>
                            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full">
                                <Plus size={16} />
                            </Button>
                        </div>
                        ))}
                        </div>
                    </ScrollArea>
                </div>

                {/* Order Summary & Client */}
                <div className="flex flex-col">
                    <ScrollArea className="flex-1">
                         <div className="p-6 space-y-6">
                            <div className="space-y-4">
                            <h4 className="font-semibold text-foreground">Cliente</h4>
                             {selectedClient ? (
                                <div className="flex items-center justify-between rounded-md border p-3 bg-muted/50">
                                    <div className="flex items-center gap-3">
                                        <User className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <p className="font-medium">{selectedClient.name}</p>
                                            <p className="text-xs text-muted-foreground">{selectedClient.email}</p>
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedClient(null)}>
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                             ) : (
                                <div>
                                    <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                    <Input 
                                        placeholder="Buscar cliente por nombre o email..." 
                                        value={clientSearchTerm}
                                        onChange={e => setClientSearchTerm(e.target.value)}
                                        className="pl-10"
                                    />
                                    </div>
                                     {debouncedClientSearchTerm && (
                                        <div className="border rounded-md mt-2 max-h-40 overflow-y-auto">
                                            {isLoadingClients ? <p className="p-2 text-sm text-muted-foreground">Buscando...</p> : 
                                            filteredClients.length > 0 ? filteredClients.map(client => (
                                                <div key={client.id} className="p-2 hover:bg-muted cursor-pointer" onClick={() => {setSelectedClient(client); setClientSearchTerm('');}}>
                                                    <p className="font-medium text-sm">{client.name}</p>
                                                    <p className="text-xs text-muted-foreground">{client.email}</p>
                                                </div>
                                            )) : <p className="p-2 text-sm text-muted-foreground">No se encontraron clientes.</p>}
                                        </div>
                                     )}
                                </div>
                             )}
                            </div>
                            
                            <Separator />

                            <div>
                                <h4 className="font-semibold text-foreground mb-3">Productos Seleccionados</h4>
                                {cart.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded border border-dashed">
                                    Aún no has agregado productos
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                    {cart.map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-center text-sm">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold">{item.quantity}x</span>
                                            <span className="text-muted-foreground truncate max-w-[150px]">{item.title}</span>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span>{formatCurrency(item.price * item.quantity)}</span>
                                            <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => removeFromCart(item.productId)}>
                                                <Trash2 size={14} />
                                            </Button>
                                        </div>
                                        </div>
                                    ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </ScrollArea>

                    <DialogFooter className="p-6 bg-muted/50 border-t flex-col sm:flex-col sm:space-x-0 gap-2">
                        <div className="flex justify-between items-center w-full">
                        <span className="text-muted-foreground">Total a Pagar</span>
                        <span className="text-2xl font-bold">{formatCurrency(totalAmount)}</span>
                        </div>
                        <Button onClick={handleSubmit} disabled={loading || !selectedClient} className="w-full" size="lg">
                            {loading ? <Loader2 className="animate-spin mr-2"/> : null}
                            {loading ? 'Procesando...' : 'Confirmar Venta'}
                        </Button>
                    </DialogFooter>
                </div>

            </div>
        </DialogContent>
    </Dialog>
  );
};
