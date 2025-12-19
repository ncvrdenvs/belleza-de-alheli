import { NextRequest, NextResponse } from 'next/server';
import { initAdmin } from '@/firebase/server';
import { getStorage } from 'firebase-admin/storage';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const folder = formData.get('folder') as string || 'carousel';

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No se proporcionó ningún archivo' },
        { status: 400 }
      );
    }

    console.log('📤 [UPLOAD] Subiendo archivo:', file.name, 'a carpeta:', folder);

    // Inicializar Firebase Admin
    const app = await initAdmin();
    const bucket = getStorage(app).bucket();

    // Convertir el archivo a buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Crear nombre único para el archivo
    const timestamp = Date.now();
    const fileName = `${timestamp}_${file.name.replace(/\s+/g, '_')}`;
    
    // Ruta en Firebase Storage
    const storagePath = `images/${folder}/${fileName}`;
    
    console.log('💾 [UPLOAD] Guardando en Storage:', storagePath);

    // Crear archivo en Firebase Storage
    const fileUpload = bucket.file(storagePath);

    // Subir con metadata
    await fileUpload.save(buffer, {
      metadata: {
        contentType: file.type,
        metadata: {
          firebaseStorageDownloadTokens: timestamp.toString(), // Para URL pública
        }
      },
      public: true, // Hacer el archivo público
    });

    // Hacer el archivo público explícitamente
    await fileUpload.makePublic();

    // Obtener la URL pública
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

    console.log(`✅ [UPLOAD] Imagen guardada en Firebase Storage: ${publicUrl}`);

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName: fileName,
      storagePath: storagePath
    });

  } catch (error: any) {
    console.error('❌ [UPLOAD] Error al subir imagen:', error);
    console.error('❌ [UPLOAD] Stack:', error.stack);
    return NextResponse.json(
      { success: false, error: error.message || 'Error al subir la imagen' },
      { status: 500 }
    );
  }
}
