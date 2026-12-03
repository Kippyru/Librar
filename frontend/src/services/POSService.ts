import { axiosClient } from './axiosClient';

export type PaymentMethod =
    | 'EFECTIVO'
    | 'TRANSFERENCIA'
    | 'TARJETA'
    | 'MIXTO';

export type IndividualPaymentMethod = Exclude<
    PaymentMethod,
    'MIXTO'
>;

export interface SalePaymentRequest {
    paymentMethod: IndividualPaymentMethod;
    amount: number;
}


export interface SaleDetailRequest {
    productId: number;
    quantity: number;
}

export interface SaleRequest {
    sucursalId: number;
    cashRegisterId: number;
    paymentMethod: PaymentMethod;
    details: {
        productId: number;
        quantity: number;
    }[];
    payments: SalePaymentRequest[];
}

export interface SaleDetailResponse {
    id: number;
    productId: number;
    quantity: number;
    unitPrice: number; // neto
    taxRate: number;   // % total de impuestos de la línea
    taxAmount: number; // impuestos de la línea
    subtotal: number;  // total de la línea, impuestos incluidos
}

export interface SaleResponse {
    id: number;
    userId: number;
    sucursalId: number;
    cashRegisterId: number;
    totalAmount: number; // lo que pagó el cliente, impuestos incluidos
    taxAmount: number;   // cuánto de ese total son impuestos
    paymentMethod: SaleRequest['paymentMethod'];
    status: string;
    createdAt: string;
    details: SaleDetailResponse[];
}

// Producto tal como lo ve el POS (lo calcula el backend; no trae costo de compra)
export interface PosProduct {
    id: number;
    barcode: string;
    name: string;
    sellingPrice: number; // neto, sin impuestos
    taxRate: number;      // % total de impuestos aplicados
    finalPrice: number;   // precio al público: es el que se cobra
}

// Se mantiene por compatibilidad con otras pantallas que lo importen
export interface Product {
    id: number;
    barcode: string;
    name: string;
    description?: string;
    purchasePrice: number;
    sellingPrice: number;
    minimumStock: number;
    category?: number;
    supplier?: number;
    imagenUrl?: string;
    active?: boolean;
}

export const posService = {
    searchProducts: async (query: string): Promise<PosProduct[]> => {
        const normalizedQuery = query.trim();

        const response = await axiosClient.get<PosProduct[]>(
            '/api/product/pos',
            { params: normalizedQuery ? { q: normalizedQuery } : undefined },
        );

        return response.data;
    },

    registerSale: async (
        userId: number,
        request: SaleRequest
    ): Promise<SaleResponse> => {
        const response = await axiosClient.post<SaleResponse>(
            `/api/sales/user/${userId}`,
            request
        );

        return response.data;
    },
};