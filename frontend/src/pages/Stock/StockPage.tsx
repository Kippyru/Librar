import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, Input, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined } from '@ant-design/icons';

import StockAddModal from '../../components/StockAddModal';
import { STOCK_KEY, useStock } from '../../hooks/useStockData';
import { useMe } from '../../hooks/useMe';
import { useProducts } from '../../hooks/useProductData';
import { useSucursales } from '../../hooks/useSucursalData';

import type { Product } from '../../types/productTypes';

const { Title, Text } = Typography;

interface StockRow {
    id: number;
    product: number;
    sucursal: number;
    amount: number;
    productName: string;
    barcode: string;
    minimumStock: number;
    productActive: boolean;
    sucursalName: string;
    isLow: boolean;
}

const StockPage = () => {
    const queryClient = useQueryClient();

    const { data: me } = useMe();
    const { data: stocks = [], isLoading } = useStock();
    const { data: activeProducts = [] } = useProducts();
    const { data: inactiveProducts = [] } = useProducts(false);
    const { data: sucursales = [] } = useSucursales();

    // Sucursal asignada al usuario (el admin no tiene: solo consulta)
    const mySucursal = me?.sucursal ?? null;

    // undefined = el usuario todavía no eligió => por defecto su sucursal (o todas si es admin)
    // null      = todas las sucursales
    const [filterSucursal, setFilterSucursal] = useState<number | null | undefined>(undefined);
    const activeFilter = filterSucursal === undefined ? mySucursal : filterSucursal;

    const [search, setSearch] = useState('');
    const [lowOnly, setLowOnly] = useState(false);
    const [addModal, setAddModal] = useState<{ open: boolean; productId?: number }>({ open: false });

    // Productos activos e inactivos juntos: el stock de un producto dado de baja
    // sigue existiendo y tiene que mostrar su nombre
    const productMap = useMemo(() => {
        const map = new Map<number, { product: Product; active: boolean }>();

        inactiveProducts.forEach((product) => map.set(product.id, { product, active: false }));
        activeProducts.forEach((product) => map.set(product.id, { product, active: true }));

        return map;
    }, [activeProducts, inactiveProducts]);

    const sucursalMap = useMemo(
        () => new Map(sucursales.map((sucursal) => [sucursal.id, sucursal])),
        [sucursales],
    );

    // Stock de MI sucursal por producto (para mostrar "actual → quedará en" al agregar)
    const myStockByProduct = useMemo(() => {
        const map = new Map<number, number>();

        stocks.forEach((stock) => {
            if (stock.sucursal === mySucursal) map.set(stock.product, stock.amount);
        });

        return map;
    }, [stocks, mySucursal]);

    const baseRows = useMemo<StockRow[]>(() => {
        const term = search.trim().toLowerCase();

        return stocks
            .filter((stock) => activeFilter === null || stock.sucursal === activeFilter)
            .map((stock) => {
                const entry = productMap.get(stock.product);
                const minimumStock = entry?.product.minimumStock ?? 0;
                const productActive = entry?.active ?? false;

                return {
                    id: stock.id,
                    product: stock.product,
                    sucursal: stock.sucursal,
                    amount: stock.amount,
                    productName: entry?.product.name ?? `Producto #${stock.product}`,
                    barcode: entry?.product.barcode ?? '',
                    minimumStock,
                    productActive,
                    sucursalName: sucursalMap.get(stock.sucursal)?.name ?? `Sucursal #${stock.sucursal}`,
                    // Un producto dado de baja no cuenta como "stock bajo"
                    isLow: productActive && stock.amount <= minimumStock,
                };
            })
            .filter((row) => !term || `${row.productName} ${row.barcode}`.toLowerCase().includes(term));
    }, [stocks, activeFilter, productMap, sucursalMap, search]);

    const rows = useMemo(
        () => (lowOnly ? baseRows.filter((row) => row.isLow) : baseRows),
        [baseRows, lowOnly],
    );

    const lowCount = useMemo(() => baseRows.filter((row) => row.isLow).length, [baseRows]);

    const columns: TableColumnsType<StockRow> = [
        // Si ya se filtró por una sucursal, esta columna sobra
        ...(activeFilter === null
            ? [
                  {
                      title: 'Sucursal',
                      dataIndex: 'sucursalName',
                      sorter: (a: StockRow, b: StockRow) => a.sucursalName.localeCompare(b.sucursalName),
                  },
              ]
            : []),
        {
            title: 'Producto',
            dataIndex: 'productName',
            sorter: (a, b) => a.productName.localeCompare(b.productName),
            render: (_, row) => (
                <div>
                    <Text strong>{row.productName}</Text>{' '}
                    {!row.productActive && <Tag>Dado de baja</Tag>}
                    {row.barcode && (
                        <div>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {row.barcode}
                            </Text>
                        </div>
                    )}
                </div>
            ),
        },
        {
            title: 'Cantidad',
            dataIndex: 'amount',
            align: 'right',
            sorter: (a, b) => a.amount - b.amount,
            defaultSortOrder: 'ascend', // lo más bajo primero
            render: (amount: number) => <strong>{amount}</strong>,
        },
        {
            title: 'Estado',
            key: 'status',
            render: (_, row) => {
                if (!row.productActive) return <Text type="secondary">—</Text>;

                return row.isLow ? (
                    <Tag color="red">Stock bajo (mín. {row.minimumStock})</Tag>
                ) : (
                    <Tag color="green">Normal (mín. {row.minimumStock})</Tag>
                );
            },
        },
        // Solo quien tiene sucursal asignada puede modificar stock, y solo el de la suya
        ...(mySucursal !== null
            ? [
                  {
                      title: '',
                      key: 'actions',
                      width: 130,
                      render: (_: unknown, row: StockRow) =>
                          row.sucursal === mySucursal && row.productActive ? (
                              <Button
                                  type="link"
                                  icon={<PlusOutlined />}
                                  onClick={() => setAddModal({ open: true, productId: row.product })}
                              >
                                  Agregar
                              </Button>
                          ) : null,
                  },
              ]
            : []),
    ];

    return (
        <div style={{ padding: 24 }}>
            <Card>
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 16,
                        marginBottom: 16,
                        flexWrap: 'wrap',
                    }}
                >
                    <Space size="middle" wrap>
                        <Title level={3} style={{ margin: 0 }}>
                            Stock
                        </Title>
                        {lowCount > 0 && <Tag color="red">{lowCount} con stock bajo</Tag>}
                    </Space>

                    {mySucursal !== null && (
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setAddModal({ open: true })}
                        >
                            Agregar stock
                        </Button>
                    )}
                </div>

                <Space wrap style={{ marginBottom: 16 }}>
                    <Select
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        placeholder="Todas las sucursales"
                        style={{ width: 260 }}
                        value={activeFilter ?? undefined}
                        onChange={(value: number | undefined) => setFilterSucursal(value ?? null)}
                        options={[...sucursales]
                            .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name))
                            .map((sucursal) => ({
                                label: sucursal.active ? sucursal.name : `${sucursal.name} (dada de baja)`,
                                value: sucursal.id,
                            }))}
                    />

                    <Input.Search
                        allowClear
                        placeholder="Buscar producto o código..."
                        style={{ width: 260 }}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <Space>
                        <Text>Solo stock bajo</Text>
                        <Switch checked={lowOnly} onChange={setLowOnly} />
                    </Space>
                </Space>

                {me && mySucursal === null && (
                    <div style={{ marginBottom: 16 }}>
                        <Text type="secondary">
                            Tu usuario no tiene una sucursal asignada: podés consultar el stock, pero no modificarlo.
                        </Text>
                    </div>
                )}

                <Table<StockRow>
                    rowKey="id"
                    columns={columns}
                    dataSource={rows}
                    loading={isLoading}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 10, showSizeChanger: true, hideOnSinglePage: true }}
                    locale={{
                        emptyText: lowOnly ? 'No hay productos con stock bajo' : 'No hay stock para mostrar',
                    }}
                />
            </Card>

            <StockAddModal
                open={addModal.open}
                sucursalName={
                    mySucursal !== null ? (sucursalMap.get(mySucursal)?.name ?? 'tu sucursal') : ''
                }
                products={activeProducts}
                currentStock={myStockByProduct}
                initialProductId={addModal.productId}
                onClose={() => setAddModal({ open: false })}
                onSaved={() => {
                    setAddModal({ open: false });
                    void queryClient.invalidateQueries({ queryKey: STOCK_KEY });
                }}
            />
        </div>
    );
};

export default StockPage;
