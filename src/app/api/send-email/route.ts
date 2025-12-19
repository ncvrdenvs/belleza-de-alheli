import { NextResponse } from 'next/server';
import { sendOrderConfirmationEmail } from '@/lib/email-service';
import sgMail from '@sendgrid/mail';

// Initialize SendGrid
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { order, to, subject, html, templateId, dynamicTemplateData } = body;

    // Case 1: Order confirmation email
    if (order) {
      const result = await sendOrderConfirmationEmail(order);

      if (result.success) {
        return NextResponse.json({ message: 'Email sent successfully' }, { status: 200 });
      } else {
        return NextResponse.json({ error: 'Failed to send email', details: result.error }, { status: 500 });
      }
    }

    // Case 2: Generic email (contact form, etc.)
    if (to && (subject || templateId)) {
      if (!process.env.SENDGRID_API_KEY) {
        return NextResponse.json({ error: 'SendGrid API key not configured' }, { status: 500 });
      }

      const msg: any = {
        to,
        from: {
          email: process.env.SENDGRID_FROM_EMAIL || 'noreply@bellezadealheli.com',
          name: process.env.SENDGRID_FROM_NAME || 'Belleza de Alhelí'
        },
      };

      // Use template or HTML
      if (templateId) {
        msg.templateId = templateId;
        msg.dynamicTemplateData = dynamicTemplateData || {};
      } else {
        msg.subject = subject;
        msg.html = html;
      }

      await sgMail.send(msg);
      return NextResponse.json({ message: 'Email sent successfully' }, { status: 200 });
    }

    // Invalid request
    return NextResponse.json({ error: 'Invalid request. Provide either order details or email parameters (to, subject/templateId)' }, { status: 400 });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      details: error.message 
    }, { status: 500 });
  }
}

