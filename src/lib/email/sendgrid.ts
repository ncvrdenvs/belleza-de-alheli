import sgMail from '@sendgrid/mail';

// Inicializar SendGrid
sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

interface OrderEmailData {
  to: string;
  customerName: string;
  orderId: string;
  orderDate: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  total: number;
  shippingAddress?: {
    street: string;
    city: string;
    province: string;
    postalCode: string;
  };
}

/**
 * Reemplaza variables en una plantilla HTML
 */
function replaceVariables(template: string, variables: Record<string, string>): string {
  let result = template;
  
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    result = result.replace(regex, value || '');
  });
  
  return result;
}

/**
 * Genera la tabla HTML de items del pedido
 */
function generateItemsTable(items: Array<{name: string; quantity: number; price: number}>, total: number): string {
  const itemsHTML = items.map(item => `
    <tr>
      <td>${item.name}</td>
      <td style="text-align: center;">${item.quantity}</td>
      <td style="text-align: right;">$${item.price.toLocaleString('es-CL')}</td>
      <td style="text-align: right;">$${(item.quantity * item.price).toLocaleString('es-CL')}</td>
    </tr>
  `).join('');

  return `
    <table>
      <thead>
        <tr>
          <th>Producto</th>
          <th style="text-align: center;">Cantidad</th>
          <th style="text-align: right;">Precio Unit.</th>
          <th style="text-align: right;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
      <tfoot>
        <tr class="total-row">
          <td colspan="3" style="padding: 12px; text-align: right;">TOTAL:</td>
          <td style="padding: 12px; text-align: right;">$${total.toLocaleString('es-CL')}</td>
        </tr>
      </tfoot>
    </table>
  `;
}

/**
 * Genera el HTML de la dirección de envío
 */
function generateShippingHTML(shippingAddress?: {street: string; city: string; province: string; postalCode: string}): string {
  if (!shippingAddress) return '';
  
  return `
    <div class="shipping-box">
      <h3 style="margin-top: 0;">Dirección de Envío:</h3>
      <p style="margin: 5px 0;">${shippingAddress.street}</p>
      <p style="margin: 5px 0;">${shippingAddress.city}, ${shippingAddress.province}</p>
      <p style="margin: 5px 0;">CP: ${shippingAddress.postalCode}</p>
    </div>
  `;
}

/**
 * Envía un email de confirmación de pedido usando un template de Firestore
 */
export async function sendOrderConfirmationEmail(
  emailTemplate: { subject: string; htmlContent: string },
  data: OrderEmailData
) {
  const {
    to,
    customerName,
    orderId,
    orderDate,
    items,
    total,
    shippingAddress
  } = data;

  // Generar componentes dinámicos
  const itemsTable = generateItemsTable(items, total);
  const shippingHTML = generateShippingHTML(shippingAddress);

  // Variables para reemplazar en la plantilla
  const variables = {
    name: customerName,
    orderId: orderId,
    orderDate: orderDate,
    itemsTable: itemsTable,
    shippingAddress: shippingHTML,
    total: `$${total.toLocaleString('es-CL')}`
  };

  // Reemplazar variables en subject y contenido
  const subject = replaceVariables(emailTemplate.subject, variables);
  const htmlContent = replaceVariables(emailTemplate.htmlContent, variables);

  const msg = {
    to: to,
    from: {
      email: process.env.SENDGRID_FROM_EMAIL!,
      name: process.env.SENDGRID_FROM_NAME || 'Belleza de Alheli'
    },
    subject: subject,
    html: htmlContent,
  };

  try {
    await sgMail.send(msg);
    console.log('✅ Email enviado exitosamente a:', to);
    return { success: true };
  } catch (error: any) {
    console.error('❌ Error enviando email:', error);
    if (error.response) {
      console.error('Detalles del error:', error.response.body);
    }
    return { success: false, error: error.message };
  }
}
