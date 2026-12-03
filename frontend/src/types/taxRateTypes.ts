export interface TaxRate {
    id: number;
    taxId: number;
    value: number;
    validFrom: string;
    validUntil: string | null;
    createdAt?: string;
}

export interface TaxRateRequest {
    value: number;
    validFrom: string;
}

export interface CloseTaxRateRequest {
    validUntil: string;
}

export interface TaxRateUpdateRequest {
    value: number;
    validFrom: string;
    validUntil: string | null;
}