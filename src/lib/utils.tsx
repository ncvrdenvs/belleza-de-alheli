
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { Star } from "lucide-react"
import type { ReactElement } from "react";
import type { Timestamp } from "firebase/firestore";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency = 'CLP') {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function getStarRating(rating: number): React.ReactElement[] {
    if (!rating || rating <= 0) {
        return []; // Do not render anything if rating is 0 or not provided
    }
    const totalStars = 5;
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 !== 0;
    const emptyStars = totalStars - fullStars - (halfStar ? 1 : 0);
    const stars = [];

    for (let i = 0; i < fullStars; i++) {
        stars.push(<Star key={`full-${i}`} className="text-yellow-400 fill-yellow-400 h-4 w-4" />);
    }
    if (halfStar) {
        stars.push(
          <div key="half" className="relative h-4 w-4">
            <Star className="text-yellow-300" />
            <div className="absolute top-0 left-0 h-full w-1/2 overflow-hidden">
                <Star className="text-yellow-400 fill-yellow-400" />
            </div>
          </div>
        );
    }
    for (let i = 0; i < emptyStars; i++) {
        stars.push(<Star key={`empty-${i}`} className="text-yellow-300 h-4 w-4" />);
    }
    return stars;
}

export function formatRut(rut: string): string {
  // Clean the RUT: remove dots, dash, and keep only numbers and 'k' or 'K'
  const cleanRut = rut.replace(/[^0-9kK]/g, '').toUpperCase();

  if (cleanRut.length === 0) {
    return '';
  }

  // Separate body and verifier digit
  let body = cleanRut.slice(0, -1);
  let dv = cleanRut.slice(-1);

  // If there's only one character, it's part of the body
  if (cleanRut.length <= 1) {
    body = cleanRut;
    dv = '';
  }

  // Format the body with dots
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return dv ? `${formattedBody}-${dv}` : formattedBody;
}

export function formatPhone(phone: string): string {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  
  if (cleanPhone.length === 0) {
    return '';
  }

  // Limit to 9 digits for Chilean mobile numbers (e.g., 9 XXXX XXXX)
  const truncatedPhone = cleanPhone.slice(0, 9);
  
  if (truncatedPhone.length > 1) {
    let formattedPhone = truncatedPhone.slice(0, 1);
    if (truncatedPhone.length > 5) {
      formattedPhone += ' ' + truncatedPhone.slice(1, 5);
      formattedPhone += ' ' + truncatedPhone.slice(5);
    } else if (truncatedPhone.length > 1) {
      formattedPhone += ' ' + truncatedPhone.slice(1);
    }
    return formattedPhone;
  }
  
  return truncatedPhone;
}


function calcularDvRut(rutBase: string | number): string {
    // 1. Convertir a string y limpiar
    let rutStr = String(rutBase).replace(/\./g, '').replace(/-/g, '');
    
    // 2. Inicializar variables
    let suma = 0;
    let multiplicador = 2;
    
    // 3. Iterar sobre el RUT de derecha a izquierda
    for (let i = rutStr.length - 1; i >= 0; i--) {
        let digitoNumerico = parseInt(rutStr.charAt(i), 10);
        
        // 4. Acumular la suma ponderada
        suma += digitoNumerico * multiplicador;
        
        // 5. Actualizar el multiplicador (2, 3, 4, 5, 6, 7, 2, ...)
        multiplicador++;
        if (multiplicador > 7) {
            multiplicador = 2;
        }
    }
    
    // 6. Calcular el resto y el Pre-DV
    let resto = suma % 11;
    let preDv = 11 - resto;
    
    // 7. Determinar el DV final según las reglas
    if (preDv === 11) {
        return '0';
    } else if (preDv === 10) {
        return 'K';
    } else {
        return String(preDv);
    }
}

export function validateRut(rutCompleto: string): boolean {
  if (!/^(\d{1,3}(?:\.\d{3})*)-[\dkK]$/.test(rutCompleto)) {
      return false;
  }

  const cleanRut = rutCompleto.replace(/[\.\-]/g, '');
  const body = cleanRut.slice(0, -1);
  const dv = cleanRut.slice(-1).toUpperCase();

  const dvCalculado = calcularDvRut(body);
  
  return dvCalculado === dv;
}

/**
 * Verifica si un RUT ya existe en la base de datos
 * @param firestore - Instancia de Firestore
 * @param rut - RUT formateado (ej: 12.345.678-9)
 * @param excludeUserId - ID de usuario a excluir de la búsqueda (útil para edición)
 * @returns Promise<boolean> - true si el RUT existe, false si no existe
 */
export async function checkRutExists(
  firestore: any,
  rut: string,
  excludeUserId?: string
): Promise<boolean> {
  if (!firestore || !rut) return false;

  try {
    const { collection, query, where, getDocs } = await import('firebase/firestore');
    
    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('rut', '==', rut));
    const querySnapshot = await getDocs(q);
    
    // Si excludeUserId está presente, verificar que no sea el mismo usuario
    if (excludeUserId) {
      return querySnapshot.docs.some(doc => doc.id !== excludeUserId);
    }
    
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking RUT existence:', error);
    return false;
  }
}

/**
 * Convierte un Timestamp de Firestore, string ISO o Date a un objeto Date
 * Maneja de forma segura diferentes formatos de fecha
 */
export function toDate(timestamp: Timestamp | Date | string | null | undefined): Date | null {
  if (!timestamp) return null;
  
  // Si ya es un Date, retornarlo
  if (timestamp instanceof Date) {
    return timestamp;
  }
  
  // Si es un Timestamp de Firestore con método toDate()
  if (typeof timestamp === 'object' && 'toDate' in timestamp && typeof timestamp.toDate === 'function') {
    return timestamp.toDate();
  }
  
  // Si es un string ISO
  if (typeof timestamp === 'string') {
    const date = new Date(timestamp);
    return isNaN(date.getTime()) ? null : date;
  }
  
  return null;
}

export function dateFormat(timestamp: Timestamp | Date | string | null | undefined): string {
  const date = toDate(timestamp);
  
  if (!date || isNaN(date.getTime())) {
    return 'Fecha inválida';
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}
