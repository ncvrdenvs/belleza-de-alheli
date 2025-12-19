/**
 * Utilidad para limpiar órdenes pendientes abandonadas
 * 
 * IMPORTANTE: Esta función está diseñada para ejecutarse como una Cloud Function
 * o como un cron job periódico.
 * 
 * Limpia órdenes que permanecen en estado "pendiente" por más de 24 horas,
 * lo que indica que el usuario abandonó el proceso de pago.
 */

import { initAdmin } from '@/firebase/server';
import { getFirestore } from 'firebase-admin/firestore';

const PENDING_ORDER_TIMEOUT_HOURS = 24;

export async function cleanupPendingOrders() {
    console.log('🧹 [CLEANUP] Iniciando limpieza de órdenes pendientes...');
    
    try {
        const app = await initAdmin();
        const db = getFirestore(app);
        
        // Calcular timestamp de corte (24 horas atrás)
        const cutoffTime = new Date();
        cutoffTime.setHours(cutoffTime.getHours() - PENDING_ORDER_TIMEOUT_HOURS);
        const cutoffISO = cutoffTime.toISOString();
        
        console.log(`🕐 [CLEANUP] Buscando órdenes pendientes antes de: ${cutoffISO}`);
        
        // Buscar todas las órdenes pendientes antiguas
        const usersSnapshot = await db.collection('users').get();
        let totalCleaned = 0;
        
        for (const userDoc of usersSnapshot.docs) {
            const ordersRef = db.collection('users').doc(userDoc.id).collection('orders');
            
            // Buscar órdenes pendientes antiguas
            const pendingOrders = await ordersRef
                .where('status', '==', 'pendiente')
                .where('createdAt', '<', cutoffISO)
                .get();
            
            if (pendingOrders.empty) continue;
            
            console.log(`📋 [CLEANUP] Usuario ${userDoc.id}: ${pendingOrders.size} órdenes pendientes antiguas`);
            
            // Eliminar cada orden pendiente antigua
            const batch = db.batch();
            
            for (const orderDoc of pendingOrders.docs) {
                const orderId = orderDoc.id;
                const orderData = orderDoc.data();
                
                console.log(`  🗑️ Eliminando orden ${orderId} (creada: ${orderData.createdAt})`);
                
                // Eliminar items de la orden
                const itemsSnapshot = await orderDoc.ref.collection('items').get();
                itemsSnapshot.docs.forEach(itemDoc => {
                    batch.delete(itemDoc.ref);
                });
                
                // Eliminar la orden
                batch.delete(orderDoc.ref);
                totalCleaned++;
            }
            
            await batch.commit();
        }
        
        console.log(`✅ [CLEANUP] Limpieza completada: ${totalCleaned} órdenes eliminadas`);
        return { success: true, cleaned: totalCleaned };
        
    } catch (error: any) {
        console.error('❌ [CLEANUP] Error:', error);
        return { success: false, error: error.message };
    }
}

// Para ejecutar manualmente (desarrollo/testing):
// import { cleanupPendingOrders } from '@/lib/cleanup-pending-orders';
// cleanupPendingOrders();

// Para Cloud Function (producción):
// export const scheduledCleanup = functions.pubsub
//     .schedule('every 24 hours')
//     .onRun(async (context) => {
//         return await cleanupPendingOrders();
//     });
