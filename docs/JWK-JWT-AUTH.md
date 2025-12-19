# 🔐 Sistema de Autenticación JWK/JWT

Este documento explica cómo funciona la implementación de **JWK (JSON Web Key)** y **JWT (JSON Web Tokens)** en la aplicación Belleza de Alhelí.

## 📋 Tabla de Contenidos

1. [¿Qué es JWK/JWT?](#qué-es-jwkjwt)
2. [Configuración](#configuración)
3. [Uso del Sistema](#uso-del-sistema)
4. [Seguridad de Webhooks](#seguridad-de-webhooks)
5. [Ejemplos de Código](#ejemplos-de-código)

## 🔍 ¿Qué es JWK/JWT?

### JWT (JSON Web Token)

- **Tokens firmados** que contienen información del usuario
- **Stateless**: No requieren almacenamiento en servidor
- **Seguros**: Firmados criptográficamente
- **Expirables**: Tienen tiempo de vida limitado

### JWK (JSON Web Key)

- **Formato estándar** para claves criptográficas
- Usado para **firmar y verificar** JWTs
- Compatible con **HMAC, RSA, ECDSA**

## ⚙️ Configuración

### 1. Variables de Entorno

Agrega estas variables a tu archivo `.env.local`:

```bash
# JWT Secret (genera uno seguro con: openssl rand -base64 64)
JWT_SECRET=tu-secret-super-secreto-minimo-32-caracteres

# Mercado Pago Webhook Secret
MERCADOPAGO_WEBHOOK_SECRET=tu-webhook-secret-de-mercadopago
```

### 2. Generar JWT Secret

```bash
# En Linux/Mac
openssl rand -base64 64

# En Windows (PowerShell)
$bytes = New-Object byte[] 64
[Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

### 3. Configurar Webhook de Mercado Pago

1. Ve al dashboard de Mercado Pago
2. Configura tu webhook URL: `https://tu-dominio.com/api/mercadopago/webhook`
3. Copia el **secret** y agrégalo a `MERCADOPAGO_WEBHOOK_SECRET`

## 🚀 Uso del Sistema

### Generar Token JWT

#### Desde el Cliente (Frontend)

```typescript
import { getAuth } from 'firebase/auth';

async function getJWTToken() {
  const auth = getAuth();
  const user = auth.currentUser;

  if (!user) return null;

  // Obtener token de Firebase
  const firebaseToken = await user.getIdToken();

  // Intercambiar por JWT
  const response = await fetch('/api/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firebaseToken }),
  });

  const { token, userId, role } = await response.json();

  // Guardar en localStorage o sessionStorage
  localStorage.setItem('jwt_token', token);

  return token;
}
```

#### Usar Token en Requests

```typescript
async function fetchProtectedData() {
  const token = localStorage.getItem('jwt_token');

  const response = await fetch('/api/admin/some-endpoint', {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return response.json();
}
```

### Proteger Endpoints de API

#### Ejemplo 1: Ruta que requiere autenticación

```typescript
// src/app/api/protected/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { validateApiAuth } from '@/lib/auth-middleware';

export async function GET(request: NextRequest) {
  // Validar autenticación
  const auth = await validateApiAuth(request);

  if (!auth.success) {
    return auth.error; // Retorna 401 automáticamente
  }

  // Usuario autenticado - procesar request
  const { userId, email, role } = auth;

  return NextResponse.json({
    message: 'Datos protegidos',
    user: { userId, email, role },
  });
}
```

#### Ejemplo 2: Ruta que requiere rol ADMIN

```typescript
// src/app/api/admin/users/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { validateApiAuth } from '@/lib/auth-middleware';

export async function GET(request: NextRequest) {
  // Validar que sea administrador
  const auth = await validateApiAuth(request, 'admin');

  if (!auth.success) {
    return auth.error; // Retorna 401 o 403
  }

  // Solo admins llegan aquí
  return NextResponse.json({
    message: 'Lista de usuarios (solo admin)',
  });
}
```

## 🛡️ Seguridad de Webhooks

### Validación de Firma HMAC

El sistema valida automáticamente la firma de los webhooks de Mercado Pago:

```typescript
// src/app/api/mercadopago/webhook/route.ts

// ✅ Validación automática
const isValidSignature = validateMercadoPagoSignature(request, body);

if (!isValidSignature) {
  // Rechazar webhook malicioso
  return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
}
```

### Cómo Funciona

1. **Mercado Pago envía** headers especiales:
   - `x-signature`: Firma HMAC del payload
   - `x-request-id`: ID único del request

2. **Tu servidor recalcula** la firma usando:
   - Payload del webhook
   - Tu webhook secret
   - Algoritmo HMAC-SHA256

3. **Compara las firmas**:
   - ✅ Iguales → Webhook legítimo
   - ❌ Diferentes → Webhook malicioso/alterado

## 📝 Ejemplos de Código

### Verificar Token Manualmente

```typescript
import { verifyJWT } from '@/lib/jwt';

async function checkUserRole(token: string) {
  const payload = await verifyJWT(token);

  if (!payload) {
    console.log('Token inválido o expirado');
    return null;
  }

  console.log('User ID:', payload.sub);
  console.log('Email:', payload.email);
  console.log('Role:', payload.role);

  return payload;
}
```

### Renovar Token

```typescript
async function refreshJWTToken() {
  const auth = getAuth();
  const user = auth.currentUser;

  if (!user) return null;

  const firebaseToken = await user.getIdToken(true); // Force refresh

  const response = await fetch('/api/auth/token', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: firebaseToken }),
  });

  const { token } = await response.json();
  localStorage.setItem('jwt_token', token);

  return token;
}
```

### Usar en Middleware de Next.js

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJWT, extractTokenFromHeader } from '@/lib/jwt';

export async function middleware(request: NextRequest) {
  // Solo proteger rutas /api/admin/*
  if (request.nextUrl.pathname.startsWith('/api/admin')) {
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader || '');

    if (!token) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const payload = await verifyJWT(token);

    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/admin/:path*',
};
```

## 🔒 Mejores Prácticas

### ✅ HACER:

- Usar HTTPS en producción
- Rotar el JWT_SECRET periódicamente
- Expirar tokens (default: 7 días)
- Validar firmas de webhooks
- Guardar tokens en httpOnly cookies (más seguro que localStorage)

### ❌ NO HACER:

- Exponer JWT_SECRET en el cliente
- Guardar datos sensibles en el token
- Usar tokens sin expiración
- Confiar en webhooks sin validar firma
- Compartir el mismo secret entre ambientes

## 📊 Flujo Completo

```
1. Usuario inicia sesión → Firebase Auth
2. Frontend obtiene firebaseToken
3. Frontend llama POST /api/auth/token con firebaseToken
4. Servidor valida firebaseToken con Firebase Admin
5. Servidor genera JWT firmado con JWT_SECRET
6. Frontend recibe y guarda JWT
7. Frontend usa JWT en requests subsecuentes
8. APIs validan JWT antes de procesar
```

## 🆘 Troubleshooting

### Token inválido

- Verificar que JWT_SECRET esté configurado
- Verificar que el token no haya expirado
- Revisar que el formato sea `Bearer <token>`

### Webhook rechazado

- Verificar MERCADOPAGO_WEBHOOK_SECRET
- Revisar logs del webhook
- Confirmar que la URL del webhook sea HTTPS

### "No autorizado" en APIs

- Verificar header Authorization
- Confirmar que el token no expiró
- Revisar rol del usuario (admin vs user)

## 📚 Referencias

- [JWT.io](https://jwt.io/) - Debugger de JWTs
- [Jose Library](https://github.com/panva/jose) - Librería usada
- [Mercado Pago Webhooks](https://www.mercadopago.com.ar/developers/es/docs/your-integrations/notifications/webhooks)
