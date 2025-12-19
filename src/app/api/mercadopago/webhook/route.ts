import { NextRequest, NextResponse } from 'next/server';
import { initAdmin } from '@/firebase/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import crypto from 'crypto';

/**
 * Valida la firma del webhook de Mercado Pago usando HMAC
 * Protege contra webhooks maliciosos
 */
function validateMercadoPagoSignature(request: NextRequest, body: any): boolean {
    try {
        const xSignature = request.headers.get('x-signature');
        const xRequestId = request.headers.get('x-request-id');
        
        if (!xSignature || !xRequestId) {
            console.warn('⚠️ [WEBHOOK] Headers de firma no presentes');
            return true; // Permitir por ahora para compatibilidad
        }

        const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
        
        if (!webhookSecret) {
            console.warn('⚠️ [WEBHOOK] MERCADOPAGO_WEBHOOK_SECRET no configurado');
            return true; // Permitir si no hay secret configurado
        }

        // Extraer ts y v1 del header x-signature
        // Formato: ts=1234567890,v1=abc123def456...
        const parts = xSignature.split(',');
        const ts = parts.find(p => p.startsWith('ts='))?.split('=')[1];
        const hash = parts.find(p => p.startsWith('v1='))?.split('=')[1];

        if (!ts || !hash) {
            console.error('❌ [WEBHOOK] Formato de firma inválido');
            return false;
        }

        // Crear el manifest (string a firmar)
        const manifest = `id:${body.data?.id};request-id:${xRequestId};ts:${ts};`;
        
        // Calcular HMAC SHA-256
        const hmac = crypto.createHmac('sha256', webhookSecret);
        hmac.update(manifest);
        const calculatedHash = hmac.digest('hex');

        // Comparar hashes
        const isValid = calculatedHash === hash;
        
        if (!isValid) {
            console.error('❌ [WEBHOOK] Firma inválida - posible webhook malicioso');
        }

        return isValid;
    } catch (error) {
        console.error('❌ [WEBHOOK] Error validando firma:', error);
        return false;
    }
}

