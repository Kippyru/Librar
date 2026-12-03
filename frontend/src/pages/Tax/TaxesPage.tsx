import { useMemo, useState } from 'react';
import { Button, Card, Form, Input, message, Modal, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined, EditOutlined, SettingOutlined, StopOutlined, CheckCircleOutlined } from '@ant-design/icons';

import { taxService } from '../../services/taxService';
import TaxForm from '../../components/TaxForm';
import TaxDrawer from '../../components/TaxDrawer';
import { useInvalidateTaxCatalog, useTaxCatalog } from '../../hooks/useTaxCatalog';
import { currentRate } from '../../utils/taxResolver';

import type { Tax, TaxRequest } from '../../types/taxTypes';
import type { TaxAssignment } from '../../types/taxAssignmentTypes';

const { Title, Text } = Typography;

const scopeSummary = (rules: TaxAssignment[] = []) => {
    const applied = rules.filter((r) => r.active && r.effect === 'APPLY');
    if (!applied.length) return <Text type="secondary">Sin reglas</Text>;

    const categories = applied.filter((r) => r.scope === 'CATEGORY').length;
    const products = applied.filter((r) => r.scope === 'PRODUCT').length;

    return (
        <Space size={4} wrap>
            {applied.some((r) => r.scope === 'GLOBAL') && <Tag color="blue">Todos</Tag>}
            {categories > 0 && <Tag>{categories} categoría(s)</Tag>}
            {products > 0 && <Tag>{products} producto(s)</Tag>}
        </Space>
    );
};

const TaxesPage = () => {
    const { data: catalog, isLoading } = useTaxCatalog();
    const invalidate = useInvalidateTaxCatalog();

    const [search, setSearch] = useState('');
    const [saving, setSaving] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTax, setEditingTax] = useState<Tax | null>(null);
    const [drawerTaxId, setDrawerTaxId] = useState<number | null>(null);

    const [form] = Form.useForm<TaxRequest>();

    const taxes = useMemo(() => {
        const term = search.trim().toLowerCase();
        const all = catalog?.taxes ?? [];
        return term ? all.filter((t) => `${t.code} ${t.name}`.toLowerCase().includes(term)) : all;
    }, [catalog, search]);

    const openModal = (tax: Tax | null) => {
        setEditingTax(tax);
        form.resetFields();
        form.setFieldsValue({
            code: tax?.code ?? '',
            name: tax?.name ?? '',
            description: tax?.description ?? '',
            calculationType: tax?.calculationType ?? 'PERCENTAGE',
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingTax(null);
        form.resetFields();
    };

    const handleSubmit = async (values: TaxRequest) => {
        setSaving(true);

        try {
            const request: TaxRequest = {
                code: values.code.trim(),
                name: values.name.trim(),
                description: values.description?.trim() || null,
                calculationType: values.calculationType,
            };

            if (editingTax) await taxService.update(editingTax.id, request);
            else await taxService.create(request);

            message.success(editingTax ? 'Impuesto actualizado' : 'Impuesto creado');
            closeModal();
            await invalidate();
        } catch (error) {
            console.error(error);
            message.error('No se pudo guardar el impuesto');
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (tax: Tax) => {
        try {
            if (tax.active) await taxService.deactivate(tax.id);
            else await taxService.activate(tax.id);
            await invalidate();
        } catch (error) {
            console.error(error);
            message.error('No se pudo cambiar el estado');
        }
    };

    const columns: TableColumnsType<Tax> = [
        { title: 'Código', dataIndex: 'code' },
        { title: 'Nombre', dataIndex: 'name' },
        {
            title: 'Tasa vigente',
            key: 'rate',
            render: (_, t) => {
                const rate = currentRate(catalog?.rates[t.id]);
                return rate ? <Tag color="green">{rate.value}%</Tag> : <Tag color="warning">Sin tasa</Tag>;
            },
        },
        { title: 'Se aplica a', key: 'scope', render: (_, t) => scopeSummary(catalog?.assignments[t.id]) },
        {
            title: 'Estado',
            dataIndex: 'active',
            render: (a: boolean) => (a ? <Tag color="green">Activo</Tag> : <Tag>Inactivo</Tag>),
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_, t) => (
                <Space>
                    <Button type="primary" ghost size="small" icon={<SettingOutlined />} onClick={() => setDrawerTaxId(t.id)}>
                        Tasa y reglas
                    </Button>
                    <Button type="link" icon={<EditOutlined />} onClick={() => openModal(t)}>
                        Editar
                    </Button>
                    <Popconfirm
                        title={t.active ? '¿Desactivar este impuesto?' : '¿Activar este impuesto?'}
                        description={t.active ? 'Dejará de sumarse a los precios.' : 'Volverá a sumarse a los precios.'}
                        okText="Confirmar"
                        cancelText="Cancelar"
                        onConfirm={() => toggleActive(t)}
                    >
                        <Button type="link" danger={t.active} icon={t.active ? <StopOutlined /> : <CheckCircleOutlined />}>
                            {t.active ? 'Desactivar' : 'Activar'}
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24 }}>
            <Card>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
                    <Title level={3} style={{ margin: 0 }}>
                        Impuestos
                    </Title>

                    <Space wrap>
                        <Input.Search placeholder="Buscar por código o nombre..." allowClear onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
                        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal(null)}>
                            Nuevo impuesto
                        </Button>
                    </Space>
                </div>

                <Table<Tax> rowKey="id" columns={columns} dataSource={taxes} loading={isLoading} pagination={{ pageSize: 10, hideOnSinglePage: true }} />
            </Card>

            <Modal
                open={modalOpen}
                title={editingTax ? 'Editar impuesto' : 'Nuevo impuesto'}
                okText="Guardar"
                cancelText="Cancelar"
                confirmLoading={saving}
                onCancel={closeModal}
                onOk={() => form.submit()}
                destroyOnHidden
            >
                <TaxForm form={form} onSubmit={handleSubmit} />
            </Modal>

            <TaxDrawer taxId={drawerTaxId} onClose={() => setDrawerTaxId(null)} />
        </div>
    );
};

export default TaxesPage;