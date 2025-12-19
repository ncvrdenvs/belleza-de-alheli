
import { NextResponse, type NextRequest } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { initAdmin } from '@/firebase/server';

export async function POST(request: NextRequest) {
  // If the service account is not available, do not attempt to create a session.
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
    return NextResponse.json({ status: 'success', message: 'Firebase Admin not initialized.' });
  }

  const { idToken } = await request.json();

  if (!idToken) {
    return NextResponse.json({ error: 'ID token is required' }, { status: 400 });
  }
  
  await initAdmin();

  const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days
  try {
    const sessionCookie = await getAuth().createSessionCookie(idToken, { expiresIn });
    const response = NextResponse.json({ status: 'success' });
    response.cookies.set('session', sessionCookie, {
      maxAge: expiresIn,
      httpOnly: true,
      secure: true,
      path: '/',
    });
    return response;
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create session cookie' }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
    const response = NextResponse.json({ status: 'success' });
    response.cookies.set('session', '', {
        maxAge: -1, // Expire immediately
        path: '/',
    });
    return response;
}