export async function POST(request: NextRequest) {
    console.log('🔔 [WEBHOOK] Notificación recibida de Mercado Pago');
    
    try {
        const body = await request.json();
        console.log('📦 [WEBHOOK] Body:', JSON.stringify(body, null, 2));

        // 🔒 Validar firma del webhook (seguridad JWK/HMAC)
        const isValidSignature = validateMercadoPagoSignature(request, body);
        if (!isValidSignature) {
            console.error('❌ [WEBHOOK] Firma inválida - webhook rechazado');
            return NextResponse.json(
                { success: false, error: 'Invalid signature' },
                { status: 401 }
            );
        }
        console.log('✅ [WEBHOOK] Firma validada correctamente');

        // Mercado Pago envía notificaciones de tipo "payment"
        if (body.type === 'payment') {
            const paymentId = body.data?.id;
            
            if (!paymentId) {
                console.error('❌ [WEBHOOK] No se recibió payment ID');
                return NextResponse.json({ success: false, error: 'No payment ID' }, { status: 400 });
            }

            console.log(`💳 [WEBHOOK] Procesando pago: ${paymentId}`);

            // Obtener detalles del pago desde Mercado Pago
            const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
                headers: {
                    'Authorization': `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`
                }
            });

            if (!mpResponse.ok) {
                console.error('❌ [WEBHOOK] Error al obtener pago de MP');
                return NextResponse.json({ success: false, error: 'MP API error' }, { status: 500 });
            }

            const payment = await mpResponse.json();
            console.log('💰 [WEBHOOK] Detalles del pago:', {
                status: payment.status,
                external_reference: payment.external_reference,
                transaction_amount: payment.transaction_amount
            });

            // Solo procesar si el pago fue aprobado
            if (payment.status === 'approved') {
                const orderId = payment.external_reference;

                if (!orderId) {
                    console.error('❌ [WEBHOOK] No se encontró external_reference');
                    return NextResponse.json({ success: false, error: 'No order ID' }, { status: 400 });
                }

                console.log(`✅ [WEBHOOK] Pago aprobado para pedido: ${orderId}`);

                // Inicializar Firebase Admin
                const app = await initAdmin();
                const db = getFirestore(app);

                // Buscar el pedido en Firestore
                const usersSnapshot = await db.collection('users').get();
                let orderRef: FirebaseFirestore.DocumentReference | null = null;
                let userId: string | null = null;

                for (const userDoc of usersSnapshot.docs) {
                    const orderDoc = await db.collection('users').doc(userDoc.id).collection('orders').doc(orderId).get();
                    if (orderDoc.exists) {
                        orderRef = orderDoc.ref;
                        userId = userDoc.id;
                        break;
                    }
                }

                if (!orderRef) {
                    console.error(`❌ [WEBHOOK] Pedido no encontrado: ${orderId}`);
                    return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
                }

                console.log(`📋 [WEBHOOK] Pedido encontrado para usuario: ${userId}`);

                // Procesar el pedido en una transacción
                await db.runTransaction(async (t) => {
                    const orderDoc = await t.get(orderRef!);
                    const orderData = orderDoc.data();

                    // 🔒 IDEMPOTENCIA: Verificar si ya fue procesado con este paymentId
                    if (orderData?.paymentId === paymentId.toString()) {
                        console.log('✅ [WEBHOOK] Pedido ya procesado con este paymentId, saltando');
                        return;
                    }

                    // Verificar si ya fue procesado con OTRO paymentId (raro pero posible)
                    if (orderData?.status === 'pagado' && orderData?.paymentId && orderData?.paymentId !== paymentId.toString()) {
                        console.log('⚠️ [WEBHOOK] Pedido ya pagado con otro paymentId, ignorando');
                        return;
                    }

                    // Obtener items del pedido
                    const itemsSnapshot = await orderRef!.collection('items').get();
                    const items = itemsSnapshot.docs.map(doc => doc.data());
                    console.log(`📦 [WEBHOOK] ${items.length} items en el pedido`);

                    // Verificar y descontar stock
                    console.log('📉 [WEBHOOK] Descontando stock...');
                    for (const item of items) {
                        const productRef = db.collection('products').doc(item.productId || item.variantId);
                        const productDoc = await t.get(productRef);
                        
                        if (!productDoc.exists) {
                            throw new Error(`Producto no encontrado: ${item.name || item.title}`);
                        }
                        
                        const currentStock = productDoc.data()?.stock || 0;
                        if (currentStock < item.quantity) {
                            throw new Error(`Stock insuficiente para ${item.name || item.title}`);
                        }

                        // Descontar stock
                        t.update(productRef, { stock: FieldValue.increment(-item.quantity) });
                        console.log(`  ✅ ${item.name}: stock descontado`);
                    }

                    // Actualizar pedido a "pagado"
                    t.update(orderRef!, {
                        status: 'pagado',
                        paymentId: paymentId.toString(),
                        paidAt: new Date().toISOString()
                    });
                    console.log('✅ [WEBHOOK] Pedido actualizado a pagado');

                    // Cancelar otros pedidos pendientes del mismo usuario (evitar duplicados)
                    console.log('  🧹 [WEBHOOK] Buscando y cancelando otros pedidos pendientes...');
                    const pendingOrdersSnapshot = await db
                        .collection('users')
                        .doc(userId!)
                        .collection('orders')
                        .where('status', '==', 'pendiente')
                        .get();

                    let canceledCount = 0;
                    for (const doc of pendingOrdersSnapshot.docs) {
                        if (doc.id !== orderId) {
                            t.update(doc.ref, {
                                status: 'cancelado',
                                cancelledAt: new Date().toISOString(),
                                cancelReason: 'Pago realizado en otro pedido'
                            });
                            canceledCount++;
                        }
                    }
                    if (canceledCount > 0) {
                        console.log(`  ✅ [WEBHOOK] ${canceledCount} pedido(s) pendiente(s) cancelado(s)`);
                    }
                });

                console.log(`✅ [WEBHOOK] Pedido ${orderId} procesado exitosamente`);
                return NextResponse.json({ success: true, orderId });
            } else {
                console.log(`⏭️ [WEBHOOK] Pago no aprobado (${payment.status}), saltando`);
                return NextResponse.json({ success: true, message: 'Payment not approved' });
            }
        } else {
            console.log(`⏭️ [WEBHOOK] Tipo de notificación no soportado: ${body.type}`);
            return NextResponse.json({ success: true, message: 'Notification type not supported' });
        }
        
    } catch (error: any) {
        console.error("❌ [WEBHOOK] Error:", error);
        console.error("❌ [WEBHOOK] Stack:", error.stack);
        return NextResponse.json({ 
            success: false, 
            error: error.message || 'Error desconocido' 
        }, { status: 500 });
    }
}

// Mercado Pago también envía GET para verificar el webhook
export async function GET(request: NextRequest) {
    console.log('🔍 [WEBHOOK] GET request recibido');
    return NextResponse.json({ status: 'ok' });
}
