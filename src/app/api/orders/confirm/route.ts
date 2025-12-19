import { NextRequest, NextResponse } from 'next/server';
import { initAdmin } from '@/firebase/server';
import { getFirestore } from 'firebase-admin/firestore';
import { sendOrderConfirmationEmail } from '@/lib/email/sendgrid';

export async function POST(request: NextRequest) {
    console.log('🔵 [API] Petición recibida en /api/orders/confirm');
    
    try {
        const body = await request.json();
        console.log('📦 [API] Body parseado:', body);

        const { paymentId, userId } = body;
        
        // Validar datos requeridos
        if (!userId || !paymentId) {
            console.error('❌ [API] Datos incompletos');
            return NextResponse.json({ 
                success: false, 
                error: 'Datos incompletos: se requiere userId y paymentId' 
            }, { status: 400 });
        }

        console.log('🔧 [API] Verificando pago con Mercado Pago...');
        
        // Verificar el pago con Mercado Pago
        const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
            headers: {
                'Authorization': `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`
            }
        });

        if (!mpResponse.ok) {
            console.error('❌ [API] Error al consultar Mercado Pago');
            return NextResponse.json({ 
                success: false, 
                error: 'No se pudo verificar el pago con Mercado Pago' 
            }, { status: 500 });
        }

        const payment = await mpResponse.json();
        console.log('💰 [API] Estado del pago:', payment.status);
        console.log('📋 [API] External reference:', payment.external_reference);

        // Verificar que el pago fue aprobado
        if (payment.status !== 'approved') {
            console.error(`❌ [API] Pago no aprobado: ${payment.status}`);
            return NextResponse.json({ 
                success: false, 
                error: `El pago no fue aprobado (estado: ${payment.status})` 
            }, { status: 400 });
        }

        const orderId = payment.external_reference;

        if (!orderId) {
            console.error('❌ [API] No se encontró external_reference en el pago');
            return NextResponse.json({ 
                success: false, 
                error: 'No se encontró el ID del pedido en el pago' 
            }, { status: 400 });
        }

        console.log('🔧 [API] Inicializando Firebase Admin...');
        const app = await initAdmin();
        const db = getFirestore(app);
        console.log('✅ [API] Firebase Admin inicializado');

        console.log('🔄 [API] Iniciando transacción...');
        await db.runTransaction(async (t) => {
            // 1. Obtener el pedido
            console.log('  📋 [TX] Obteniendo pedido...');
            const orderRef = db.collection('users').doc(userId).collection('orders').doc(orderId);
            const orderDoc = await t.get(orderRef);
            
            if (!orderDoc.exists) {
                throw new Error(`Pedido no encontrado: ${orderId}`);
            }

            const orderData = orderDoc.data();
            console.log('  ✅ [TX] Pedido encontrado:', orderData?.status);
            console.log('  🔍 [TX] paymentId actual:', orderData?.paymentId, 'vs nuevo:', paymentId);

            // 🔒 IDEMPOTENCIA: Verificar si ya fue procesado con este paymentId
            // Convertir ambos a string para comparación segura
            const existingPaymentId = orderData?.paymentId?.toString();
            const newPaymentId = paymentId.toString();
            
            if (existingPaymentId === newPaymentId) {
                console.log('  ✅ [TX] Pedido ya procesado con este paymentId, confirmando');
                return; // Ya fue procesado correctamente
            }

            // Verificar si ya fue procesado con OTRO paymentId (duplicado)
            if (orderData?.status === 'pagado' && existingPaymentId && existingPaymentId !== newPaymentId) {
                console.log('  ⚠️ [TX] Pedido ya pagado con otro paymentId, rechazando');
                throw new Error('Esta orden ya fue pagada con otro método de pago');
            }

            // 2. ⚠️ NO DESCONTAMOS STOCK AQUÍ
            // El stock se descuenta SOLO en el webhook para evitar duplicación
            // Esta ruta solo confirma al usuario que su pago fue exitoso
            console.log('  ℹ️ [TX] Stock será descontado por webhook (si no lo hizo ya)');

            // 3. Actualizar el pedido a "pagado"
            console.log('  💾 [TX] Actualizando estado del pedido...');
            t.update(orderRef, {
                status: 'pagado',
                paymentId: newPaymentId,
                paidAt: new Date().toISOString(),
                confirmedByUser: true, // Marca que el usuario vio la confirmación
            });
            console.log('  ✅ [TX] Pedido actualizado a pagado');

            // 4. Cancelar otros pedidos pendientes del mismo usuario (evitar duplicados)
            console.log('  🧹 [TX] Buscando y cancelando otros pedidos pendientes...');
            const pendingOrdersSnapshot = await db
                .collection('users')
                .doc(userId)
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
                console.log(`  ✅ [TX] ${canceledCount} pedido(s) pendiente(s) cancelado(s)`);
            }
        });

        console.log(`✅ [API] Pedido ${orderId} confirmado exitosamente`);
        
        // Enviar email de confirmación
        console.log('📧 [API] Enviando email de confirmación...');
        try {
            // Obtener la plantilla de email desde Firestore
            const templateRef = db.collection('email_templates').doc('order-confirmation');
            const templateDoc = await templateRef.get();
            
            if (!templateDoc.exists) {
                console.warn('⚠️ [API] No se encontró la plantilla order-confirmation');
            } else {
                const emailTemplate = templateDoc.data() as { subject: string; htmlContent: string; status: string };
                
                // Solo enviar si la plantilla está activa
                if (emailTemplate.status === 'active') {
                    // Obtener datos del usuario
                    const userRef = db.collection('users').doc(userId);
                    const userDoc = await userRef.get();
                    const userData = userDoc.data();

                    // Obtener datos de la orden actualizada
                    const orderRef = db.collection('users').doc(userId).collection('orders').doc(orderId);
                    const updatedOrderDoc = await orderRef.get();
                    const orderData = updatedOrderDoc.data();

                    if (userData?.email && orderData) {
                        await sendOrderConfirmationEmail(emailTemplate, {
                            to: userData.email,
                            customerName: userData.name || userData.email,
                            orderId: orderId,
                            orderDate: new Date(orderData.createdAt).toLocaleDateString('es-CL'),
                            items: orderData.items || [],
                            total: orderData.total || 0,
                            shippingAddress: orderData.shippingAddress
                        });
                        console.log('✅ [API] Email enviado correctamente');
                    } else {
                        console.warn('⚠️ [API] No se pudo enviar email: falta email o datos de orden');
                    }
                } else {
                    console.log('ℹ️ [API] Plantilla de email inactiva, no se enviará email');
                }
            }
        } catch (emailError) {
            // No fallar la confirmación si el email falla
            console.error('⚠️ [API] Error enviando email (no crítico):', emailError);
        }
        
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
