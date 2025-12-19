'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Logo } from '../common/logo';
import { Button } from '../ui/button';
import { 
  Facebook,  
  Instagram, 
  Send,
  CreditCard,
  ArrowRight
} from 'lucide-react';
import { FaWhatsapp, FaCcVisa, FaCcMastercard, FaCcAmex } from 'react-icons/fa';

const footerLinks = {
  tienda: [
    { label: 'Todos los Productos', href: '/tienda' },
    { label: 'Novedades', href: '/tienda?status=new' },
    { label: 'Ofertas Especiales', href: '/tienda?status=sale' },
  ],
};

const socialLinksData = [
  { 
    icon: Facebook, 
    href: 'https://www.facebook.com/share/183AYtYxgK/', 
    label: 'Facebook',
    hoverClass: 'hover:bg-[#1877F2] hover:border-[#1877F2] hover:text-white' 
  },
  { 
    icon: Instagram, 
    href: 'https://instagram.com/bellezadealheli', 
    label: 'Instagram',
    hoverClass: 'hover:bg-[#E1306C] hover:border-[#E1306C] hover:text-white' 
  },
  { 
    icon: FaWhatsapp, 
    href: 'https://wa.me/56912345678', 
    label: 'WhatsApp',
    hoverClass: 'hover:bg-[#25D366] hover:border-[#25D366] hover:text-white' 
  },
];

const currentYear = new Date().getFullYear();

export function Footer() {
  const [isClient, setIsClient] = useState(false);
  const [email, setEmail] = useState('');

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`¡Gracias! Te has suscrito con: ${email}`);
    setEmail('');
  };

  return (
    <footer className="bg-zinc-50/80 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 py-12 transition-colors duration-300">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main footer content */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Logo and description */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8"><Logo /></div>
              <span className="font-playfair text-lg font-bold text-foreground">
                Belleza de Alhelí
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Tu destino para productos de belleza de alta calidad. 
              Resaltamos tu esencia natural con lo mejor del mercado.
            </p>
          </div>

          {/* Explora */}
          <div className="md:col-span-1">
            <h3 className="font-bold text-xs uppercase tracking-widest text-foreground mb-4">
              Explora
            </h3>
            <ul className="space-y-2">
              {footerLinks.tienda.map(link => (
                <li key={link.label}>
                  <Link 
                    href={link.href} 
                    className="text-xs text-muted-foreground hover:text-primary transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Síguenos */}
          <div className="md:col-span-1">
            <h3 className="font-bold text-xs uppercase tracking-widest text-foreground mb-4">
              Síguenos
            </h3>
            <ul className="space-y-2">
              {isClient && socialLinksData.map((link) => (
                <li key={link.label}>
                  <a 
                    href={link.href}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className={`flex items-center text-xs py-2 px-3 rounded-md transition-all duration-200 ${link.hoverClass}`}
                  >
                    <link.icon className="h-4 w-4 mr-2" />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Payment methods */}
          <div className="md:col-span-1">
            <h3 className="font-bold text-xs uppercase tracking-widest text-foreground mb-4">
              Métodos de Pago
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="bg-white p-1 rounded border border-zinc-200 dark:border-zinc-700">
                <FaCcVisa className="h-4 w-6 text-[#1A1F71]" title="Visa" />
              </div>
              <div className="bg-white p-1 rounded border border-zinc-200 dark:border-zinc-700">
                <FaCcMastercard className="h-4 w-6 text-[#EB001B]" title="Mastercard" />
              </div>
              <div className="bg-white p-1 rounded border border-zinc-200 dark:border-zinc-700">
                <FaCcAmex className="h-4 w-6 text-[#006FCF]" title="Amex" />
              </div>
              <div className="h-6 px-2 flex items-center gap-1 text-[9px] font-semibold border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300">
                <CreditCard className="h-3 w-3" />
                Débito
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
          <p className="text-[10px] text-center text-muted-foreground">
            © {currentYear} Belleza de Alhelí.
          </p>
        </div>
      </div>
    </footer>
  );
}