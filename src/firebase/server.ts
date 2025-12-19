
import { getApps, initializeApp, cert, App } from 'firebase-admin/app';

export async function initAdmin(): Promise<App> {
  const apps = getApps();
  if (apps.length > 0) return apps[0];
  
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccount) throw new Error('Missing FIREBASE_SERVICE_ACCOUNT');
  
  try {
    return initializeApp({ 
      credential: cert(JSON.parse(serviceAccount)),
      storageBucket: 'studio-6502846450-384d6.firebasestorage.app' // ← Configuración del bucket
    });
  } catch (e: any) {
    throw new Error(`Failed to init admin: ${e.message}`);
  }
}
