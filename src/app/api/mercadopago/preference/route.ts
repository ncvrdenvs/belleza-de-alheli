
import { MercadoPagoConfig, Preference } from 'mercadopago';

const client = new MercadoPagoConfig({ 
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN! 
});

export async function POST(request: Request) {
  let baseUrl = "";
  try {
    const body = await request.json();

    const itemsSanitizados = body.items.map((item: any) => ({
      id: item.id,
      title: item.title,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price || item.price), 
      currency_id: 'CLP'
    }));

    const preference = new Preference(client);

    console.log("Token configured:", !!process.env.MERCADOPAGO_ACCESS_TOKEN);
    
    // 2. RECUPERAR ORIGEN: Preferimos el origen enviado por el frontend, luego env var, luego localhost
    const origin = body.origin || process.env.NEXT_PUBLIC_URL || "http://localhost:3000";
    baseUrl = origin.replace(/\/$/, ""); // Assign to outer var
    
    console.log("Using Base URL:", baseUrl);

    const result = await preference.create({
      body: {
        items: itemsSanitizados, 
        payer: {
             email: body.payer?.email || "test_user_3026971480@testuser.com", 
             name: body.payer?.name || "Comprador Prueba"
        },
        external_reference: body.orderId, 
        back_urls: {
          success: `${baseUrl}/order/success`,
          failure: `${baseUrl}/order/failure`,
          pending: `${baseUrl}/order/pending`,
        },
        notification_url: `${baseUrl}/api/mercadopago/webhook`,
      }
    });

    console.log("MP Result:", JSON.stringify(result, null, 2));

    return Response.json({ 
      id: result.id,
      init_point: result.init_point,
      sandbox_init_point: result.sandbox_init_point
    });

  } catch (error: any) {
    console.error("❌ ERROR BACKEND:", error);
    return Response.json({ error: error.message, debug_base_url: baseUrl, debug_env_url: process.env.NEXT_PUBLIC_APP_URL }, { status: 500 });
  }
}
