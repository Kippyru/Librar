import { axiosClient } from './axiosClient';

import type {
    CashMovementResponse,
    CashMovementRequest,
    CashRegisterCountResponse,
    CashRegisterCloseRequest,
    CashRegisterOpenRequest,
    CashRegisterResponse,
} from '../types/cashType';

export const cashRegisterService = {
    // Get the open register of a sucursal
    getCurrent: async (
        sucursalId: number
    ): Promise<CashRegisterResponse> => {
        const response = await axiosClient.get<CashRegisterResponse>(
            '/api/cashregister/current',
            { params: { sucursalId } }
        );

        return response.data;
    },

    // Open a register
    open: async (
        sucursalId: number,
        requestData: CashRegisterOpenRequest
    ): Promise<CashRegisterResponse> => {
        const response = await axiosClient.post<CashRegisterResponse>(
            '/api/cashregister/open',
            requestData,
            { params: { sucursalId } }
        );

        return response.data;
    },

    // Get the current count
    count: async (
        cashRegisterId: number
    ): Promise<CashRegisterCountResponse> => {
        const response = await axiosClient.get<CashRegisterCountResponse>(
            `/api/cashregister/${cashRegisterId}/count`
        );

        return response.data;
    },

    // Close the register
    close: async (
        cashRegisterId: number,
        requestData: CashRegisterCloseRequest
    ): Promise<CashRegisterResponse> => {
        const response = await axiosClient.post<CashRegisterResponse>(
            `/api/cashregister/${cashRegisterId}/close`,
            requestData
        );

        return response.data;
    },

    // Register a movement
    registerMovement: async (
        cashRegisterId: number,
        requestData: CashMovementRequest
    ): Promise<CashMovementResponse> => {
        const response = await axiosClient.post<CashMovementResponse>(
            `/api/cash-registers/${cashRegisterId}/movements`,
            requestData
        );

        return response.data;
    },

    // List register movements
    getMovements: async (
        cashRegisterId: number
    ): Promise<CashMovementResponse[]> => {
        const response = await axiosClient.get<CashMovementResponse[]>(
            `/api/cash-registers/${cashRegisterId}/movements`
        );

        return response.data;
    },
};
