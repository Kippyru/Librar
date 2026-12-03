import { axiosClient } from './axiosClient';

import type { StockAddRequest, StockSucursal } from '../types/stockTypes';

const BASE_URL = '/api/stocksucursal';

export const stockService = {
    async getAll(): Promise<StockSucursal[]> {
        const response = await axiosClient.get<StockSucursal[]>(`${BASE_URL}/list`);

        return response.data;
    },

    // Suma stock a la sucursal del usuario logueado (la decide el backend, no el front)
    async addStock(data: StockAddRequest): Promise<StockSucursal> {
        const response = await axiosClient.post<StockSucursal>(`${BASE_URL}/add`, data);

        return response.data;
    },
};
