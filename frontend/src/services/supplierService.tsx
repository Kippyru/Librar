import { axiosClient } from './axiosClient';

import type { Supplier, SupplierRequest } from '../types/supplierTypes';

const BASE_URL = '/api/supplier';

export const supplierService = {
    async getAll(): Promise<Supplier[]> {
        const response = await axiosClient.get<Supplier[]>(`${BASE_URL}/list`);

        return response.data;
    },

    async create(data: SupplierRequest): Promise<void> {
        await axiosClient.post(BASE_URL, data);
    },

    async update(id: number, data: SupplierRequest): Promise<void> {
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
