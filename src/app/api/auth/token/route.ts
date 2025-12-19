import { NextRequest, NextResponse } from 'next/server';
import { generateUserSessionToken } from '@/lib/jwt';
import { getAuth } from 'firebase-admin/auth';
import { initAdmin } from '@/firebase/server';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * Endpoint para generar tokens JWT para usuarios autenticados
 * POST /api/auth/token
 */
export async function POST(request: NextRequest) {
  try {
    const { firebaseToken } = await request.json();

    if (!firebaseToken) {
      return NextResponse.json(
        { error: 'Firebase token requerido' },
        { status: 400 }
      );
    }

    // Inicializar admin y obtener db
    const app = await initAdmin();
    const adminDb = getFirestore(app);

    // Verificar el token de Firebase
    const decodedToken = await getAuth().verifyIdToken(firebaseToken);
    const userId = decodedToken.uid;
    const email = decodedToken.email || '';

    // Obtener el rol del usuario desde Firestore
    const userDoc = await adminDb.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const role = userData?.role || 'user';

    // Generar token JWT
    const jwtToken = await generateUserSessionToken(userId, email, role);

    return NextResponse.json({
      token: jwtToken,
      expiresIn: '7d',
      userId,
      email,
      role,
    });
  } catch (error: any) {
    console.error('Error generando token JWT:', error);
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json(
        { error: 'Token de Firebase expirado' },
        { status: 401 }
      );
    }

    if (error.code === 'auth/argument-error') {
      return NextResponse.json(
        { error: 'Token de Firebase inválido' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: 'Error generando token de autenticación' },
      { status: 500 }
    );
  }
}

/**
 * Endpoint para renovar tokens JWT
 * PUT /api/auth/token
 */
export async function PUT(request: NextRequest) {
  try {
    const { refreshToken } = await request.json();

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Refresh token requerido' },
        { status: 400 }
      );
    }

    // Verificar el refresh token contra Firebase
    const decodedToken = await getAuth().verifyIdToken(refreshToken);
    const userId = decodedToken.uid;
    const email = decodedToken.email || '';

    //Inicializar admin y obtener db
    const app = await initAdmin();
    const adminDb = getFirestore(app);

    // Obtener rol actualizado
    const userDoc = await adminDb.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const role = userData?.role || 'user';

    // Generar nuevo token JWT
    const newJwtToken = await generateUserSessionToken(userId, email, role);

    return NextResponse.json({
      token: newJwtToken,
      expiresIn: '7d',
    });
  } catch (error) {
    console.error('Error renovando token:', error);
    return NextResponse.json(
      { error: 'Error renovando token' },
      { status: 401 }
    );
  }
}
