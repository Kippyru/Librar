export interface Category {
    id: number;
    name: string;
    description: string | null;
    active: boolean;
}

export interface CategoryRequest {
    name: string;
    description: string | null;
}
