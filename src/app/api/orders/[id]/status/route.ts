
import { NextResponse } from 'next/server';
import { initAdmin } from '@/firebase/server';
import { getFirestore } from 'firebase-admin/firestore';
import sgMail from '@sendgrid/mail';
import { defaultEmailTemplates } from '@/lib/data/email-templates';

// Configurar SendGrid
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

export async function POST(
    request: Request, 
    context: { params: Promise<{ id: string }> | { id: string } }
) {
    try {
        // Extraer params y manejar tanto Promise como objeto directo
        const params = await Promise.resolve(context.params);
        const orderId = params?.id;
        
        const { status, email, customerName, userId } = await request.json();
        
        console.log('📝 [STATUS UPDATE] Datos recibidos:', {
            orderId,
            status,
            userId,
            email
        });
        
        // Validaciones
        if (!orderId) {
            console.error('❌ [STATUS UPDATE] Falta orderId en params');
            return NextResponse.json({ error: 'Falta el orderId' }, { status: 400 });
        }

        if (!userId) {
            console.error('❌ [STATUS UPDATE] Falta userId en body');
            return NextResponse.json({ error: 'Falta el userId para localizar el pedido' }, { status: 400 });
        }
        
        // 1. Inicializar Admin SDK
        const app = await initAdmin();
        const adminDb = getFirestore(app);

        // 2. Actualizar el estado en Firestore
        // Path: users/{userId}/orders/{orderId}
        console.log(`🔄 [STATUS UPDATE] Actualizando orden: users/${userId}/orders/${orderId} a estado: ${status}`);
        const orderRef = adminDb.collection('users').doc(userId).collection('orders').doc(orderId);
        await orderRef.update({ status });

        // 3. Preparar envío de correo
        let templateId = '';
        switch (status) {
            case 'pagado': templateId = 'order-confirmation'; break;
            case 'preparando': templateId = 'order_processing'; break;
            case 'enviado': templateId = 'order_out_for_delivery'; break;
            case 'entregado': templateId = 'order_delivered'; break;
            case 'cancelado': templateId = 'order_cancelled'; break;
        }

        if (templateId) {
            const template = defaultEmailTemplates.find(t => t.id === templateId);
            
            if (template) {
                // Reemplazar variables básicas
                // Nota: Para un reemplazo más robusto, se recomendaría una función de utilidad,
                // pero seguiremos la lógica simple solicitada.
                let html = template.htmlContent
                    .replace('{{name}}', customerName || 'Cliente')
                    .replace('{{orderId}}', orderId.substring(0, 8));
                
                const subject = template.subject.replace('{{orderId}}', orderId.substring(0, 8));

                // Lógica de envío (similar a /api/send-email)
                if (!process.env.SENDGRID_API_KEY || !process.env.SENDGRID_FROM_EMAIL) {
                    console.log('--- MODO DE SIMULACIÓN DE CORREO (API STATUS) ---');
                    console.log(`Para: ${email}`);
                    console.log(`Asunto: ${subject}`);
                    // No enviamos real, pero retornamos éxito
                } else {
                     const msg = {
                        to: email,
                        from: process.env.SENDGRID_FROM_EMAIL,
                        subject: subject,
                        html: html,
                    };
                    await sgMail.send(msg);
                }
            }
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Error actualizando pedido:", error);
        return NextResponse.json({ error: 'Error al actualizar pedido: ' + error.message }, { status: 500 });
    }
}
