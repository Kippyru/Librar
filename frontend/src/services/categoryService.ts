import { axiosClient } from './axiosClient';

import type {
    Category,
    CategoryRequest,
} from '../types/categoryTypes';

export const categoryService = {
    async getAll(): Promise<Category[]> {
        const response = await axiosClient.get<Category[]>(
            '/api/category/list'
        );

        return response.data;
    },

    async getById(id: number): Promise<Category> {
        const response = await axiosClient.get<Category>(
            `/api/category/list/${id}`
        );

        return response.data;
    },

    async create(data: CategoryRequest): Promise<void> {
        await axiosClient.post('/api/category', data);
    },

    async update(
        id: number,
        data: CategoryRequest
    ): Promise<void> {
        await axiosClient.put(
            `/api/category/update/${id}`,
            data
        );
    },

    async restore(id: number): Promise<void> {
        await axiosClient.put(
            `/api/category/restore/${id}`
        );
    },

    async delete(id: number): Promise<void> {
        await axiosClient.delete(
            `/api/category/delete/${id}`
        );
    },
};
