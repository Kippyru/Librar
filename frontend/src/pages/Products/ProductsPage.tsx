import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Input, message, Modal, Popconfirm, Segmented, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EditOutlined, PercentageOutlined, PlusOutlined, StopOutlined, UndoOutlined } from '@ant-design/icons';

import ExcelUploadButton from '../../components/ExcelUploadButton';
import ProductFormDrawer from '../../components/ProductFormDrawer';
import BulkPriceModal from '../../components/BulkPriceModal';
import { axiosClient } from '../../services/axiosClient';
import { PRODUCTS_KEY, fetchProducts, productsKey, useCategories, useProducts } from '../../hooks/useProductData';
import { useTaxCatalog } from '../../hooks/useTaxCatalog';
import { resolveTaxes, sumRates } from '../../utils/taxResolver';
import { finalFromNet, marginFromNet, money } from '../../utils/pricing';
import { getRelationId, type Product, type ProductRow } from '../../types/productTypes';
import { STOCK_KEY } from '../../hooks/useStockData';

const { Title } = Typography;

type View = 'active' | 'inactive';

interface DrawerState {
    open: boolean;
    product: Product | null;
    barcode?: string;
}

const ProductsPage = () => {
    const queryClient = useQueryClient();

    const [view, setView] = useState<View>('active');
    const showInactive = view === 'inactive';

    const { data: products = [], isLoading: loadingProducts } = useProducts(!showInactive);
    const { data: categories = [] } = useCategories();
    const { data: catalog } = useTaxCatalog();

    const [search, setSearch] = useState('');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [bulkOpen, setBulkOpen] = useState(false);
    const [drawer, setDrawer] = useState<DrawerState>({ open: false, product: null });

    const categoryNames = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

    // Se calcula una vez por cambio de datos, no en cada render
    const rows = useMemo<ProductRow[]>(
        () =>
            products.map((p) => {
                const resolvedCategoryId = getRelationId(p.category, p.categoryId);
                const taxes = catalog ? resolveTaxes(catalog, { productId: p.id, categoryId: resolvedCategoryId }) : [];
                const taxPct = sumRates(taxes);

                return {
                    ...p,
                    resolvedCategoryId,
                    categoryName: categoryNames.get(resolvedCategoryId ?? -1) ?? '—',
                    taxes,
                    taxPct,
                    marginPct: marginFromNet(p.purchasePrice, p.sellingPrice),
                    finalPrice: finalFromNet(p.sellingPrice, taxPct),
                };
            }),
        [products, catalog, categoryNames],
    );

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        return term ? rows.filter((r) => `${r.name} ${r.barcode}`.toLowerCase().includes(term)) : rows;
    }, [rows, search]);

  const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      void queryClient.invalidateQueries({ queryKey: STOCK_KEY });
  };

    const changeView = (next: View) => {
        setView(next);
        setSearch('');
        setSelectedIds([]);
    };

    const deactivate = async (product: Product) => {
        try {
            await axiosClient.delete(`/api/product/delete/${product.id}`);
            message.success('Producto dado de baja');
            await refresh();
        } catch (error) {
            console.error(error);
            message.error('No se pudo dar de baja el producto');
        }
    };

    // Al volver un producto suele haber cambiado el costo: se abre la edición enseguida
    const reactivate = async (product: Product) => {
        try {
            await axiosClient.put(`/api/product/restore/${product.id}`);
            await refresh();
            message.success('Producto reactivado. Revisá costo y precio.');
            changeView('active');
            setDrawer({ open: true, product });
        } catch (error) {
            console.error(error);
            message.error('No se pudo reactivar el producto');
        }
    };

    const askReactivate = (product: Product) =>
        Modal.confirm({
            title: 'Producto dado de baja',
            content: `«${product.name}» está dado de baja. ¿Querés reactivarlo?`,
            okText: 'Reactivar',
            cancelText: 'Cancelar',
            onOk: () => reactivate(product),
        });

    // Flujo del lector (Enter): existe => lo abre; dado de baja => ofrece reactivar; no existe => alta con el código
    const handleScan = async () => {
        const code = search.trim();
        if (!code) return;

        const exact = rows.find((r) => r.barcode === code);

        if (exact) {
            setSearch('');
            if (showInactive) askReactivate(exact);
            else setDrawer({ open: true, product: exact });
            return;
        }

        if (!showInactive && /^\d{6,}$/.test(code) && filtered.length === 0) {
            setSearch('');

            try {
                const dormant = await queryClient.fetchQuery({
                    queryKey: productsKey(false),
                    queryFn: () => fetchProducts(false),
                    staleTime: 30_000,
                });
                const match = dormant.find((p) => p.barcode === code);

                if (match) {
                    askReactivate(match);
                    return;
                }
            } catch (error) {
                console.error(error);
            }

            setDrawer({ open: true, product: null, barcode: code });
        }
    };

    const columns: TableColumnsType<ProductRow> = [
        { title: 'Código', dataIndex: 'barcode', width: 140 },
        { title: 'Nombre', dataIndex: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
        {
            title: 'Categoría',
            dataIndex: 'categoryName',
            filters: categories.map((c) => ({ text: c.name, value: c.id })),
            onFilter: (value, r) => r.resolvedCategoryId === value,
        },
        { title: 'Costo', dataIndex: 'purchasePrice', align: 'right', render: (v: number) => money(v) },
        {
            title: 'Ganancia',
            dataIndex: 'marginPct',
            align: 'right',
            sorter: (a, b) => a.marginPct - b.marginPct,
            render: (v: number) => `${v}%`,
        },
        {
            title: 'Impuestos',
            key: 'taxes',
            render: (_, r) =>
                r.taxes.length ? (
                    <Space size={4} wrap>
                        {r.taxes.map((t) => (
                            <Tag key={t.tax.id}>
                                {t.tax.code} {t.rate}%
                            </Tag>
                        ))}
                    </Space>
                ) : (
                    '—'
                ),
        },
        {
            title: 'Precio final',
            dataIndex: 'finalPrice',
            align: 'right',
            sorter: (a, b) => a.finalPrice - b.finalPrice,
            render: (v: number) => <strong>{money(v)}</strong>,
        },
        {
            title: '',
            key: 'actions',
            width: 190,
            render: (_, r) =>
                showInactive ? (
                    <Popconfirm title="¿Reactivar este producto?" okText="Reactivar" cancelText="Cancelar" onConfirm={() => reactivate(r)}>
                        <Button type="link" icon={<UndoOutlined />}>
                            Reactivar
                        </Button>
                    </Popconfirm>
                ) : (
                    <Space size={0}>
                        <Button type="link" icon={<EditOutlined />} onClick={() => setDrawer({ open: true, product: r })}>
                            Editar
                        </Button>
                        <Popconfirm
                            title="¿Dar de baja este producto?"
                            description="Dejará de aparecer en la lista. Podés reactivarlo cuando quieras."
                            okText="Dar de baja"
                            cancelText="Cancelar"
                            onConfirm={() => deactivate(r)}
                        >
                            <Button type="link" danger icon={<StopOutlined />} />
                        </Popconfirm>
                    </Space>
                ),
        },
    ];

    return (
        <div style={{ padding: 24 }}>
            <Card>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
                    <Space size="middle" wrap>
                        <Title level={3} style={{ margin: 0 }}>
                            Productos
                        </Title>
                        <Segmented
                            value={view}
                            onChange={(v) => changeView(v as View)}
                            options={[
                                { label: 'Activos', value: 'active' },
                                { label: 'Dados de baja', value: 'inactive' },
                            ]}
                        />
                    </Space>

                    <Space wrap>
                        {/* Solo onSearch: ya se dispara con Enter (si no, el lector ejecutaba el flujo dos veces) */}
                        <Input.Search
                            autoFocus
                            allowClear
                            value={search}
                            placeholder="Escaneá o buscá por nombre / código..."
                            onChange={(e) => setSearch(e.target.value)}
                            onSearch={handleScan}
                            style={{ width: 320 }}
                        />

                        {!showInactive && (
                            <>
                                <Badge count={selectedIds.length} size="small">
                                    <Button icon={<PercentageOutlined />} onClick={() => setBulkOpen(true)}>
                                        Ajustar precios
                                    </Button>
                                </Badge>

                                <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrawer({ open: true, product: null })}>
                                    Nuevo producto
                                </Button>

                                <ExcelUploadButton onUploadSuccess={refresh} />
                            </>
                        )}
                    </Space>
                </div>

                <Table<ProductRow>
                    rowKey="id"
                    columns={columns}
                    dataSource={filtered}
                    loading={loadingProducts || !catalog}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 15, showSizeChanger: true }}
                    rowSelection={
                        showInactive
                            ? undefined
                            : {
                                selectedRowKeys: selectedIds,
                                preserveSelectedRowKeys: true,
                                onChange: (keys) => setSelectedIds(keys as number[]),
                            }
                    }
                    locale={{ emptyText: showInactive ? 'No hay productos dados de baja' : 'No hay productos' }}
                />
            </Card>

            <ProductFormDrawer
                open={drawer.open}
                product={drawer.product}
                initialBarcode={drawer.barcode}
                onClose={() => setDrawer({ open: false, product: null })}
            />

            <BulkPriceModal
                open={bulkOpen}
                rows={rows}
                selectedIds={selectedIds}
                categories={categories}
                onClose={() => setBulkOpen(false)}
                onApplied={() => {
                    setBulkOpen(false);
                    setSelectedIds([]);
                }}
            />
        </div>
    );
};

export default ProductsPage;
