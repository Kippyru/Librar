import type { Dayjs } from 'dayjs';

export type TaxAssignmentScope = 'GLOBAL' | 'CATEGORY' | 'PRODUCT';

export type TaxAssignmentOperation = 'SALE' | 'PURCHASE' | 'BOTH';

export type TaxAssignmentEffect = 'APPLY' | 'EXCLUDE';


export interface TaxAssignment {
    id: number;

    taxId: number;
    taxName: string;

    scope: TaxAssignmentScope;

    categoryId: number | null;
    productId: number | null;

    operation: TaxAssignmentOperation;
    effect: TaxAssignmentEffect;

    priority: number;

    validFrom: string;
    validUntil: string | null;

    active: boolean;
}

export interface TaxAssignmentRequest {
    taxId: number;

    scope: TaxAssignmentScope;

    categoryId: number | null;
    productId: number | null;

    operation: TaxAssignmentOperation;
    effect: TaxAssignmentEffect;

    priority: number;

    validFrom: string;
    validUntil: string | null;
}

export interface TaxAssignmentFormValues {
    taxId: number;

    scope: TaxAssignmentScope;

    categoryId: number | null;
    productId: number | null;

    operation: TaxAssignmentOperation;
    effect: TaxAssignmentEffect;

    priority: number;

    validFrom: Dayjs;
    validUntil: Dayjs | null;
}
