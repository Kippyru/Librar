import axios from 'axios';

// Devuelve el mensaje que manda el backend ({ message }) o un texto por defecto.
export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'No se pudo conectar con el servidor';

    const data = error.response.data as { message?: string } | string | undefined;

    if (typeof data === 'string' && data.trim()) return data;
    if (data && typeof data === 'object' && data.message) return data.message;
  }

  return fallback;
}