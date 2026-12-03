import { axiosClient } from "./axiosClient";
import type { Tax, TaxRequest, TaxUpdateRequest } from '../types/taxTypes';


const TAX_URL = '/api/taxes';

export const taxService = {
    async getAll(): Promise<Tax[]> {
        const response = await axiosClient.get<Tax[]>(TAX_URL);
        return response.data;
    },

    async getById(id: number): Promise<Tax> {
        const response = await axiosClient.get<Tax>(`${TAX_URL}/${id}`);
        return response.data;
    },

    async create(data: TaxRequest): Promise<Tax> {
        const response = await axiosClient.post<Tax>(TAX_URL, data);
        return response.data;
    },

    async update(id: number, data: TaxRequest): Promise<Tax> {
        const response = await axiosClient.put<Tax>(
            `${TAX_URL}/${id}`,
            data
        );

        return response.data;
    },

    async activate(id: number): Promise<void> {
        await axiosClient.patch(`${TAX_URL}/${id}/activate`);
    },

    async deactivate(id: number): Promise<void> {
        await axiosClient.patch(`${TAX_URL}/${id}/deactivate`);
    },
};
