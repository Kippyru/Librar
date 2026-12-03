import { useQuery } from '@tanstack/react-query';

import { supplierService } from '../services/supplierService';

// Misma clave para todos los consumidores: se cachea una sola vez
export const SUPPLIERS_KEY = ['suppliers'] as const;

// Lista completa (activos e inactivos) para la pantalla de administración
export const useAllSuppliers = () =>
    useQuery({
        queryKey: SUPPLIERS_KEY,
        staleTime: 60_000,
        queryFn: () => supplierService.getAll(),
    });
