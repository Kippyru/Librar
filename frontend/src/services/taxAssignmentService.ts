import { axiosClient } from '../services/axiosClient';

import type {
    TaxAssignment,
    TaxAssignmentRequest,
} from '../types/taxAssignmentTypes';

const BASE_URL = '/api/tax-assignments';

export const taxAssignmentService = {
    async getByTax(taxId: number): Promise<TaxAssignment[]> {
        const response = await axiosClient.get<TaxAssignment[]>(
            `${BASE_URL}/tax/${taxId}`
        );

        return response.data;
    },

    async getByProduct(productId: number): Promise<TaxAssignment[]> {
        const response = await axiosClient.get<TaxAssignment[]>(
            `${BASE_URL}/product/${productId}`
        );

        return response.data;
    },

    async getByCategory(categoryId: number): Promise<TaxAssignment[]> {
        const response = await axiosClient.get<TaxAssignment[]>(
            `${BASE_URL}/category/${categoryId}`
        );

        return response.data;
    },

    async getById(id: number): Promise<TaxAssignment> {
        const response = await axiosClient.get<TaxAssignment>(
            `${BASE_URL}/${id}`
        );

        return response.data;
    },

    async create(data: TaxAssignmentRequest): Promise<TaxAssignment> {
        const response = await axiosClient.post<TaxAssignment>(
            BASE_URL,
            data
        );

        return response.data;
    },

    async update(
        id: number,
        data: TaxAssignmentRequest
    ): Promise<TaxAssignment> {
        const response = await axiosClient.put<TaxAssignment>(
            `${BASE_URL}/${id}`,
            data
        );

        return response.data;
    },

    async activate(id: number): Promise<void> {
        await axiosClient.patch(`${BASE_URL}/${id}/activate`);
    },

    async deactivate(id: number): Promise<void> {
        await axiosClient.patch(`${BASE_URL}/${id}/deactivate`);
    },
};
