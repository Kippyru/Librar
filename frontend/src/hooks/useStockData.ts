import { useQuery } from '@tanstack/react-query';

import { stockService } from '../services/stockService';

export const STOCK_KEY = ['stock'] as const;

export const useStock = () =>
    useQuery({
        queryKey: STOCK_KEY,
        staleTime: 30_000,
        queryFn: () => stockService.getAll(),
    });
