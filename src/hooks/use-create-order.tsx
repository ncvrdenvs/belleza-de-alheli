'use client';
import { useState } from 'react';
import { useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, doc, runTransaction, serverTimestamp, writeBatch } from 'firebase/firestore';
import type { Order } from '@/types';

export const useCreateOrder = () => {
  const firestore = useFirestore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const createOrder = async (userId: string, orderData: Omit<Order, 'id' | 'createdAt' | 'date'>) => {
    if (!firestore) {
      setError("La base de datos no está disponible.");
      return null;
    }
    if (!userId) {
        setError("Se requiere un ID de usuario para crear el pedido.");
        return null;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const newOrderRef = doc(collection(firestore, 'users', userId, 'orders'));

      await runTransaction(firestore, async (transaction) => {
        const productReads: { ref: any, newStock: number }[] = [];
        
        for (const item of orderData.items) {
            const productRef = doc(firestore, 'products', item.productId);
            const productDoc = await transaction.get(productRef);
            
            if (!productDoc.exists()) {
                throw new Error(`El producto con ID ${item.productId} no existe.`);
            }
            
            const currentStock = productDoc.data().stock;
            
            if (currentStock < item.quantity) {
                throw new Error(`Stock insuficiente para: ${item.title}. Disponible: ${currentStock}`);
            }

            productReads.push({ ref: productRef, newStock: currentStock - item.quantity });
        }
        
        const { items, ...orderDocData } = orderData;

        transaction.set(newOrderRef, {
            ...orderDocData,
            customerId: userId,
            id: newOrderRef.id,
            createdAt: serverTimestamp(),
            date: serverTimestamp(),
            status: 'pagado',
        });
        
        const itemsRef = collection(newOrderRef, 'items');
        orderData.items.forEach(item => {
            const newItemRef = doc(itemsRef);
            transaction.set(newItemRef, { ...item, id: newItemRef.id });
        });

        productReads.forEach((prod) => {
            transaction.update(prod.ref, { stock: prod.newStock });
        });
      });

      setSuccess(true);
      return newOrderRef.id;

    } catch (err: any) {
      console.error("Error en transacción:", err);
      setError(err.message);
      errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `users/${userId}/orders`,
          operation: 'create',
          requestResourceData: orderData,
      }));
      return null;
    } finally {
        setLoading(false);
    }
  };

  return { createOrder, loading, error, success };
};
