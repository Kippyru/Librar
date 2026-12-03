import { useMemo } from 'react';
import { Button, Descriptions, Drawer, Empty, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EditOutlined } from '@ant-design/icons';

import type { Sucursal } from '../types/sucursalTypes';
import type { UserResponse } from '../services/userService';

const { Title, Text } = Typography;

interface Props {
    sucursal: Sucursal | null;
    employees: UserResponse[];
    onClose: () => void;
    onEdit: (sucursal: Sucursal) => void;
}

const columns: TableColumnsType<UserResponse> = [
    {
        title: 'Nombre',
        dataIndex: 'completeName',
        render: (name: string | null) => name || '—',
    },
    { title: 'Usuario', dataIndex: 'username' },
    {
        title: 'Estado',
        dataIndex: 'active',
        render: (active: boolean) =>
            active ? <Tag color="green">Activo</Tag> : <Tag>Inactivo</Tag>,
    },
];

const SucursalDrawer = ({ sucursal, employees, onClose, onEdit }: Props) => {
    // Primero los activos, después por nombre
    const sorted = useMemo(
        () =>
            [...employees].sort(
                (a, b) =>
                    Number(b.active) - Number(a.active) ||
                    (a.completeName ?? a.username).localeCompare(b.completeName ?? b.username),
            ),
        [employees],
    );

    const activeCount = employees.filter((e) => e.active).length;

    return (
        <Drawer
            open={sucursal !== null}
            onClose={onClose}
            width={560}
            destroyOnHidden
            title={sucursal?.name ?? 'Sucursal'}
            extra={
                sucursal?.active && (
                    <Button icon={<EditOutlined />} onClick={() => onEdit(sucursal)}>
                        Editar
                    </Button>
                )
            }
        >
            {sucursal && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    <Descriptions
                        bordered
                        size="small"
                        column={1}
                        items={[
                            { key: 'address', label: 'Dirección', children: sucursal.address || '—' },
                            { key: 'phone', label: 'Teléfono', children: sucursal.phone || '—' },
                            {
                                key: 'status',
                                label: 'Estado',
                                children: sucursal.active ? (
                                    <Tag color="green">Activa</Tag>
                                ) : (
                                    <Tag>Dada de baja</Tag>
                                ),
                            },
                        ]}
                    />

                    <div>
                        <Title level={5} style={{ marginTop: 0 }}>
                            Empleados{' '}
                            <Text type="secondary" style={{ fontWeight: 'normal' }}>
                                ({activeCount} activo{activeCount === 1 ? '' : 's'}
                                {employees.length > activeCount
                                    ? `, ${employees.length - activeCount} inactivo${employees.length - activeCount === 1 ? '' : 's'}`
                                    : ''}
                                )
                            </Text>
                        </Title>

                        <Table<UserResponse>
                            rowKey="id"
                            size="small"
                            columns={columns}
                            dataSource={sorted}
                            pagination={{ pageSize: 8, hideOnSinglePage: true }}
                            scroll={{ x: 'max-content' }}
                            locale={{ emptyText: <Empty description="Esta sucursal no tiene empleados" /> }}
                        />
                    </div>
                </div>
            )}
        </Drawer>
    );
};

export default SucursalDrawer;
