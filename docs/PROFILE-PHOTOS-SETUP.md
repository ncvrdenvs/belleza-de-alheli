# 📸 Sistema de Fotos de Perfil con Firebase Storage

Esta guía te muestra cómo configurar y usar el sistema de fotos de perfil con Firebase Storage.

## 🎯 **Características Implementadas:**

✅ **Subida de fotos** hasta 5MB  
✅ **Barra de progreso** visual  
✅ **Almacenamiento en Firebase Storage** (no base64)  
✅ **Eliminación automática** de fotos anteriores  
✅ **Validación de tipo** (solo imágenes)  
✅ **URLs permanentes** y optimizadas  
✅ **Experiencia de usuario mejorada**

---

## ⚙️ **Configuración de Firebase Storage:**

### **Paso 1: Habilitar Firebase Storage**

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto: **studio-6502846450-384d6**
3. En el menú lateral, click en **"Storage"**
4. Si no está habilitado, click en **"Get Started"**
5. Selecciona región: **southamerica-east1 (São Paulo)** ← Más cercana a Chile
6. Click **"Done"**

### **Paso 2: Configurar Reglas de Seguridad**

1. En Storage, ve a la pestaña **"Rules"**
2. Copia y pega el contenido del archivo `storage.rules` de tu proyecto
3. Click en **"Publish"**

Las reglas permiten:

- ✅ Cualquiera puede **ver** fotos de perfil (son públicas)
- ✅ Solo el **dueño** puede subir/eliminar su propia foto
- ✅ Máximo **5MB** por foto de perfil
- ✅ Solo archivos de tipo **imagen**

### **Paso 3: Configurar CORS (si es necesario)**

Si tienes problemas con CORS, crea un archivo `cors.json`:

```json
[
  {
    "origin": ["*"],
    "method": ["GET"],
    "maxAgeSeconds": 3600
  }
]
```

Luego ejecuta:

```bash
gsutil cors set cors.json gs://studio-6502846450-384d6.firebasestorage.app
```

---

## 🚀 **Cómo Usar (Usuario Final):**

### **Subir Foto de Perfil:**

1. Ve a **"Mi Perfil"** (link en el menú de usuario)
2. Click en **"Editar Perfil"**
3. En la sección **"Foto de Perfil"**, click en **"Cambiar Foto"**
4. Selecciona una imagen de tu computadora:
   - Formatos: JPG, PNG, GIF, WEBP
   - Tamaño máximo: 5MB
5. Verás una **barra de progreso** mientras se sube
6. ✅ **¡Listo!** Tu foto se guardó automáticamente

### **Eliminar Foto de Perfil:**

1. En modo edición, click en el **icono de basurero** 🗑️
2. Tu foto se eliminará de Storage y del perfil
3. Aparecerá el avatar por defecto (inicial del nombre)

---

## 💻 **Uso Programático (para Desarrolladores):**

### **Subir Foto Programáticamente:**

```typescript
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

async function uploadProfilePicture(file: File, userId: string) {
  const storage = getStorage();
  const fileName = `profile_pictures/${userId}_${Date.now()}.${file.name.split('.').pop()}`;
  const storageRef = ref(storage, fileName);

  const uploadTask = uploadBytesResumable(storageRef, file);

  return new Promise((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      snapshot => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        console.log(`Upload is ${progress}% done`);
      },
      error => reject(error),
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        resolve(downloadURL);
      },
    );
  });
}
```

### **Eliminar Foto:**

```typescript
import { getStorage, ref, deleteObject } from 'firebase/storage';

async function deleteProfilePicture(photoURL: string) {
  if (!photoURL.includes('firebase')) return; // No es de Storage

  const storage = getStorage();
  const photoRef = ref(storage, photoURL);

  await deleteObject(photoRef);
}
```

---

## 📂 **Estructura de Storage:**

```
gs://studio-6502846450-384d6.firebasestorage.app/
│
├── profile_pictures/
│   ├── userId1_1234567890.jpg
│   ├── userId1_1234567891.png  ← Nueva foto (la anterior se borra)
│   ├── userId2_1234567892.jpg
│   └── ...
│
├── products/
│   ├── productId1/
│   │   ├── image1.jpg
│   │   └── image2.jpg
│   └── ...
│
├── brands/
│   └── ...
│
└── promotions/
    └── ...
```

---

## 🔒 **Seguridad:**

### **Protección Implementada:**

1. **Autenticación requerida** para subir/eliminar
2. **Solo el dueño** puede modificar su propia foto
3. **Validación de tamaño** (máx 5MB)
4. **Validación de tipo** (solo imágenes)
5. **URLs seguras** con tokens de Firebase
6. **Eliminación automática** de archivos viejos

### **Límites de Uso (Plan Spark - Gratis):**

- 📦 **Almacenamiento**: 5GB total
- 📥 **Descargas**: 1GB/día
- 📤 **Subidas**: 1GB/día

Si necesitas más, actualiza a plan Blaze (pago por uso).

---

## 🐛 **Troubleshooting:**

### **Error: "Storage not configured"**

**Solución**: Habilita Storage en Firebase Console (Paso 1 arriba)

### **Error: "Permission denied"**

**Solución**: Verifica que las reglas estén publicadas correctamente (Paso 2)

### **Error: "File too large"**

**Solución**: Reduce el tamaño de la imagen a menos de 5MB

### **Error: "Invalid file type"**

**Solución**: Usa solo archivos de imagen (JPG, PNG, GIF, WEBP)

### **La foto no se muestra después de subir**

**Solución**:

1. Verifica que el `photoURL` se guardó en Firestore
2. Revisa la consola del navegador por errores
3. Asegúrate que Storage tiene las reglas correctas

---

## 📊 **Monitoreo:**

### **Ver Archivos Subidos:**

1. Firebase Console → Storage
2. Click en **"Files"**
3. Navega a `profile_pictures/`
4. Verás todas las fotos subidas

### **Ver Estadísticas:**

1. Firebase Console → Storage → **"Usage"**
2. Verás:
   - Total de archivos
   - Espacio usado
   - Descargas del mes
   - Gráficos de uso

---

## 🎨 **Optimización de Imágenes (Opcional):**

Para mejorar rendimiento, puedes:

### **1. Comprimir antes de subir (Frontend):**

```typescript
import imageCompression from 'browser-image-compression';

async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1024,
    useWebWorker: true,
  };

  return await imageCompression(file, options);
}
```

### **2. Usar Cloud Functions para resize automático:**

Puedes configurar una Cloud Function que automáticamente genere versiones optimizadas (thumbnail, medium, large) cuando se suba una imagen.

---

## ✅ **Checklist de Configuración:**

- [ ] Storage habilitado en Firebase
- [ ] Reglas de seguridad publicadas
- [ ] Región configurada (southamerica-east1)
- [ ] CORS configurado (si aplica)
- [ ] Probado subir foto
- [ ] Probado eliminar foto
- [ ] Monitoreado uso en consola

---

**¡El sistema de fotos de perfil está listo!** 🎉

Los usuarios ahora pueden subir fotos de hasta 5MB con una experiencia visual mejorada y almacenamiento confiable en Firebase Storage.
