
interface EmailPayload {
    to: string;
    subject: string;
    html: string;
    templateId?: string;
    dynamicTemplateData?: Record<string, any>;
}

/**
 * Envía un correo electrónico utilizando la API interna.
 * @param payload - El objeto con los detalles del correo.
 * @returns Una promesa que se resuelve con la respuesta del servidor.
 */
export async function sendEmail(payload: EmailPayload) {
    try {
        const response = await fetch('/api/send-email', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error al enviar el correo');
        }

        return await response.json();
    } catch (error) {
        console.error('Error en la función sendEmail:', error);
        throw error;
    }
}
