'use client';

import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, Loader2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button'; // Ajusta la ruta a tus componentes
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function ContactPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Estado para los datos del formulario
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // --- AQUÍ CONECTAREMOS EMAILJS MÁS ADELANTE ---
    // Por ahora, simulamos que envía el correo esperando 2 segundos
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log("Datos del formulario:", formData);
    setIsSubmitting(false);
    setIsSuccess(true);
    
    // Limpiamos el formulario después de enviar
    setFormData({ name: '', email: '', subject: '', message: '' });
    
    // Ocultamos el mensaje de éxito después de 5 segundos
    setTimeout(() => setIsSuccess(false), 5000);
  };

  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
      
      {/* Encabezado */}
      <div className="text-center mb-16">
        <h1 className="font-playfair text-4xl font-bold text-gray-900 mb-4">Contáctanos</h1>
        <p className="text-gray-500 max-w-2xl mx-auto">
          ¿Tienes preguntas sobre nuestros productos o tu pedido? Estamos aquí para ayudarte a resaltar tu belleza.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
        
        {/* COLUMNA IZQUIERDA: Tarjetas de Información */}
        <div className="space-y-6">
          
          {/* Tarjeta 1: Email */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-3">
              <div className="p-3 bg-pink-50 rounded-full text-pink-600">
                <Mail className="h-6 w-6" />
              </div>
              <h3 className="font-playfair text-xl font-bold text-gray-900">Escríbenos</h3>
            </div>
            <p className="text-gray-500 text-sm mb-2">Nuestro equipo te responderá en 24 horas.</p>
            <a href="mailto:contacto@bellezadealheli.cl" className="text-pink-600 font-medium hover:underline">
              contacto@bellezadealheli.cl
            </a>
          </div>

          {/* Tarjeta 2: Teléfono */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-3">
              <div className="p-3 bg-pink-50 rounded-full text-pink-600">
                <Phone className="h-6 w-6" />
              </div>
              <h3 className="font-playfair text-xl font-bold text-gray-900">Llámanos</h3>
            </div>
            <p className="text-gray-500 text-sm mb-2">Lun-Vie de 9am a 6pm.</p>
            <a href="https://wa.me/56912345678" target="_blank" rel="noopener noreferrer" className="text-pink-600 font-medium hover:underline">
              +56 9 1234 5678
            </a>
          </div>

          {/* Tarjeta 3: Ubicación */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-3">
              <div className="p-3 bg-pink-50 rounded-full text-pink-600">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="font-playfair text-xl font-bold text-gray-900">Visítanos</h3>
            </div>
            <p className="text-gray-500 text-sm mb-2">Retiro en tienda disponible.</p>
            <p className="text-gray-900 font-medium">
              Av. Providencia 1234, Oficina 505<br />
              Santiago, Chile
            </p>
          </div>

        </div>

        {/* COLUMNA DERECHA: Formulario */}
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="font-playfair text-2xl font-bold text-gray-900 mb-6">Enviar un Mensaje</h2>
          
          {isSuccess ? (
            <div className="bg-green-50 border border-green-200 text-green-700 p-6 rounded-xl flex flex-col items-center justify-center text-center py-12 animate-in fade-in zoom-in">
              <CheckCircle className="h-12 w-12 mb-4 text-green-500" />
              <h3 className="text-xl font-bold mb-2">¡Mensaje Enviado!</h3>
              <p>Gracias por contactarnos. Te responderemos a la brevedad.</p>
              <Button onClick={() => setIsSuccess(false)} variant="outline" className="mt-6 border-green-200 text-green-700 hover:bg-green-100">
                Enviar otro mensaje
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label htmlFor="name" className="text-sm font-medium text-gray-700">Nombre</label>
                  <Input 
                    id="name" 
                    name="name" 
                    placeholder="Tu nombre completo" 
                    required 
                    value={formData.name}
                    onChange={handleChange}
                    className="bg-gray-50 border-gray-200 focus:bg-white transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium text-gray-700">Correo Electrónico</label>
                  <Input 
                    id="email" 
                    name="email" 
                    type="email" 
                    placeholder="tu@email.com" 
                    required 
                    value={formData.email}
                    onChange={handleChange}
                    className="bg-gray-50 border-gray-200 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="subject" className="text-sm font-medium text-gray-700">Asunto</label>
                <Input 
                  id="subject" 
                  name="subject" 
                  placeholder="¿En qué podemos ayudarte?" 
                  required 
                  value={formData.subject}
                  onChange={handleChange}
                  className="bg-gray-50 border-gray-200 focus:bg-white transition-all"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="message" className="text-sm font-medium text-gray-700">Mensaje</label>
                <Textarea 
                  id="message" 
                  name="message" 
                  placeholder="Escribe tu mensaje aquí..." 
                  rows={6} 
                  required 
                  value={formData.message}
                  onChange={handleChange}
                  className="bg-gray-50 border-gray-200 focus:bg-white transition-all resize-none"
                />
              </div>

              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full md:w-auto bg-pink-600 hover:bg-pink-700 text-white px-8 py-6 text-lg shadow-lg shadow-pink-200"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Enviando...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-5 w-5" /> Enviar Mensaje
                  </>
                )}
              </Button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
}