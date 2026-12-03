import { useQuery } from '@tanstack/react-query';

import { axiosClient } from '../services/axiosClient';
import { categoryService } from '../services/categoryService';
import type { Product, Supplier } from '../types/productTypes';

// Prefijo común: invalidar PRODUCTS_KEY refresca activos e inactivos juntos
export const PRODUCTS_KEY = ['products'] as const;
export const productsKey = (active: boolean) =>
    [...PRODUCTS_KEY, active ? 'active' : 'inactive'] as const;

export const fetchProducts = async (active: boolean) =>
    (await axiosClient.get<Product[]>('/api/product/list', { params: { active } })).data;

// active = true  -> productos en uso
// active = false -> dados de baja (para reactivarlos)
export const useProducts = (active = true) =>
    useQuery({
        queryKey: productsKey(active),
        staleTime: 30_000,
        queryFn: () => fetchProducts(active),
    });

export const useCategories = () =>
    useQuery({
        queryKey: ['categories'],
        staleTime: 10 * 60_000,
        refetchOnWindowFocus: false,
        queryFn: () => categoryService.getAll(),
    });

export const useSuppliers = () =>
    useQuery({
        queryKey: ['suppliers'],
        staleTime: 10 * 60_000,
        refetchOnWindowFocus: false,
        // TODO: ajustá la ruta/servicio a como tengas proveedores en tu backend
        queryFn: async () =>
            (await axiosClient.get<Supplier[]>('/api/supplier/list')).data,
    });