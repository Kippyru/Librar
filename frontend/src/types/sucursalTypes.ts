export interface Sucursal {
    id: number;
    name: string;
    address: string | null;
    phone: string | null;
    active: boolean;
}

export interface SucursalRequest {
    name: string;
    address: string | null;
    phone: string | null;
}
