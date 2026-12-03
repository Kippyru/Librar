import { useQuery } from '@tanstack/react-query';

import { sucursalService } from '../services/sucursalService';
import { userService } from '../services/userService';

export const SUCURSALES_KEY = ['sucursales'] as const;
export const USERS_KEY = ['users'] as const;

export const useSucursales = () =>
    useQuery({
        queryKey: SUCURSALES_KEY,
        staleTime: 60_000,
        queryFn: () => sucursalService.getAll(),
    });

export const useUsers = () =>
    useQuery({
        queryKey: USERS_KEY,
        staleTime: 60_000,
        queryFn: () => userService.getAll(),
    });
