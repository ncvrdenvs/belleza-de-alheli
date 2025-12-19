# 🔒 Recomendaciones de Seguridad

## Sistema de Fotos de Perfil

### ✅ Seguridad Actual (Implementada)

1. **Validación de Tipo de Archivo** ✅
   - Solo archivos de tipo `image/*`
   - Rechaza documentos, videos, etc.

2. **Validación de Tamaño** ✅
   - Máximo 1MB antes de comprimir
   - Comprime a ~300KB automáticamente
   - Previene ataques de DoS por archivos grandes

3. **Autenticación Requerida** ✅
   - Solo usuarios autenticados pueden subir
   - Validado por Firebase Auth

4. **Permisos de Firestore** ✅
   - Solo el dueño puede modificar su foto
   - Regla: `isOwner(userId) || isAdmin()`
   - Previene modificación cruzada de usuarios

5. **Compresión Automática** ✅
   - Reduce tamaño a 800x800px
   - Optimiza calidad vs tamaño
   - Previene consumo excesivo de almacenamiento

---

### ⚠️ Mejoras Recomendadas

#### 1. **Bloquear SVG (XSS Prevention)**

**Riesgo:** MEDIO  
**Impacto:** Alto si explotado

**Problema:**
SVGs pueden contener JavaScript embebido que se ejecutaría al mostrarse.

**Solución:**

```typescript
// Agregar en handleAvatarChange
const BLOCKED_TYPES = ['image/svg+xml', 'image/svg'];
if (BLOCKED_TYPES.includes(file.type)) {
  showNotification({
    type: 'error',
    title: 'Tipo no permitido',
    message: 'SVG no permitido por seguridad. Usa JPG o PNG.',
  });
  return;
}
```

#### 2. **Rate Limiting**

**Riesgo:** MEDIO  
**Impacto:** Spam, abuso de recursos

**Problema:**
Un usuario podría subir 100 fotos en 1 minuto.

**Solución A - Frontend (básica):**

```typescript
let lastUploadTime = 0;
const MIN_UPLOAD_INTERVAL = 5000; // 5 segundos

if (Date.now() - lastUploadTime < MIN_UPLOAD_INTERVAL) {
  showNotification({
    type: 'error',
    message: 'Espera unos segundos antes de subir otra foto',
  });
  return;
}
lastUploadTime = Date.now();
```

**Solución B - Backend (recomendada):**

```typescript
// En firestore.rules
match /users/{userId} {
  // Limitar actualizaciones de photoURL
  allow update: if isOwner(userId)
                && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['photoURL'])
                && request.time > resource.data.lastPhotoUpdate + duration.value(5, 's');
}
```

#### 3. **Content Security Policy (CSP)**

**Riesgo:** BAJO  
**Impacto:** Defensa en profundidad

**Problema:**
Falta header CSP para prevenir XSS.

**Solución:**
Agregar en `next.config.js`:

```javascript
async headers() {
  return [
    {
      source: '/:path*',
      headers: [
        {
          key: 'Content-Security-Policy',
          value: "img-src 'self' data: https://*.googleapis.com https://*.firebaseapp.com;"
        }
      ]
    }
  ];
}
```

#### 4. **Validación de Contenido de Imagen**

**Riesgo:** BAJO  
**Impacto:** Prevención de steganografía

**Problema:**
No verificamos que el archivo realmente sea una imagen válida.

**Solución:**

```typescript
// Validar que sea imagen real con canvas
const img = new Image();
img.onload = () => {
  // Es una imagen válida
  proceedWithUpload();
};
img.onerror = () => {
  showNotification({
    type: 'error',
    message: 'Archivo corrupto o inválido',
  });
};
img.src = URL.createObjectURL(file);
```

---

## Sistema JWK/JWT

### ✅ Seguridad Actual

1. **Tokens Firmados** ✅
   - Algoritmo: HS256
   - Secret almacenado en variable de entorno
   - No expuesto al cliente

