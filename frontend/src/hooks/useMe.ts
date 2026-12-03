import { useQuery } from '@tanstack/react-query';

import { userService } from '../services/userService';

export const ME_KEY = ['me'] as const;

// Usuario logueado (incluye su sucursal asignada). Al cerrar sesión hay que
// limpiar la caché (queryClient.clear()) para no mostrar datos del usuario anterior.
export const useMe = () =>
    useQuery({
        queryKey: ME_KEY,
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        queryFn: () => userService.getMe(),
    });
