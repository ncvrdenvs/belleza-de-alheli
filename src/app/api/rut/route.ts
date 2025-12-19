
import { NextResponse, type NextRequest } from 'next/server';

function formatRutToCanonical(rut: string): string {
    let cleanRut = rut.replace(/[\.\-]/g, '');
    if (!cleanRut) return '';
    const dv = cleanRut.slice(-1).toUpperCase();
    const body = cleanRut.slice(0, -1);
    return `${body}-${dv}`;
}

function validateRut(rut: string): boolean {
    if (!rut || rut.length < 3) return false;
    
    let cleanRut = rut.replace(/[\.\-]/g, '').toUpperCase();
    const providedDv = cleanRut.slice(-1);
    let rutBody = cleanRut.slice(0, -1);

    if (!/^\d+$/.test(rutBody) || !/^[0-9K]$/.test(providedDv)) return false;
    
    let suma = 0;
    let multiplicador = 2;
    
    for (let i = rutBody.length - 1; i >= 0; i--) {
        suma += parseInt(rutBody.charAt(i), 10) * multiplicador;
        multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
    }
    
    const resto = suma % 11;
    const preDv = 11 - resto;
    
    let calculatedDv: string;
    if (preDv === 11) calculatedDv = '0';
    else if (preDv === 10) calculatedDv = 'K';
    else calculatedDv = String(preDv);
    
    return calculatedDv === providedDv;
}

// Base de datos ficticia para simular la consulta a un servicio externo
const externalRutService: { [key: string]: { firstName: string, secondName?: string, firstLastName: string, secondLastName: string } } = {
    '11111111-1': { firstName: 'Pedro', secondName: 'Antonio', firstLastName: 'García', secondLastName: 'López' },
    '98765432-1': { firstName: 'Maria', secondName: 'Isabel', firstLastName: 'Gonzalez', secondLastName: 'Rojas' },
};


export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const rut = searchParams.get('rut');

    if (!rut) {
        return NextResponse.json({ error: 'El parámetro RUT es obligatorio.' }, { status: 400 });
    }

    if (!validateRut(rut)) {
        return NextResponse.json({ error: 'El RUT proporcionado es inválido. Por favor, revíselo.' }, { status: 400 });
    }
    
    const canonicalRut = formatRutToCanonical(rut);
    
    // Simular consulta a servicio externo
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const personFromExternalService = externalRutService[canonicalRut];

    if (personFromExternalService) {
        return NextResponse.json(personFromExternalService, { status: 200 });
    }
    
    // Si el RUT es válido pero no está en nuestro servicio ficticio, indicamos que no se encontraron datos.
    return NextResponse.json(
        { error: 'No se encontraron datos para el RUT consultado en el servicio externo.' },
        { status: 404 } 
    );
}
