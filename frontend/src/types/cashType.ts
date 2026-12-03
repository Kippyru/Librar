export type CashMovementType = 'CASH_IN' | 'CASH_OUT';

export type CashMovementReason =
    | 'SALE'
    | 'REFUND'
    | 'DEPOSIT'
    | 'WITHDRAWAL'
    | 'ADJUSTMENT';

export type CashRegisterStatus = 'OPEN' | 'CLOSED';

export type PaymentMethod = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'MIXTO';

export interface CashMovementResponse {
    id: number;
    occurredAt: string;
    type: CashMovementType;
    reason: CashMovementReason;
    amount: number;
    description: string | null;
}

export interface CashRegisterCountResponse {
    openingAmount: number;
    cashIn: number;
    cashOut: number;
    expectedAmount: number;
    actualAmount: number | null;
    difference: number | null;
    salesCash: number;
    salesTransfer: number;
    salesCard: number;
}

export interface CashRegisterOpenRequest {
    openingAmount: number;
    notes?: string;
}

export interface CashRegisterCloseRequest {
    closingAmount: number;
    notes?: string;
}

export interface CashMovementRequest {
    type: CashMovementType;
    reason: CashMovementReason;
    amount: number;
    description?: string;
}

export interface CashRegisterResponse {
    id: number;
    sucursalId: number;
    userId: number;
    openingAmount: number;
    closingAmount: number | null;
    expectedAmount: number | null;
    difference: number | null;
    openedAt: string;
    closedAt: string | null;
    status: CashRegisterStatus;
    notes: string | null;
}

export interface OpenCashFormValues extends CashRegisterOpenRequest {}

export interface MovementFormValues extends CashMovementRequest {}

export interface CloseCashFormValues extends CashRegisterCloseRequest {}