2. **Expiración de Tokens** ✅
   - 7 días de vida útil
   - Previene uso indefinido

3. **Validación de Firma de Webhooks** ✅
   - HMAC-SHA256
   - Compara firma de Mercado Pago
   - Rechaza webhooks no válidos

4. **Verificación de Roles** ✅
   - Admin vs User
   - Validado en middleware

---

### ⚠️ Mejoras Recomendadas JWT

#### 1. **Rotación de JWT_SECRET**

**Riesgo:** BAJO  
**Impacto:** Compromiso a largo plazo

**Solución:**
Cambiar `JWT_SECRET` cada 90 días.

#### 2. **Blacklist de Tokens**

**Riesgo:** MEDIO  
**Impacto:** Tokens robados siguen válidos hasta expirar

**Problema:**
Si un token es robado, sigue siendo válido por 7 días.

**Solución:**
Mantener lista de tokens revocados en Firestore:

```typescript
// Al cerrar sesión
await addDoc(collection(firestore, 'revoked_tokens'), {
  token: jwtToken,
  revokedAt: serverTimestamp(),
});

// Al verificar
const isRevoked = await checkIfRevoked(token);
if (isRevoked) return unauthorized();
```

#### 3. **Refresh Tokens**

**Riesgo:** BAJO  
**Mejoría:** UX y seguridad

**Problema:**
Tokens de 7 días son muy largos.

**Solución:**

- Access token: 15 minutos
- Refresh token: 7 días
- Auto-renovación en background

---

## Checklist de Seguridad General

### ✅ Implementado

- [x] Autenticación con Firebase Auth
- [x] Reglas de Firestore configuradas
- [x] Solo dueño puede modificar su perfil
- [x] Validación de tipo de archivo
- [x] Límite de tamaño de archivo
- [x] Compresión automática
- [x] JWT con expiración
- [x] Validación de webhooks HMAC

### ⚠️ Pendiente (Recomendado)

- [ ] Bloquear SVG explícitamente
- [ ] Rate limiting de uploads
- [ ] Content Security Policy headers
- [ ] Blacklist de tokens revocados
- [ ] Logs de actividad sospechosa
- [ ] Validación de contenido real de imagen

### 🔴 Pendiente (Crítico para Producción)

- [ ] Cambiar credenciales expuestas en chat (SendGrid, Firebase)
- [ ] HTTPS obligatorio en producción
- [ ] Backup automatizado de Firestore
- [ ] Monitoreo de uso (Firebase Console)

---

## Nivel de Seguridad Actual

| Componente          | Nivel        | Notas                          |
| ------------------- | ------------ | ------------------------------ |
| **Fotos de Perfil** | ✅ BUENO     | Mejoras opcionales disponibles |
| **Autenticación**   | ✅ EXCELENTE | Firebase Auth es robusto       |
| **Firestore Rules** | ✅ EXCELENTE | Bien configuradas              |
| **JWT/JWK**         | ✅ BUENO     | Funcional, mejoras opcionales  |
| **Webhooks**        | ✅ EXCELENTE | Validación HMAC implementada   |
| **Rate Limiting**   | ⚠️ NINGUNO   | Implementar recomendado        |
| **SVG Protection**  | ⚠️ BASICO    | Bloqueo explícito recomendado  |

---

## Conclusión

### ✅ **Para USO ACTUAL: SEGURO**

El código es seguro para uso en producción con usuarios normales.

### ⚠️ **Para AMBIENTE DE ALTO RIESGO:**

Implementar las mejoras recomendadas antes de lanzar.

### 🔴 **ACCIÓN INMEDIATA REQUERIDA:**

Cambiar las credenciales expuestas en el chat:

- SendGrid API Key
- Firebase Service Account

---

## Recursos

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Firebase Security Rules Guide](https://firebase.google.com/docs/rules/basics)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
