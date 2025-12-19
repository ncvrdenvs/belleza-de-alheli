/**
 * Script temporal para verificar el estado de las órdenes en Firestore
 * Este script ayuda a diagnosticar por qué los productos más vendidos no se muestran
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collectionGroup, getDocs } from 'firebase/firestore';

// Este script debe ejecutarse en el navegador (consola del navegador)
// o como un endpoint temporal en Next.js

async function checkOrders() {
  const firestore = getFirestore();
  
  console.log('🔍 Verificando órdenes en Firestore...');
  
  const ordersQuery = collectionGroup(firestore, 'orders');
  const ordersSnap = await getDocs(ordersQuery);
  
  console.log(`📦 Total de órdenes encontradas: ${ordersSnap.size}`);
  
  ordersSnap.forEach((doc) => {
    const order = doc.data();
    console.log('-------------------');
    console.log('📋 Orden ID:', doc.id);
    console.log('💰 Total:', order.total);
    console.log('📅 Estado:', order.status);
    console.log('🛒 Tiene items en documento:', !!order.items);
    console.log('🛒 Items:', order.items);
    console.log('-------------------');
  });
}

// Para ejecutar en la consola del navegador:
// Abre la consola en Chrome DevTools (F12)
// Copia y pega esta función y luego ejecuta: checkOrders()

export { checkOrders };
