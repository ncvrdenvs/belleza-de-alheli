'use client';

import React, { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Phone, MapPin, Instagram, Facebook, Loader2 } from "lucide-react";
import Link from 'next/link';
import { FaWhatsapp } from "react-icons/fa";
import { useNotification } from '@/context/notification-context';
import { sendEmail } from '@/lib/mail';
import { cn } from '@/lib/utils';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { SiteConfig } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function ContactPage() {
    const { showNotification } = useNotification();
    const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const firestore = useFirestore();
    const configDocRef = useMemoFirebase(() => firestore ? doc(firestore, 'site_config', 'main') : null, [firestore]);
    const { data: siteConfig, isLoading: isLoadingConfig } = useDoc<SiteConfig>(configDocRef);

    const socialLinks = useMemo(() => [
        { icon: Facebook, href: siteConfig?.facebookUrl || '#', label: 'Facebook' },
        { icon: Instagram, href: siteConfig?.instagramUrl || '#', label: 'Instagram' },
        { icon: FaWhatsapp, href: `https://wa.me/${(siteConfig?.contactPhone || '').replace(/\D/g, '')}`, label: 'WhatsApp' },
    ], [siteConfig]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {};
        if (!formData.name.trim()) newErrors.name = 'El nombre es obligatorio.';
        if (!formData.email.trim() || !/\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = 'Debe ingresar un correo válido.';
        if (!formData.subject.trim()) newErrors.subject = 'El asunto es obligatorio.';
        if (!formData.message.trim()) newErrors.message = 'El mensaje no puede estar vacío.';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateForm()) {
            showNotification({
                type: 'error',
                title: 'Formulario Incompleto',
                message: 'Por favor, rellena todos los campos requeridos.'
            });
            return;
        }
        setIsLoading(true);
        try {
            await sendEmail({
                to: siteConfig?.supportEmail || 'soportebellezaalheli@gmail.com',
                subject: `Nuevo Mensaje de Contacto: ${formData.subject}`,
                html: `
                    <p>Has recibido un nuevo mensaje desde el formulario de contacto de tu tienda.</p>
                    <p><strong>Nombre:</strong> ${formData.name}</p>
                    <p><strong>Email:</strong> ${formData.email}</p>
                    <hr/>
                    <p><strong>Mensaje:</strong></p>
                    <p>${formData.message}</p>
                `,
            });
            showNotification({
                type: 'success',
                title: '¡Mensaje Enviado!',
                message: 'Gracias por contactarnos. Te responderemos pronto.'
            });
            setFormData({ name: '', email: '', subject: '', message: '' });
        } catch (error) {
            console.error('Error sending contact email:', error);
            showNotification({
                type: 'error',
                title: 'Error al Enviar',
                message: 'No se pudo enviar tu mensaje. Inténtalo de nuevo más tarde.'
            });
        } finally {
            setIsLoading(false);
        }
    };

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16 sm:px-6 lg:px-8">
      <div className="mb-8 sm:mb-12 text-center">
        <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">Ponte en Contacto</h1>
        <p className="mt-2 sm:mt-4 max-w-2xl mx-auto text-sm sm:text-base lg:text-lg text-muted-foreground">
          Nos encantaría saber de ti. Si tienes una pregunta sobre nuestros productos, precios o cualquier otra cosa, nuestro equipo está listo para responder a todas tus preguntas.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:gap-12 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-4 sm:space-y-6 lg:space-y-8">
            <Card>
                <CardHeader className="flex flex-row items-center gap-4">
                    <Mail className="h-8 w-8 text-primary"/>
                    <CardTitle className="font-headline">Escríbenos</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Nuestro equipo de soporte te responderá en 24 horas.</p>
                    {isLoadingConfig ? <Skeleton className="h-5 w-48 mt-1" /> : <a href={`mailto:${siteConfig?.supportEmail}`} className="text-sm font-semibold text-primary hover:underline break-all">{siteConfig?.supportEmail}</a>}
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center gap-4">
                    <Phone className="h-8 w-8 text-primary"/>
                    <CardTitle className="font-headline">Llámanos</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Lun-Vie de 9am a 5pm.</p>
                    {isLoadingConfig ? <Skeleton className="h-5 w-32 mt-1" /> : <a href={`tel:${siteConfig?.contactPhone}`} className="font-semibold text-primary hover:underline">{siteConfig?.contactPhone}</a>}
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center gap-4">
                    <MapPin className="h-8 w-8 text-primary"/>
                    <CardTitle className="font-headline">Visítanos</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoadingConfig ? <Skeleton className="h-5 w-full" /> : <p className="font-semibold">{siteConfig?.address}</p>}
                    <p className="text-muted-foreground">Abierto todos los días de 10am a 8pm.</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Nuestras Redes</CardTitle>
                </CardHeader>
                <CardContent className="flex space-x-2">
                    {socialLinks.map(link => (
                        <Button key={link.label} variant="ghost" size="icon" asChild>
                            <Link href={link.href} target="_blank" rel="noopener noreferrer">
                            <link.icon className="h-6 w-6" />
                            <span className="sr-only">{link.label}</span>
                            </Link>
                        </Button>
                    ))}
                </CardContent>
            </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline text-2xl">Enviar un Mensaje</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-1">Nombre <span className="text-destructive">*</span></label>
                    <Input id="name" name="name" type="text" value={formData.name} onChange={handleInputChange} className={cn(errors.name && 'border-destructive')} />
                    {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-1">Correo Electrónico <span className="text-destructive">*</span></label>
                    <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} className={cn(errors.email && 'border-destructive')} />
                     {errors.email && <p className="text-sm text-destructive mt-1">{errors.email}</p>}
                  </div>
                </div>
                <div>
                  <label htmlFor="subject" className="block text-sm font-medium mb-1">Asunto <span className="text-destructive">*</span></label>
                  <Input id="subject" name="subject" type="text" value={formData.subject} onChange={handleInputChange} className={cn(errors.subject && 'border-destructive')} />
                   {errors.subject && <p className="text-sm text-destructive mt-1">{errors.subject}</p>}
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-medium mb-1">Mensaje <span className="text-destructive">*</span></label>
                  <Textarea id="message" name="message" rows={4} value={formData.message} onChange={handleInputChange} className={cn(errors.message && 'border-destructive')} />
                   {errors.message && <p className="text-sm text-destructive mt-1">{errors.message}</p>}
                </div>
                <div>
                  <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {isLoading ? 'Enviando...' : 'Enviar Mensaje'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
    
