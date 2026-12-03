import type { TaxRate } from "./taxRateTypes";

export interface Tax {
    id: number;
    code: string;
    name: string;
    description: string | null;
    calculationType: string;
    active: boolean;
    createdAt?: string;
    updatedAt?: string;
    currentRate: TaxRate | null, classification: string | null
}

export interface TaxRequest {
    code: string;
    name: string;
    description: string | null;
    calculationType: string;
}

export interface TaxUpdateRequest extends TaxRequest {
    active: boolean;
}
