
'use client';
import { Card, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/use-toast";

const coupons = [
  {
    code: 'NUEVO20',
    description: 'Obtén un 20% de descuento en tu primer pedido. ¡Bienvenido a la familia!',
    discount: '20% OFF',
    type: 'Primer Pedido',
    filter: 'new',
  },
  {
    code: 'ENVIOGRATIS',
    description: 'Envío estándar gratuito en todos los pedidos superiores a $50.',
    discount: 'ENVÍO GRATIS',
    type: 'Envío',
    filter: '', // No filter needed, applies at checkout
  },
  {
    code: 'OTOÑO15',
    description: 'Actualiza tu armario con un 15% de descuento en todos los jerséis y chaquetas.',
    discount: '15% OFF',
    type: 'Temporada',
    filter: 'sale',
  },
  {
    code: 'FINDE',
    description: '¡Oferta por tiempo limitado! Obtén $25 de descuento en pedidos superiores a $150.',
    discount: '$25 OFF',
    type: 'Tiempo Limitado',
    filter: 'sale',
  },
];

export default function CouponsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const handleCopyAndFilter = (code: string, filter?: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Código Copiado",
      description: `El código "${code}" ha sido copiado a tu portapapeles.`,
    });
    if (filter) {
      router.push(`/tienda?status=${filter}`);
    }
  };


  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <h1 className="font-headline text-4xl font-bold tracking-tight">Ofertas y Cupones</h1>
        <p className="mt-2 max-w-2xl mx-auto text-lg text-muted-foreground">
          Ahorra en tu próxima compra con nuestras ofertas exclusivas. Copia un código para usarlo al pagar.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {coupons.map((coupon, index) => (
          <Card key={index} className="flex flex-col sm:flex-row">
            <div className="flex items-center justify-center bg-primary/10 p-6 sm:w-1/3">
              <h3 className="font-headline text-3xl font-bold text-primary text-center">{coupon.discount}</h3>
            </div>
            <div className="flex flex-col justify-between p-6 sm:w-2/3">
              <div>
                <Badge variant="outline">{coupon.type}</Badge>
                <CardTitle className="font-headline text-xl mt-2">{coupon.code}</CardTitle>
                <CardDescription className="mt-1">{coupon.description}</CardDescription>
              </div>
              <div className="mt-4">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => handleCopyAndFilter(coupon.code, coupon.filter)}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copiar y Ver Productos
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
