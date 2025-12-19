import { NextRequest, NextResponse } from 'next/server';
import { initAdmin } from '@/firebase/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

export async function POST(request: NextRequest) {
    console.log('🔵 [API] Petición recibida en /api/orders/confirm-payment');
    
    try {
        const body = await request.json();
        console.log('📦 [API] Body parseado:', body);

        const { orderId, userId, paymentId } = body;
        
        // Validar datos requeridos
        if (!userId || !paymentId || !orderId) {
            console.error('❌ [API] Datos incompletos');
            return NextResponse.json({ 
                success: false, 
                error: 'Datos incompletos: se requiere userId, paymentId y orderId' 
            }, { status: 400 });
        }

        console.log('🔧 [API] Inicializando Firebase Admin...');
        const app = await initAdmin();
        const db = getFirestore(app);
        console.log('✅ [API] Firebase Admin inicializado');

        console.log('🔄 [API] Iniciando transacción...');
        await db.runTransaction(async (t) => {
            // 1. Obtener el pedido pendiente
            console.log('  📋 [TX] Obteniendo pedido pendiente...');
            const orderRef = db.collection('users').doc(userId).collection('orders').doc(orderId);
            const orderDoc = await t.get(orderRef);
            
            if (!orderDoc.exists) {
                throw new Error(`Pedido no encontrado: ${orderId}`);
            }

            const orderData = orderDoc.data();
            console.log('  ✅ [TX] Pedido encontrado:', orderData?.status);

            // 2. Obtener los items del pedido
            console.log('  📦 [TX] Obteniendo items del pedido...');
            const itemsSnapshot = await orderRef.collection('items').get();
            const items = itemsSnapshot.docs.map(doc => doc.data());
            console.log(`  ✅ [TX] ${items.length} items encontrados`);

            // 3. Verificar y descontar stock
            console.log('  📋 [TX] Verificando stock...');
            for (const item of items) {
                const productRef = db.collection('products').doc(item.productId || item.variantId);
                const doc = await t.get(productRef);
                
                if (!doc.exists) {
                    throw new Error(`Producto no encontrado: ${item.name || item.title}`);
                }
                
                const currentStock = doc.data()?.stock || 0;
                if (currentStock < item.quantity) {
                     throw new Error(`Stock insuficiente para ${item.name || item.title} (Disponible: ${currentStock}, Solicitado: ${item.quantity})`);
                }
            }
            console.log('  ✅ [TX] Stock verificado');

            console.log('  📉 [TX] Descontando stock...');
            for (const item of items) {
                const productRef = db.collection('products').doc(item.productId || item.variantId);
                t.update(productRef, { stock: FieldValue.increment(-item.quantity) });
            }
            console.log('  ✅ [TX] Stock descontado');

            // 4. Actualizar el pedido a "pagado"
            console.log('  💾 [TX] Actualizando estado del pedido...');
            t.update(orderRef, {
                status: 'pagado',
                paymentId: paymentId,
                paidAt: new Date().toISOString()
            });
            console.log('  ✅ [TX] Pedido actualizado a pagado');
        });

        console.log(`✅ [API] Pedido ${orderId} confirmado y stock descontado`);
        return NextResponse.json({ success: true, orderId: orderId });
        
    } catch (error: any) {
        console.error("❌ [API] Error confirmando pago:", error);
        console.error("❌ [API] Stack trace:", error.stack);
        return NextResponse.json({ 
            success: false, 
            error: error.message || 'Error desconocido al procesar el pedido' 
        }, { status: 500 });
    }
}
