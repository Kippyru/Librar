import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, Input, message, Popconfirm, Segmented, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EditOutlined, EyeOutlined, PlusOutlined, StopOutlined, TeamOutlined, UndoOutlined } from '@ant-design/icons';

import SucursalFormModal from '../../components/SucursalFormModal';
import SucursalDrawer from '../../components/SucursalDrawer';
import { sucursalService } from '../../services/sucursalService';
import { SUCURSALES_KEY, useSucursales, useUsers } from '../../hooks/useSucursalData';
import { getErrorMessage } from '../../utils/errors';

import type { Sucursal } from '../../types/sucursalTypes';
import type { UserResponse } from '../../services/userService';

const { Title, Text } = Typography;

type View = 'active' | 'inactive';

interface SucursalRow extends Sucursal {
    activeEmployees: number;
}

const SucursalPage = () => {
    const queryClient = useQueryClient();

    const { data: sucursales = [], isLoading } = useSucursales();
    const { data: users = [] } = useUsers();

    const [view, setView] = useState<View>('active');
    const [search, setSearch] = useState('');
    const [form, setForm] = useState<{ open: boolean; sucursal: Sucursal | null }>({
        open: false,
        sucursal: null,
    });
    const [detailId, setDetailId] = useState<number | null>(null);

    // Empleados agrupados por sucursal, calculado una sola vez por cambio de datos
    const employeesBySucursal = useMemo(() => {
        const map = new Map<number, UserResponse[]>();

        users.forEach((user) => {
            if (user.sucursal == null) return;

            const list = map.get(user.sucursal) ?? [];
            list.push(user);
            map.set(user.sucursal, list);
        });

        return map;
    }, [users]);

    const counts = useMemo(
        () => ({
            active: sucursales.filter((s) => s.active).length,
            inactive: sucursales.filter((s) => !s.active).length,
        }),
        [sucursales],
    );

    const rows = useMemo<SucursalRow[]>(() => {
        const term = search.trim().toLowerCase();

        return sucursales
            .filter((s) => s.active === (view === 'active'))
            .filter(
                (s) => !term || `${s.name} ${s.address ?? ''}`.toLowerCase().includes(term),
            )
            .map((s) => ({
                ...s,
                activeEmployees: (employeesBySucursal.get(s.id) ?? []).filter((u) => u.active).length,
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [sucursales, view, search, employeesBySucursal]);

    const detail = sucursales.find((s) => s.id === detailId) ?? null;

    const refresh = () => queryClient.invalidateQueries({ queryKey: SUCURSALES_KEY });

    const deactivate = async (sucursal: Sucursal) => {
        try {
            await sucursalService.deactivate(sucursal.id);
            message.success('Sucursal dada de baja');
            await refresh();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo dar de baja la sucursal'));
        }
    };

    const restore = async (sucursal: Sucursal) => {
        try {
            await sucursalService.restore(sucursal.id);
            message.success('Sucursal reactivada');
            await refresh();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo reactivar la sucursal'));
        }
    };

    const columns: TableColumnsType<SucursalRow> = [
        {
            title: 'Nombre',
            dataIndex: 'name',
            sorter: (a, b) => a.name.localeCompare(b.name),
            render: (name: string) => <Text strong>{name}</Text>,
        },
        {
            title: 'Dirección',
            dataIndex: 'address',
            render: (address: string | null) => address || '—',
        },
        {
            title: 'Teléfono',
            dataIndex: 'phone',
            render: (phone: string | null) => phone || '—',
        },
        {
            title: 'Empleados',
            dataIndex: 'activeEmployees',
            align: 'center',
            sorter: (a, b) => a.activeEmployees - b.activeEmployees,
            render: (count: number, row) =>
                count > 0 ? (
                    <Button type="link" icon={<TeamOutlined />} onClick={() => setDetailId(row.id)}>
                        {count}
                    </Button>
                ) : (
                    <Text type="secondary">Sin empleados</Text>
                ),
        },
        {
            title: '',
            key: 'actions',
            width: 260,
            render: (_, row) =>
                view === 'active' ? (
                    <Space size={0} wrap>
                        <Button type="link" icon={<EyeOutlined />} onClick={() => setDetailId(row.id)}>
                            Ver
                        </Button>
                        <Button
                            type="link"
                            icon={<EditOutlined />}
                            onClick={() => setForm({ open: true, sucursal: row })}
                        >
                            Editar
                        </Button>
                        <Popconfirm
                            title="¿Dar de baja esta sucursal?"
                            description={
                                row.activeEmployees > 0
                                    ? `Tiene ${row.activeEmployees} empleado(s) activo(s) asignado(s).`
                                    : 'Podés reactivarla cuando quieras.'
                            }
                            okText="Dar de baja"
                            cancelText="Cancelar"
                            onConfirm={() => deactivate(row)}
                        >
                            <Button type="link" danger icon={<StopOutlined />} />
                        </Popconfirm>
                    </Space>
                ) : (
                    <Space size={0} wrap>
                        <Button type="link" icon={<EyeOutlined />} onClick={() => setDetailId(row.id)}>
                            Ver
                        </Button>
                        <Popconfirm
                            title="¿Reactivar esta sucursal?"
                            okText="Reactivar"
                            cancelText="Cancelar"
                            onConfirm={() => restore(row)}
                        >
                            <Button type="link" icon={<UndoOutlined />}>
                                Reactivar
                            </Button>
                        </Popconfirm>
                    </Space>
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
                            Sucursales
                        </Title>
                        <Segmented
                            value={view}
                            onChange={(value) => {
                                setView(value as View);
                                setSearch('');
                            }}
                            options={[
                                { label: `Activas (${counts.active})`, value: 'active' },
                                { label: `Dadas de baja (${counts.inactive})`, value: 'inactive' },
                            ]}
                        />
                    </Space>

                    <Space wrap>
                        <Input.Search
                            allowClear
                            value={search}
                            placeholder="Buscar por nombre o dirección..."
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ width: 280 }}
                        />

                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setForm({ open: true, sucursal: null })}
                        >
                            Nueva sucursal
                        </Button>
                    </Space>
                </div>

                <Table<SucursalRow>
                    rowKey="id"
                    columns={columns}
                    dataSource={rows}
                    loading={isLoading}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 10, hideOnSinglePage: true }}
                    locale={{
                        emptyText:
                            view === 'active'
                                ? 'No hay sucursales activas'
                                : 'No hay sucursales dadas de baja',
                    }}
                />
            </Card>

            <SucursalFormModal
                open={form.open}
                sucursal={form.sucursal}
                onClose={() => setForm({ open: false, sucursal: null })}
                onSaved={() => {
                    setForm({ open: false, sucursal: null });
                    void refresh();
                }}
            />

            <SucursalDrawer
                sucursal={detail}
                employees={detail ? (employeesBySucursal.get(detail.id) ?? []) : []}
                onClose={() => setDetailId(null)}
                onEdit={(sucursal) => {
                    setDetailId(null);
                    setForm({ open: true, sucursal });
                }}
            />
        </div>
    );
};

export default SucursalPage;
