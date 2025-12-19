import { NextRequest, NextResponse } from 'next/server';
import { verifyJWT, extractTokenFromHeader } from './jwt';

/**
 * Middleware para proteger rutas que requieren autenticación
 */
export async function requireAuth(request: NextRequest): Promise<{
  authorized: boolean;
  userId?: string;
  email?: string;
  role?: string;
  response?: NextResponse;
}> {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader || '');

  if (!token) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'No autorizado - Token no proporcionado' },
        { status: 401 }
      ),
    };
  }

  const payload = await verifyJWT(token);

  if (!payload) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'No autorizado - Token inválido o expirado' },
        { status: 401 }
      ),
    };
  }

  return {
    authorized: true,
    userId: payload.sub,
    email: payload.email,
    role: payload.role,
  };
}

/**
 * Middleware para proteger rutas que requieren rol de administrador
 */
export async function requireAdmin(request: NextRequest): Promise<{
  authorized: boolean;
  userId?: string;
  email?: string;
  response?: NextResponse;
}> {
  const authResult = await requireAuth(request);

  if (!authResult.authorized) {
    return authResult;
  }

  if (authResult.role !== 'admin') {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Acceso denegado - Se requieren permisos de administrador' },
        { status: 403 }
      ),
    };
  }

  return {
    authorized: true,
    userId: authResult.userId,
    email: authResult.email,
  };
}

/**
 * Helper para validar permisos en API routes
 */
export async function validateApiAuth(
  request: NextRequest,
  requiredRole?: 'admin' | 'user'
): Promise<{
  success: boolean;
  userId?: string;
  email?: string;
  role?: string;
  error?: NextResponse;
}> {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader || '');

  if (!token) {
    return {
      success: false,
      error: NextResponse.json(
        { error: 'Token de autenticación requerido' },
        { status: 401 }
      ),
    };
  }

  const payload = await verifyJWT(token);

  if (!payload) {
    return {
      success: false,
      error: NextResponse.json(
        { error: 'Token inválido o expirado' },
        { status: 401 }
      ),
    };
  }

  // Verificar rol si es requerido
  if (requiredRole && payload.role !== requiredRole) {
    return {
      success: false,
      error: NextResponse.json(
        { error: `Se requiere rol de ${requiredRole}` },
        { status: 403 }
      ),
    };
  }

  return {
    success: true,
    userId: payload.sub,
    email: payload.email,
    role: payload.role,
  };
}
