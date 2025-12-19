'use client';

import React, { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Save, Store, Truck, Share2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { AdminBreadcrumb } from '@/components/common/admin-breadcrumb';

interface SiteConfig {
  storeName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  shippingCost: number;
  freeShippingThreshold: number;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
}

const DEFAULT_CONFIG: SiteConfig = {
  storeName: 'Belleza de Alhelí',
  contactEmail: 'contacto@bellezadealheli.cl',
  contactPhone: '+56912345678',
  address: 'Santiago, Chile',
  shippingCost: 3990,
  freeShippingThreshold: 50000,
  instagramUrl: '',
  facebookUrl: '',
  tiktokUrl: '',
};

export default function SettingsPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    if (!firestore) return;

    const fetchConfig = async () => {
      try {
        const docRef = doc(firestore, 'site_config', 'main'); 
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setConfig({ ...DEFAULT_CONFIG, ...docSnap.data() as SiteConfig });
        }
      } catch (error) {
        console.error("Error cargando configuración:", error);
        toast({
          title: "Error",
          description: "No se pudo cargar la configuración.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, [firestore, toast]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: e.target.type === 'number' ? Number(value) : value
    }));
  };

  const handleSave = async () => {
    if (!firestore) return;
    setSaving(true);

    try {
      const docRef = doc(firestore, 'site_config', 'main');
      await setDoc(docRef, config, { merge: true }); 
      
      toast({
        title: "¡Guardado!",
        description: "La configuración de la tienda ha sido actualizada.",
      });
    } catch (error) {
      console.error("Error guardando:", error);
      toast({
        title: "Error",
        description: "Hubo un problema al guardar los cambios.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-pink-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 pb-20 px-4 sm:px-6">
      <AdminBreadcrumb items={[{ label: 'Configuración' }]} />
      
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Configuración</h1>
          <p className="text-sm text-muted-foreground">Administra los parámetros globales de tu tienda.</p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={saving} 
          className="bg-pink-600 hover:bg-pink-700 w-full sm:w-auto"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" /> Guardar Cambios
            </>
          )}
        </Button>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="general" className="text-xs sm:text-sm">General</TabsTrigger>
          <TabsTrigger value="shipping" className="text-xs sm:text-sm">Envíos</TabsTrigger>
          <TabsTrigger value="social" className="text-xs sm:text-sm">Redes</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="h-5 w-5 text-pink-600" /> Datos de la Tienda
              </CardTitle>
              <CardDescription>
                Esta información aparecerá en el pie de página y en los correos electrónicos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="storeName">Nombre de la Tienda</Label>
                <Input id="storeName" name="storeName" value={config.storeName} onChange={handleChange} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Correo de Contacto</Label>
                  <Input id="contactEmail" name="contactEmail" type="email" value={config.contactEmail} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Teléfono / WhatsApp</Label>
                  <Input id="contactPhone" name="contactPhone" value={config.contactPhone} onChange={handleChange} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Dirección Física</Label>
                <Input id="address" name="address" value={config.address} onChange={handleChange} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="shipping">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-blue-600" /> Logística y Envíos
              </CardTitle>
              <CardDescription>
                Define cuánto cobrarás por el despacho de tus productos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="shippingCost">Costo de Envío Fijo ($)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                    <Input 
                      id="shippingCost" 
                      name="shippingCost" 
                      type="number" 
                      className="pl-7"
                      value={config.shippingCost} 
                      onChange={handleChange} 
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Se cobrará en todos los pedidos normales.</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="freeShippingThreshold">Envío Gratis desde ($)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                    <Input 
                      id="freeShippingThreshold" 
                      name="freeShippingThreshold" 
                      type="number" 
                      className="pl-7"
                      value={config.freeShippingThreshold} 
                      onChange={handleChange} 
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Si el cliente compra más de esto, el envío es $0.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="social">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-purple-600" /> Redes Sociales
              </CardTitle>
              <CardDescription>
                Pega aquí los enlaces completos a tus perfiles (ej: https://instagram.com/...).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="instagramUrl">Instagram URL</Label>
                <Input id="instagramUrl" name="instagramUrl" placeholder="https://instagram.com/..." value={config.instagramUrl} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="facebookUrl">Facebook URL</Label>
                <Input id="facebookUrl" name="facebookUrl" placeholder="https://facebook.com/..." value={config.facebookUrl} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tiktokUrl">TikTok URL</Label>
                <Input id="tiktokUrl" name="tiktokUrl" placeholder="https://tiktok.com/..." value={config.tiktokUrl} onChange={handleChange} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}