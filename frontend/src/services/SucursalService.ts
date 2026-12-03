import { axiosClient } from './axiosClient';

import type { Sucursal, SucursalRequest } from '../types/sucursalTypes';

const BASE_URL = '/api/sucursal';

export const sucursalService = {
    async getAll(): Promise<Sucursal[]> {
        const response = await axiosClient.get<Sucursal[]>(`${BASE_URL}/list`);

        return response.data;
    },

    async create(data: SucursalRequest): Promise<void> {
        await axiosClient.post(BASE_URL, data);
    },

    async update(id: number, data: SucursalRequest): Promise<void> {
        await axiosClient.put(`${BASE_URL}/update/${id}`, data);
    },

    // Baja lógica: se puede revertir con restore
    async deactivate(id: number): Promise<void> {
        await axiosClient.delete(`${BASE_URL}/delete/${id}`);
    },

    async restore(id: number): Promise<void> {
        await axiosClient.put(`${BASE_URL}/restore/${id}`);
    },
};
