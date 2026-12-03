import { axiosClient } from '../services/axiosClient';

import type {
    TaxRate,
    TaxRateRequest,
    CloseTaxRateRequest,
    TaxRateUpdateRequest,
} from '../types/taxRateTypes';

const BASE_URL = '/api/taxes';

export const taxRateService = {
    async getAll(taxId: number): Promise<TaxRate[]> {
        const response = await axiosClient.get<TaxRate[]>(
            `${BASE_URL}/${taxId}/rates`
        );

        return response.data;
    },

    async getCurrent(taxId: number): Promise<TaxRate> {
        const response = await axiosClient.get<TaxRate>(
            `${BASE_URL}/${taxId}/rates/current`
        );

        return response.data;
    },

    async create(
        taxId: number,
        data: TaxRateRequest
    ): Promise<TaxRate> {
        const response = await axiosClient.post<TaxRate>(
            `${BASE_URL}/${taxId}/rates`,
            data
        );

        return response.data;
    },

    async close(
        taxId: number,
        rateId: number,
        data: CloseTaxRateRequest
    ): Promise<void> {
        await axiosClient.patch(
            `${BASE_URL}/${taxId}/rates/${rateId}/close`,
            data
        );
    },

    async update(
        taxId: number,
        rateId: number,
        data: TaxRateUpdateRequest
    ): Promise<TaxRate> {
        const response = await axiosClient.put<TaxRate>(
            `${BASE_URL}/${taxId}/rates/${rateId}`,
            data
        );

        return response.data;
    },
};