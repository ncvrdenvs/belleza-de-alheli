/**
 * Validación de contraseñas según política de Firebase
 * 
 * Requisitos:
 * - Longitud: 6-10 caracteres
 * - Al menos 1 mayúscula
 * - Al menos 1 minúscula
 * - Al menos 1 número
 * - Al menos 1 carácter especial
 */

export interface PasswordRequirement {
  id: string;
  label: string;
  test: (password: string) => boolean;
  met: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  requirements: PasswordRequirement[];
  strength: 'weak' | 'medium' | 'strong';
}

export function validatePassword(password: string): PasswordValidationResult {
  const requirements: PasswordRequirement[] = [
    {
      id: 'length',
      label: '6-10 caracteres',
      test: (pwd) => pwd.length >= 6 && pwd.length <= 10,
      met: password.length >= 6 && password.length <= 10
    },
    {
      id: 'uppercase',
      label: 'Al menos una MAYÚSCULA',
      test: (pwd) => /[A-Z]/.test(pwd),
      met: /[A-Z]/.test(password)
    },
    {
      id: 'lowercase',
      label: 'Al menos una minúscula',
      test: (pwd) => /[a-z]/.test(pwd),
      met: /[a-z]/.test(password)
    },
    {
      id: 'number',
      label: 'Al menos un número',
      test: (pwd) => /[0-9]/.test(pwd),
      met: /[0-9]/.test(password)
    },
    {
      id: 'special',
      label: 'Al menos un carácter especial (@, #, $, etc.)',
      test: (pwd) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd),
      met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
    }
  ];

  const errors: string[] = [];
  requirements.forEach(req => {
    if (!req.met) {
      errors.push(req.label);
    }
  });

  // Determinar fortaleza
  const metCount = requirements.filter(r => r.met).length;
  let strength: 'weak' | 'medium' | 'strong' = 'weak';
  
  if (metCount === 5) {
    strength = password.length >= 8 ? 'strong' : 'medium';
  } else if (metCount >= 3) {
    strength = 'weak';
  }

  return {
    isValid: errors.length === 0,
    errors,
    requirements,
    strength
  };
}

/**
 * Retorna el color para el indicador de fortaleza
 */
export function getPasswordStrengthColor(strength: 'weak' | 'medium' | 'strong'): string {
  switch (strength) {
    case 'weak': return 'bg-destructive';
    case 'medium': return 'bg-yellow-500';
    case 'strong': return 'bg-green-500';
  }
}

/**
 * Retorna el texto para el indicador de fortaleza
 */
export function getPasswordStrengthText(strength: 'weak' | 'medium' | 'strong'): string {
  switch (strength) {
    case 'weak': return 'Débil';
    case 'medium': return 'Media';
    case 'strong': return 'Fuerte';
  }
}
