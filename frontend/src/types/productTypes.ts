import type { ResolvedTax } from '../utils/taxResolver';

export interface Product {
    id: number;
    barcode: string;
    name: string;
    purchasePrice: number; // sin impuestos
    sellingPrice: number; // sin impuestos
    minimumStock: number;
    active?: boolean;

    // Según el DTO pueden venir como ID u objeto
    category: number | { id: number } | null;
    supplier: number | { id: number } | null;
    categoryId?: number;
    supplierId?: number;
}

export const getRelationId = (
    relation: number | { id: number } | null | undefined,
    fallbackId?: number,
): number | undefined => {
    if (typeof relation === 'number') return relation;
    if (relation && typeof relation === 'object') return relation.id;
    return fallbackId;
};

// Producto + datos derivados que se calculan una sola vez para la tabla
export interface ProductRow extends Product {
    resolvedCategoryId?: number;
    categoryName: string;
    taxes: ResolvedTax[];
    taxPct: number;
    marginPct: number;
    finalPrice: number;
}

export interface Supplier {
    id: number;
    name: string;
}