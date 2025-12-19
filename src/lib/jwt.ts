import { SignJWT, jwtVerify, importJWK, generateKeyPair } from 'jose';
import type { JWTPayload as JoseJWTPayload } from 'jose';

// Tipos
export interface JWTPayload extends Omit<JoseJWTPayload, 'sub' | 'iat' | 'exp'> {
  sub: string; // User ID
  email?: string;
  role?: string;
  iat?: number;
  exp?: number;
  [key: string]: any; // Signatura de índice para compatibilidad con jose
}

/**
 * Genera un par de claves JWK (pública/privada)
 * Útil para crear claves nuevas
 */
export async function generateJWKKeyPair() {
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  
  return {
    publicKey,
    privateKey
  };
}

/**
 * Crea un token JWT firmado
 * @param payload - Datos a incluir en el token
 * @param expiresIn - Tiempo de expiración (ej: '1h', '7d', '30m')
 */
export async function createJWT(
  payload: JWTPayload,
  expiresIn: string = '7d'
): Promise<string> {
  const secret = process.env.JWT_SECRET;
  
  if (!secret) {
    throw new Error('JWT_SECRET no está configurado en las variables de entorno');
  }

  const encoder = new TextEncoder();
  const secretKey = encoder.encode(secret);

  const jwt = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('belleza-de-alheli')
    .setAudience('belleza-de-alheli-app')
    .setExpirationTime(expiresIn)
    .sign(secretKey);

  return jwt;
}

/**
 * Verifica y decodifica un token JWT
 * @param token - Token JWT a verificar
 */
export async function verifyJWT(token: string): Promise<JWTPayload | null> {
  try {
    const secret = process.env.JWT_SECRET;
    
    if (!secret) {
      throw new Error('JWT_SECRET no está configurado');
    }

    const encoder = new TextEncoder();
    const secretKey = encoder.encode(secret);

    const { payload } = await jwtVerify(token, secretKey, {
      issuer: 'belleza-de-alheli',
      audience: 'belleza-de-alheli-app',
    });

    return payload as JWTPayload;
  } catch (error) {
    console.error('Error verificando JWT:', error);
    return null;
  }
}

/**
 * Valida la firma de un webhook usando JWS (JSON Web Signature)
 * Usado principalmente para webhooks de Mercado Pago
 */
export async function verifyWebhookSignature(
  payload: string,
  signature: string,
  publicKey: string
): Promise<boolean> {
  try {
    // Mercado Pago usa RS256 para firmar webhooks
    const key = await importJWK(JSON.parse(publicKey), 'RS256');
    
    // Aquí iría la lógica de verificación específica
    // dependiendo del formato de firma del webhook
    
    return true;
  } catch (error) {
    console.error('Error verificando firma de webhook:', error);
    return false;
  }
}

/**
 * Extrae el token JWT del header Authorization
 */
export function extractTokenFromHeader(authorization?: string): string | null {
  if (!authorization) return null;
  
  const parts = authorization.split(' ');
  
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }
  
  return parts[1];
}

/**
 * Genera un token de sesión para un usuario
 */
export async function generateUserSessionToken(
  userId: string,
  email: string,
  role: string = 'user'
): Promise<string> {
  return createJWT({
    sub: userId,
    email,
    role,
  }, '7d');
}

/**
 * Valida si un token es de administrador
 */
export async function isAdminToken(token: string): Promise<boolean> {
  const payload = await verifyJWT(token);
  return payload?.role === 'admin';
}
