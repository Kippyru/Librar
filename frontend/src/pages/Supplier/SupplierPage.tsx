import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, Input, message, Popconfirm, Segmented, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EditOutlined, PlusOutlined, StopOutlined, UndoOutlined } from '@ant-design/icons';

import SupplierFormModal from '../../components/SupplierFormModal';
import { supplierService } from '../../services/supplierService';
import { SUPPLIERS_KEY, useAllSuppliers } from '../../hooks/useSupplierData';
import { useProducts } from '../../hooks/useProductData';
import { getErrorMessage } from '../../utils/errors';
import { getRelationId } from '../../types/productTypes';

import type { Supplier } from '../../types/supplierTypes';

const { Title, Text } = Typography;

type View = 'active' | 'inactive';

interface SupplierRow extends Supplier {
    activeProducts: number;
}

const SupplierPage = () => {
    const queryClient = useQueryClient();

    const { data: suppliers = [], isLoading } = useAllSuppliers();
    const { data: products = [] } = useProducts(); // solo productos activos

    const [view, setView] = useState<View>('active');
    const [search, setSearch] = useState('');
    const [form, setForm] = useState<{ open: boolean; supplier: Supplier | null }>({
        open: false,
        supplier: null,
    });

    // Productos activos por proveedor
    const productsBySupplier = useMemo(() => {
        const map = new Map<number, number>();

        products.forEach((product) => {
            const supplierId = getRelationId(product.supplier, product.supplierId);
            if (supplierId == null) return;

            map.set(supplierId, (map.get(supplierId) ?? 0) + 1);
        });

        return map;
    }, [products]);

    const counts = useMemo(
        () => ({
            active: suppliers.filter((s) => s.active).length,
            inactive: suppliers.filter((s) => !s.active).length,
        }),
        [suppliers],
    );

    const rows = useMemo<SupplierRow[]>(() => {
        const term = search.trim().toLowerCase();

        return suppliers
            .filter((s) => s.active === (view === 'active'))
            .filter(
                (s) =>
                    !term ||
                    `${s.name} ${s.email ?? ''} ${s.cellphone ?? ''} ${s.phone ?? ''}`
                        .toLowerCase()
                        .includes(term),
            )
            .map((s) => ({ ...s, activeProducts: productsBySupplier.get(s.id) ?? 0 }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [suppliers, view, search, productsBySupplier]);

    const refresh = () => queryClient.invalidateQueries({ queryKey: SUPPLIERS_KEY });

    const deactivate = async (supplier: Supplier) => {
        try {
            await supplierService.deactivate(supplier.id);
            message.success('Proveedor dado de baja');
            await refresh();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo dar de baja el proveedor'));
        }
    };

    const restore = async (supplier: Supplier) => {
        try {
            await supplierService.restore(supplier.id);
            message.success('Proveedor reactivado');
            await refresh();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo reactivar el proveedor'));
        }
    };

    const columns: TableColumnsType<SupplierRow> = [
        {
            title: 'Nombre',
            dataIndex: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name),
            render: (name: string) => <Text strong>{name}</Text>,
        },
        {
            title: 'Celular',
            dataIndex: 'cellphone',
            render: (value: string | null) => value || '—',
        },
        {
            title: 'Teléfono',
            dataIndex: 'phone',
            render: (value: string | null) => value || '—',
        },
        {
            title: 'Email',
            dataIndex: 'email',
            render: (value: string | null) => (value ? <a href={`mailto:${value}`}>{value}</a> : '—'),
        },
        {
            title: 'Productos',
            dataIndex: 'activeProducts',
            align: 'center',
            sorter: (a, b) => a.activeProducts - b.activeProducts,
            render: (count: number) => (count > 0 ? <Tag>{count}</Tag> : <Text type="secondary">—</Text>),
        },
        {
            title: 'Notas',
            dataIndex: 'note',
            width: 220,
            ellipsis: true,
            render: (value: string | null) => value || '—',
        },
        {
            title: '',
            key: 'actions',
            width: 190,
            render: (_, row) =>
                view === 'active' ? (
                    <Space size={0}>
                        <Button
                            type="link"
                            icon={<EditOutlined />}
                            onClick={() => setForm({ open: true, supplier: row })}
                        >
                            Editar
                        </Button>
                        <Popconfirm
                            title="¿Dar de baja este proveedor?"
                            description={
                                row.activeProducts > 0
                                    ? `Tiene ${row.activeProducts} producto(s) activo(s) con este proveedor.`
                                    : 'Podés reactivarlo cuando quieras.'
                            }
                            okText="Dar de baja"
                            cancelText="Cancelar"
                            onConfirm={() => deactivate(row)}
                        >
                            <Button type="link" danger icon={<StopOutlined />} />
                        </Popconfirm>
                    </Space>
                ) : (
                    <Popconfirm
                        title="¿Reactivar este proveedor?"
                        okText="Reactivar"
                        cancelText="Cancelar"
                        onConfirm={() => restore(row)}
                    >
                        <Button type="link" icon={<UndoOutlined />}>
                            Reactivar
                        </Button>
                    </Popconfirm>
                ),
        },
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
                            Proveedores
                        </Title>
                        <Segmented
                            value={view}
                            onChange={(value) => {
                                setView(value as View);
                                setSearch('');
                            }}
                            options={[
                                { label: `Activos (${counts.active})`, value: 'active' },
                                { label: `Dados de baja (${counts.inactive})`, value: 'inactive' },
                            ]}
                        />
                    </Space>

                    <Space wrap>
                        <Input.Search
                            allowClear
                            value={search}
                            placeholder="Buscar por nombre, email o teléfono..."
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ width: 300 }}
                        />

                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setForm({ open: true, supplier: null })}
                        >
                            Nuevo proveedor
                        </Button>
                    </Space>
                </div>

                <Table<SupplierRow>
                    rowKey="id"
                    columns={columns}
                    dataSource={rows}
                    loading={isLoading}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 10, hideOnSinglePage: true }}
                    locale={{
                        emptyText:
                            view === 'active'
                                ? 'No hay proveedores activos'
                                : 'No hay proveedores dados de baja',
                    }}
                />
            </Card>

            <SupplierFormModal
                open={form.open}
                supplier={form.supplier}
                onClose={() => setForm({ open: false, supplier: null })}
                onSaved={() => {
                    setForm({ open: false, supplier: null });
                    void refresh();
                }}
            />
        </div>
    );
};

export default SupplierPage;
