export interface Supplier {
    id: number;
    name: string;
    cellphone: string | null;
    phone: string | null;
    email: string | null;
    note: string | null;
    active: boolean;
}

export interface SupplierRequest {
    name: string;
    cellphone: string | null;
    phone: string | null;
    email: string | null;
    note: string | null;
}
