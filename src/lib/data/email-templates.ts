
import type { EmailTemplate } from '@/types';

export const defaultEmailTemplates: EmailTemplate[] = [
    {
        id: 'welcome',
        name: 'Bienvenida a Nuevos Clientes',
        description: 'Se envía a los nuevos clientes cuando se registran en la tienda.',
        subject: '¡Bienvenido/a a Belleza de Alhelí!',
        htmlContent: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6;">
            <h1 style="color: #333;">¡Hola {{name}}!</h1>
            <p>Te damos la más cordial bienvenida a <strong>Belleza de Alhelí</strong>.</p>
            <p>Estamos muy contentos de que te unas a nuestra comunidad. Explora nuestra colección de productos de belleza y encuentra tus nuevos favoritos.</p>
            <p>Puedes iniciar sesión con tu correo electrónico y la siguiente contraseña temporal: <strong>{{password}}</strong></p>
            <p>Te recomendamos cambiarla después de tu primer inicio de sesión.</p>
            <p>Si tienes alguna pregunta, no dudes en contactarnos.</p>
            <br/>
            <p>Con cariño,</p>
            <p>El equipo de Belleza de Alhelí</p>
          </div>
        `,
        status: 'active',
    },
    {
        id: 'order-confirmation',
        name: 'Confirmación de Pedido',
        description: 'Se envía a los clientes después de que completan una compra.',
        subject: 'Confirmación de tu pedido #{{orderId}}',
        htmlContent: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4a5568; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
    .content { background-color: white; padding: 30px; border: 1px solid #ddd; }
    .footer { background-color: #f7fafc; padding: 15px; text-align: center; border-radius: 0 0 5px 5px; font-size: 12px; color: #666; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th { background-color: #f7fafc; padding: 10px; text-align: left; }
    td { padding: 8px; border-bottom: 1px solid #eee; }
    .total-row { font-weight: bold; background-color: #f7fafc; }
    .info-box { background-color: #f7fafc; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .shipping-box { margin-top: 20px; padding: 15px; background-color: #f9f9f9; border-radius: 5px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">¡Gracias por tu compra!</h1>
    </div>
    <div class="content">
      <p>Hola <strong>{{name}}</strong>,</p>
      <p>Hemos recibido tu pedido y está siendo procesado. A continuación encontrarás los detalles:</p>
      
      <div class="info-box">
        <p><strong>Número de Pedido:</strong> {{orderId}}</p>
        <p><strong>Fecha:</strong> {{orderDate}}</p>
      </div>

      <h3>Resumen del Pedido:</h3>
      {{itemsTable}}

      {{shippingAddress}}

      <p style="margin-top: 30px;">Si tienes alguna pregunta sobre tu pedido, no dudes en contactarnos.</p>
    </div>
    <div class="footer">
      <p>Belleza de Alheli - © ${new Date().getFullYear()}</p>
      <p>Este es un correo automático, por favor no responder.</p>
    </div>
  </div>
</body>
</html>
        `,
        status: 'active',
    },
    {
        id: 'order-shipped',
        name: 'Envío de Pedido',
        description: 'Notifica a los clientes que su pedido ha sido enviado.',
        subject: '¡Tu pedido #{{orderId}} está en camino!',
        htmlContent: `
         <div style="font-family: Arial, sans-serif; line-height: 1.6;">
            <h1 style="color: #333;">¡Buenas noticias, {{name}}!</h1>
            <p>Tu pedido <strong>#{{orderId}}</strong> ha sido enviado y está en camino.</p>
            <p>Puedes seguir el estado de tu envío con el siguiente número de seguimiento: <strong>{{trackingNumber}}</strong>.</p>
            <br/>
            <p>¡Esperamos que disfrutes tus productos!</p>
            <p>El equipo de Belleza de Alhelí</p>
          </div>
        `,
        status: 'active',
    },
    {
        id: 'password-reset',
        name: 'Recuperación de Contraseña',
        description: 'Se envía cuando un usuario solicita restablecer su contraseña.',
        subject: 'Restablece tu contraseña de Belleza de Alhelí',
        htmlContent: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6;">
            <h1 style="color: #333;">Restablecer Contraseña</h1>
            <p>Hola {{name}},</p>
            <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta. Haz clic en el enlace de abajo para continuar.</p>
            <p style="margin: 20px 0;"><a href="{{resetLink}}" style="background-color: #D91A5D; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Restablecer Contraseña</a></p>
            <p>Si no solicitaste este cambio, puedes ignorar este correo electrónico.</p>
            <br/>
            <p>El equipo de Belleza de Alhelí</p>
          </div>
        `,
        status: 'active',
    },
    {
        id: 'order_processing',
        name: 'Preparando tu Pedido',
        description: 'Se envía cuando estás empaquetando los productos.',
        subject: '¡Manos a la obra! Estamos preparando tu cajita 💄',
        status: 'active',
        htmlContent: `Hola {{name}},<br/><br/>¡Buenas noticias! Hemos confirmado tu pago y nuestro equipo ya está seleccionando tus productos con mucho cuidado.<br/><br/>Estamos preparando tu pedido #{{orderId}} para que llegue perfecto a tus manos. Te avisaremos en cuanto la paquetería lo recoja.<br/><br/>Gracias por brillar con Alhelí.`
    },
    {
        id: 'order_out_for_delivery',
        name: 'En Reparto',
        description: 'Avisa al cliente que su pedido llega hoy.',
        subject: '¡Hoy es el día! Tu pedido está cerca 🚚',
        status: 'active',
        htmlContent: `¡Hola {{name}}!<br/><br/>Pon atención al timbre o al teléfono. Tu pedido #{{orderId}} está en reparto y debería llegar en el transcurso del día.<br/><br/>Recuerda tener a mano tu identificación si es necesario.<br/><br/>¡Qué emoción!`
    },
    {
        id: 'order_delivered',
        name: 'Pedido Entregado',
        description: 'Confirmación de entrega exitosa y solicitud de reseña.',
        subject: '¡Tu pedido ha sido entregado! ✨',
        status: 'active',
        htmlContent: `Hola {{name}},<br/><br/>El sistema nos indica que tu pedido #{{orderId}} ya está en tus manos.<br/><br/>Esperamos que ames tus nuevos productos. ¿Te animas a subir una historia etiquetándonos? Nos encantaría verte usándolos.<br/><br/>Si tuviste algún problema con la entrega, por favor responde a este correo.`
    },
    {
        id: 'payment_pending',
        name: 'Pago Pendiente / Fallido',
        description: 'Recordatorio para completar el pago.',
        subject: 'Tu bolsa de maquillaje te espera... 🕒',
        status: 'active',
        htmlContent: `Hola {{name}},<br/><br/>Notamos que intentaste realizar una compra del pedido #{{orderId}} pero el pago no se completó o está pendiente de validación.<br/><br/>Hemos guardado tus productos por 24 horas. Puedes reintentar el pago haciendo clic aquí: <a href="{{paymentLink}}">Completar Pago</a>.<br/><br/>Si ya pagaste mediante transferencia, por favor envíanos el comprobante.`
    },
    {
        id: 'order_cancelled',
        name: 'Pedido Cancelado',
        description: 'Notificación de cancelación y reembolso.',
        subject: 'Actualización sobre tu pedido #{{orderId}}',
        status: 'active',
        htmlContent: `Hola {{name}},<br/><br/>Te informamos que tu pedido #{{orderId}} ha sido cancelado.<br/><br/>Motivo: {{cancellationReason}}<br/><br/>Si corresponde un reembolso, este se verá reflejado en tu cuenta en los próximos 3 a 5 días hábiles.<br/><br/>Lamentamos los inconvenientes,<br/>El equipo de Alhelí.`
    }
];
