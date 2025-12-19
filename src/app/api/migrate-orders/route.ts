import { NextRequest, NextResponse } from 'next/server';
import { initAdmin } from '@/firebase/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

/**
 * Endpoint temporal para migrar órdenes existentes
 * Este endpoint copia los items de la subcolección al documento principal
 * 
 * IMPORTANTE: Este es un endpoint de desarrollo/migración
 * Debe ser removido o protegido en producción
 */
export async function POST(request: NextRequest) {
    try {
        console.log('🔧 [MIGRATE] Iniciando migración de órdenes...');
        
        const app = await initAdmin();
        const db = getFirestore(app);
        
        // Obtener todas las órdenes usando collectionGroup
        const ordersSnapshot = await db.collectionGroup('orders').get();
        
        console.log(`📦 [MIGRATE] Encontradas ${ordersSnapshot.size} órdenes`);
        
        let migratedCount = 0;
        let skippedCount = 0;
        const errors: string[] = [];
        
        for (const orderDoc of ordersSnapshot.docs) {
            try {
                const orderData = orderDoc.data();
                
                // Si la orden ya tiene items, saltarla
                if (orderData.items && Array.isArray(orderData.items) && orderData.items.length > 0) {
                    console.log(`⏭️ [MIGRATE] Orden ${orderDoc.id} ya tiene items, saltando...`);
                    skippedCount++;
                    continue;
                }
                
                // Obtener items de la subcolección
                const itemsSnapshot = await orderDoc.ref.collection('items').get();
                
                if (itemsSnapshot.empty) {
                    console.log(`⚠️ [MIGRATE] Orden ${orderDoc.id} no tiene items en subcolección`);
                    skippedCount++;
                    continue;
                }
                
                // Convertir items a array
                const items = itemsSnapshot.docs.map(itemDoc => ({
                    id: itemDoc.id,
                    ...itemDoc.data()
                }));
                
                // Actualizar el documento de la orden con los items
                await orderDoc.ref.update({
                    items: items
                });
                
                console.log(`✅ [MIGRATE] Orden ${orderDoc.id} migrada con ${items.length} items`);
                migratedCount++;
                
            } catch (error: any) {
                const errorMsg = `Error migrando orden ${orderDoc.id}: ${error.message}`;
                console.error(`❌ [MIGRATE] ${errorMsg}`);
                errors.push(errorMsg);
            }
        }
        
        const result = {
            success: true,
            message: 'Migración completada',
            stats: {
                total: ordersSnapshot.size,
                migrated: migratedCount,
                skipped: skippedCount,
                errors: errors.length
            },
            errors: errors.length > 0 ? errors : undefined
        };
        
        console.log('✅ [MIGRATE] Migración completada:', result);
        
        return NextResponse.json(result);
        
    } catch (error: any) {
        console.error('❌ [MIGRATE] Error en migración:', error);
        return NextResponse.json({
            success: false,
            error: error.message
        }, { status: 500 });
    }
}

// Opcional: Endpoint GET para verificar órdenes sin migrar
export async function GET(request: NextRequest) {
    try {
        const app = await initAdmin();
        const db = getFirestore(app);
        
        const ordersSnapshot = await db.collectionGroup('orders').get();
        
        const ordersWithoutItems: any[] = [];
        const ordersWithItems: any[] = [];
        
        for (const orderDoc of ordersSnapshot.docs) {
            const orderData = orderDoc.data();
            const hasItems = orderData.items && Array.isArray(orderData.items) && orderData.items.length > 0;
            
            const orderInfo = {
                id: orderDoc.id,
                status: orderData.status,
                total: orderData.total,
                hasItems: hasItems,
                itemsCount: hasItems ? orderData.items.length : 0
            };
            
            if (hasItems) {
                ordersWithItems.push(orderInfo);
            } else {
                ordersWithoutItems.push(orderInfo);
            }
        }
        
        return NextResponse.json({
            success: true,
            stats: {
                total: ordersSnapshot.size,
                withItems: ordersWithItems.length,
                withoutItems: ordersWithoutItems.length
            },
            ordersWithoutItems,
            ordersWithItems
        });
        
    } catch (error: any) {
        console.error('❌ Error verificando órdenes:', error);
        return NextResponse.json({
            success: false,
            error: error.message
        }, { status: 500 });
    }
}
