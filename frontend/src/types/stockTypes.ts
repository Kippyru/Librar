export interface StockSucursal {
    id: number;
    product: number;
    sucursal: number;
    amount: number;
}

export interface StockAddRequest {
    productId: number;
    quantity: number;
}
