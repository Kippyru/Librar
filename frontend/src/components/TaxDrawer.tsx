import { useMemo, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import {
    Alert,
    Button,
    DatePicker,
    Drawer,
    Form,
    InputNumber,
    message,
    Modal,
    Popconfirm,
    Space,
    Statistic,
    Table,
    Tabs,
    Tag,
    Typography,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { EditOutlined, PlusOutlined, StopOutlined, CheckCircleOutlined } from '@ant-design/icons';

import { taxRateService } from '../services/taxRateService';
import { taxAssignmentService } from '../services/taxAssignmentService';
import { useInvalidateTaxCatalog, useTaxCatalog } from '../hooks/useTaxCatalog';
import { useCategories, useProducts } from '../hooks/useProductData';
import { currentRate } from '../utils/taxResolver';
import { getErrorMessage } from '../utils/errors';
import AssignmentModal from './AssignmentModal';

import type { Tax } from '../types/taxTypes';
import type { TaxRate } from '../types/taxRateTypes';
import type { TaxAssignment } from '../types/taxAssignmentTypes';

const { Text } = Typography;
const fmt = (d: string) => dayjs(d).format('DD/MM/YYYY');

interface Props {
    taxId: number | null;
    onClose: () => void;
}

const TaxDrawer = ({ taxId, onClose }: Props) => {
    const { data: catalog } = useTaxCatalog();
    const invalidate = useInvalidateTaxCatalog();

    const tax = catalog?.taxes.find((t) => t.id === taxId);

    return (
        <Drawer
            open={taxId !== null}
            onClose={onClose}
            width={760}
            destroyOnHidden
            title={tax ? `${tax.code} — ${tax.name}` : 'Impuesto'}
            loading={!catalog}
        >
            {tax && catalog && (
                <Tabs
                    items={[
                        {
                            key: 'rates',
                            label: 'Tasa',
                            children: <RatesTab tax={tax} rates={catalog.rates[tax.id] ?? []} onChanged={invalidate} />,
                        },
                        {
                            key: 'rules',
                            label: 'Se aplica a',
                            children: <RulesTab tax={tax} rules={catalog.assignments[tax.id] ?? []} onChanged={invalidate} />,
                        },
                    ]}
                />
            )}
        </Drawer>
    );
};

/* ───────────────────────── TASAS ───────────────────────── */

const RatesTab = ({ tax, rates, onChanged }: { tax: Tax; rates: TaxRate[]; onChanged: () => void }) => {
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<TaxRate | null>(null);

    const active = currentRate(rates);
    const upcoming = rates.find((r) => dayjs(r.validFrom).isAfter(dayjs(), 'day'));
    const sorted = useMemo(
        () => [...rates].sort((a, b) => dayjs(b.validFrom).valueOf() - dayjs(a.validFrom).valueOf()),
        [rates],
    );

    const today = dayjs();

    const columns: TableColumnsType<TaxRate> = [
        { title: 'Tasa', dataIndex: 'value', render: (v: number) => `${v}%` },
        { title: 'Desde', dataIndex: 'validFrom', render: fmt },
        {
            title: 'Hasta',
            dataIndex: 'validUntil',
            render: (d: string | null) => (d ? fmt(d) : <Text type="secondary">Sin fecha de fin</Text>),
        },
        {
            title: 'Estado',
            key: 'status',
            render: (_, r) => {
                if (dayjs(r.validFrom).isAfter(today, 'day')) return <Tag color="orange">Programada</Tag>;
                if (r.validUntil && dayjs(r.validUntil).isBefore(today, 'day')) return <Tag>Histórica</Tag>;
                return <Tag color="green">Vigente</Tag>;
            },
        },
        {
            title: '',
            key: 'actions',
            render: (_, r) => (
                <Button type="link" icon={<EditOutlined />} onClick={() => setEditing(r)}>
                    Corregir
                </Button>
            ),
        },
    ];

    return (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <Space size="large" align="end" wrap>
                <Statistic title="Tasa vigente hoy" value={active ? `${active.value}%` : 'Sin tasa'} />
                <Button type="primary" icon={<EditOutlined />} disabled={!tax.active} onClick={() => setModalOpen(true)}>
                    {active ? 'Cambiar tasa' : 'Definir tasa'}
                </Button>
            </Space>

            {!tax.active && <Alert type="warning" showIcon message="Impuesto desactivado: activalo para cambiar su tasa." />}

            {upcoming && (
                <Alert
                    type="warning"
                    showIcon
                    message={`Hay una tasa programada que recién rige desde el ${fmt(upcoming.validFrom)}`}
                    description="Hasta esa fecha este impuesto no se suma a los precios, y no se puede cargar una tasa que empiece antes. Hay que corregir esa tasa primero."
                />
            )}

            <Table<TaxRate>
                rowKey="id"
                size="small"
                columns={columns}
                dataSource={sorted}
                pagination={false}
                locale={{ emptyText: 'Todavía no tiene tasas' }}
            />

            <RateModal
                open={modalOpen}
                tax={tax}
                rates={rates}
                onClose={() => setModalOpen(false)}
                onSaved={() => {
                    setModalOpen(false);
                    onChanged();
                }}
            />

            <EditRateModal
                rate={editing}
                tax={tax}
                onClose={() => setEditing(null)}
                onSaved={() => {
                    setEditing(null);
                    onChanged();
                }}
            />
        </Space>
    );
};

interface RateModalProps {
    open: boolean;
    tax: Tax;
    rates: TaxRate[];
    onClose: () => void;
    onSaved: () => void;
}

const RateModal = (props: RateModalProps) => (props.open ? <RateModalInner {...props} /> : null);

const RateModalInner = ({ tax, rates, onClose, onSaved }: RateModalProps) => {
    const [form] = Form.useForm<{ value: number; validFrom: Dayjs }>();
    const [saving, setSaving] = useState(false);

    // La tasa abierta (sin fecha de fin) es la que hay que cerrar
    const open = rates.find((r) => r.validUntil === null);
    const minDate = open ? dayjs(open.validFrom).add(1, 'day') : dayjs();
    const defaultFrom = dayjs().isBefore(minDate, 'day') ? minDate : dayjs();

    const handleFinish = async ({ value, validFrom }: { value: number; validFrom: Dayjs }) => {
        if (saving) return; // evita el doble envío
        setSaving(true);

        try {
            // Cerrar la anterior y crear la nueva en un solo paso para el usuario.
            // (Ideal: un endpoint "changeRate" transaccional en el backend.)
            if (open) {
                await taxRateService.close(tax.id, open.id, {
                    validUntil: validFrom.subtract(1, 'day').format('YYYY-MM-DD'),
                });
            }

            await taxRateService.create(tax.id, { value, validFrom: validFrom.format('YYYY-MM-DD') });

            message.success('Tasa actualizada');
            onSaved();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo guardar la tasa'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open
            title={open ? `Cambiar tasa (hoy: ${open.value}%)` : 'Definir tasa'}
            okText="Guardar"
            cancelText="Cancelar"
            confirmLoading={saving}
            onCancel={onClose}
            onOk={() => form.submit()}
        >
            <Form form={form} layout="vertical" initialValues={{ validFrom: defaultFrom }} onFinish={handleFinish}>
                <Form.Item
                    name="value"
                    label="Nueva tasa (%)"
                    rules={[{ required: true, message: 'Ingresá la tasa' }]}
                >
                    <InputNumber min={0} max={100} step={0.5} precision={2} autoFocus style={{ width: '100%' }} placeholder="Ej. 21" />
                </Form.Item>

                <Form.Item
                    name="validFrom"
                    label="Rige desde"
                    extra={open ? 'La tasa actual se cierra automáticamente el día anterior.' : undefined}
                    rules={[{ required: true, message: 'Elegí la fecha' }]}
                >
                    <DatePicker
                        format="DD/MM/YYYY"
                        style={{ width: '100%' }}
                        disabledDate={(d) => d.isBefore(minDate, 'day')}
                    />
                </Form.Item>
            </Form>
        </Modal>
    );
};

/* ───────────────────────── REGLAS ───────────────────────── */

interface EditRateModalProps {
    rate: TaxRate | null;
    tax: Tax;
    onClose: () => void;
    onSaved: () => void;
}

const EditRateModal = (props: EditRateModalProps) =>
    props.rate ? <EditRateModalInner {...props} rate={props.rate} /> : null;

interface EditRateValues {
    value: number;
    validFrom: Dayjs;
    validUntil: Dayjs | null;
}

const EditRateModalInner = ({ rate, tax, onClose, onSaved }: EditRateModalProps & { rate: TaxRate }) => {
    const [form] = Form.useForm<EditRateValues>();
    const [saving, setSaving] = useState(false);

    const handleFinish = async (v: EditRateValues) => {
        if (saving) return; // evita el doble envío
        setSaving(true);

        try {
            await taxRateService.update(tax.id, rate.id, {
                value: v.value,
                validFrom: v.validFrom.format('YYYY-MM-DD'),
                validUntil: v.validUntil ? v.validUntil.format('YYYY-MM-DD') : null,
            });

            message.success('Tasa corregida');
            onSaved();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo corregir la tasa'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open
            title="Corregir tasa"
            okText="Guardar"
            cancelText="Cancelar"
            confirmLoading={saving}
            onCancel={onClose}
            onOk={() => form.submit()}
        >
            <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                message="Usá esto solo para corregir errores de carga."
                description="Si la tasa cambió de verdad (por ejemplo de 21% a 22%), usá «Cambiar tasa» para conservar el historial."
            />

            <Form
                form={form}
                layout="vertical"
                onFinish={handleFinish}
                initialValues={{
                    value: rate.value,
                    validFrom: dayjs(rate.validFrom),
                    validUntil: rate.validUntil ? dayjs(rate.validUntil) : null,
                }}
            >
                <Form.Item name="value" label="Tasa (%)" rules={[{ required: true, message: 'Ingresá la tasa' }]}>
                    <InputNumber min={0} max={100} step={0.5} precision={2} style={{ width: '100%' }} />
                </Form.Item>

                <Form.Item name="validFrom" label="Rige desde" rules={[{ required: true, message: 'Elegí la fecha' }]}>
                    <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                </Form.Item>

                <Form.Item
                    name="validUntil"
                    label="Rige hasta"
                    dependencies={['validFrom']}
                    extra="Dejalo vacío si la tasa sigue vigente."
                    rules={[
                        ({ getFieldValue }) => ({
                            validator(_, value: Dayjs | null) {
                                const from: Dayjs | undefined = getFieldValue('validFrom');
                                return !value || !from || !value.isBefore(from, 'day')
                                    ? Promise.resolve()
                                    : Promise.reject(new Error('No puede ser anterior al inicio'));
                            },
                        }),
                    ]}
                >
                    <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} placeholder="Sin fecha de fin" />
                </Form.Item>
            </Form>
        </Modal>
    );
};

const RulesTab = ({ tax, rules, onChanged }: { tax: Tax; rules: TaxAssignment[]; onChanged: () => void }) => {
    const { data: categories = [] } = useCategories();
    const { data: products = [] } = useProducts();

    const [modal, setModal] = useState<{ open: boolean; editing: TaxAssignment | null }>({
        open: false,
        editing: null,
    });

    const categoryNames = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
    const productNames = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);

    const toggle = async (rule: TaxAssignment) => {
        try {
            if (rule.active) await taxAssignmentService.deactivate(rule.id);
            else await taxAssignmentService.activate(rule.id);
            onChanged();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo cambiar el estado'));
        }
    };

    const columns: TableColumnsType<TaxAssignment> = [
        {
            title: 'Se aplica a',
            key: 'target',
            render: (_, r) => {
                if (r.scope === 'GLOBAL') return <Tag color="blue">Todos los productos</Tag>;
                if (r.scope === 'CATEGORY') return `Categoría: ${categoryNames.get(r.categoryId ?? -1) ?? 'no disponible'}`;
                return `Producto: ${productNames.get(r.productId ?? -1) ?? 'no disponible'}`;
            },
        },
        {
            title: 'Efecto',
            dataIndex: 'effect',
            render: (e: TaxAssignment['effect']) =>
                e === 'APPLY' ? <Tag color="blue">Aplicar</Tag> : <Tag color="orange">Excluir</Tag>,
        },
        {
            title: 'Detalles',
            key: 'details',
            render: (_, r) => (
                <Text type="secondary">
                    {{ SALE: 'Venta', PURCHASE: 'Compra', BOTH: 'Ambas' }[r.operation]}
                    {r.priority > 0 && ` · prioridad ${r.priority}`}
                    {` · ${fmt(r.validFrom)} → ${r.validUntil ? fmt(r.validUntil) : 'sin vencimiento'}`}
                </Text>
            ),
        },
        {
            title: '',
            key: 'actions',
            render: (_, r) => (
                <Space>
                    <Button type="link" icon={<EditOutlined />} onClick={() => setModal({ open: true, editing: r })} />
                    <Popconfirm
                        title={r.active ? '¿Desactivar esta regla?' : '¿Activar esta regla?'}
                        onConfirm={() => toggle(r)}
                        okText="Sí"
                        cancelText="No"
                    >
                        <Button
                            type="link"
                            danger={r.active}
                            icon={r.active ? <StopOutlined /> : <CheckCircleOutlined />}
                        />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <Space style={{ justifyContent: 'space-between', width: '100%' }} wrap>
                <Text type="secondary">Definí a qué productos se les suma este impuesto al calcular el precio.</Text>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ open: true, editing: null })}>
                    Agregar regla
                </Button>
            </Space>

            <Table<TaxAssignment>
                rowKey="id"
                size="small"
                columns={columns}
                dataSource={rules}
                rowClassName={(r) => (r.active ? '' : 'ant-typography ant-typography-disabled')}
                pagination={{ pageSize: 8, hideOnSinglePage: true }}
                locale={{ emptyText: 'Sin reglas: este impuesto no se aplica a ningún producto' }}
            />

            <AssignmentModal
                open={modal.open}
                taxId={tax.id}
                editing={modal.editing}
                onClose={() => setModal({ open: false, editing: null })}
                onSaved={() => {
                    setModal({ open: false, editing: null });
                    onChanged();
                }}
            />
        </Space>
    );
};

export default TaxDrawer;