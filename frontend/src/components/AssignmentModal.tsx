import { useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import {
    Alert,
    Collapse,
    DatePicker,
    Descriptions,
    Form,
    InputNumber,
    message,
    Modal,
    Radio,
    Select,
} from 'antd';

import { taxAssignmentService } from '../services/taxAssignmentService';
import { useCategories, useProducts } from '../hooks/useProductData';

import type {
    TaxAssignment,
    TaxAssignmentEffect,
    TaxAssignmentOperation,
    TaxAssignmentRequest,
    TaxAssignmentScope,
} from '../types/taxAssignmentTypes';

interface FormValues {
    scope: TaxAssignmentScope;
    categoryIds: number[];
    productIds: number[];
    operation: TaxAssignmentOperation;
    effect: TaxAssignmentEffect;
    priority: number;
    validFrom: Dayjs;
    validUntil: Dayjs | null;
}

interface Props {
    open: boolean;
    taxId: number;
    editing: TaxAssignment | null;
    onClose: () => void;
    onSaved: () => void;
}

const arrayRule = (msg: string) => [
    { required: true, type: 'array' as const, min: 1, message: msg },
];

// Se monta solo cuando está abierto => el formulario siempre arranca limpio
const AssignmentModal = (props: Props) =>
    props.open ? <AssignmentModalInner {...props} /> : null;

const AssignmentModalInner = ({ taxId, editing, onClose, onSaved }: Props) => {
    const [form] = Form.useForm<FormValues>();
    const [saving, setSaving] = useState(false);
    const scope = Form.useWatch('scope', form);

    const { data: categories = [] } = useCategories();
    const { data: products = [] } = useProducts();

    const initialValues: Partial<FormValues> = editing
        ? {
            operation: editing.operation,
            effect: editing.effect,
            priority: editing.priority,
            validFrom: dayjs(editing.validFrom),
            validUntil: editing.validUntil ? dayjs(editing.validUntil) : null,
        }
        : {
            scope: 'GLOBAL',
            categoryIds: [],
            productIds: [],
            operation: 'SALE',
            effect: 'APPLY',
            priority: 0,
            validFrom: dayjs(),
            validUntil: null,
        };

    const handleFinish = async (v: FormValues) => {
        setSaving(true);

        try {
            const common = {
                taxId,
                operation: v.operation,
                effect: v.effect,
                priority: v.priority,
                validFrom: v.validFrom.format('YYYY-MM-DD'),
                validUntil: v.validUntil ? v.validUntil.format('YYYY-MM-DD') : null,
            };

            if (editing) {
                // Al editar solo se cambia el "cómo"; para cambiar el destino se crea otra regla
                await taxAssignmentService.update(editing.id, {
                    ...common,
                    scope: editing.scope,
                    categoryId: editing.categoryId,
                    productId: editing.productId,
                } as TaxAssignmentRequest);

                message.success('Regla actualizada');
            } else {
                const targets: (number | null)[] =
                    v.scope === 'CATEGORY'
                        ? v.categoryIds
                        : v.scope === 'PRODUCT'
                            ? v.productIds
                            : [null];

                const requests = targets.map(
                    (id) =>
                        ({
                            ...common,
                            scope: v.scope,
                            categoryId: v.scope === 'CATEGORY' ? id : null,
                            productId: v.scope === 'PRODUCT' ? id : null,
                        }) as TaxAssignmentRequest,
                );

                const results = await Promise.allSettled(
                    requests.map((r) => taxAssignmentService.create(r)),
                );
                const failed = results.filter((r) => r.status === 'rejected').length;

                if (failed === 0) message.success(`Se crearon ${results.length} regla(s)`);
                else message.warning(`Se crearon ${results.length - failed} y fallaron ${failed}`);
            }

            onSaved();
        } catch (error) {
            console.error(error);
            message.error('No se pudo guardar la regla');
        } finally {
            setSaving(false);
        }
    };

    const target = editing?.scope === 'CATEGORY'
        ? categories.find((c) => c.id === editing.categoryId)?.name
        : editing?.scope === 'PRODUCT'
            ? products.find((p) => p.id === editing.productId)?.name
            : 'Todos los productos';

    return (
        <Modal
            open
            title={editing ? 'Editar regla' : 'Nueva regla'}
            okText="Guardar"
            cancelText="Cancelar"
            confirmLoading={saving}
            onCancel={onClose}
            onOk={() => form.submit()}
        >
            <Form form={form} layout="vertical" initialValues={initialValues} onFinish={handleFinish}>
                {editing ? (
                    <Descriptions
                        size="small"
                        column={1}
                        style={{ marginBottom: 16 }}
                        items={[{ key: 't', label: 'Se aplica a', children: target ?? '—' }]}
                    />
                ) : (
                    <>
                        <Form.Item name="scope" label="¿A qué se aplica este impuesto?">
                            <Radio.Group
                                optionType="button"
                                buttonStyle="solid"
                                options={[
                                    { label: 'Todos los productos', value: 'GLOBAL' },
                                    { label: 'Categorías', value: 'CATEGORY' },
                                    { label: 'Productos', value: 'PRODUCT' },
                                ]}
                            />
                        </Form.Item>

                        {scope === 'CATEGORY' && (
                            <Form.Item name="categoryIds" label="Categorías" rules={arrayRule('Elegí al menos una categoría')}>
                                <Select
                                    mode="multiple"
                                    showSearch
                                    optionFilterProp="label"
                                    maxTagCount="responsive"
                                    placeholder="Buscar categorías..."
                                    options={categories
                                        .filter((c) => c.active)
                                        .map((c) => ({ label: c.name, value: c.id }))}
                                />
                            </Form.Item>
                        )}

                        {scope === 'PRODUCT' && (
                            <Form.Item name="productIds" label="Productos" rules={arrayRule('Elegí al menos un producto')}>
                                <Select
                                    mode="multiple"
                                    showSearch
                                    optionFilterProp="label"
                                    maxTagCount="responsive"
                                    placeholder="Buscar por nombre o código de barras..."
                                    options={products.map((p) => ({
                                        label: p.barcode ? `${p.name} — ${p.barcode}` : p.name,
                                        value: p.id,
                                    }))}
                                />
                            </Form.Item>
                        )}
                    </>
                )}

                <Collapse
                    ghost
                    items={[
                        {
                            key: 'advanced',
                            label: 'Opciones avanzadas',
                            forceRender: true, // para que los valores por defecto se envíen igual
                            children: (
                                <>
                                    <Form.Item name="effect" label="Efecto">
                                        <Radio.Group
                                            options={[
                                                { label: 'Aplicar el impuesto', value: 'APPLY' },
                                                { label: 'Excluir (no cobrarlo)', value: 'EXCLUDE' },
                                            ]}
                                        />
                                    </Form.Item>

                                    <Form.Item name="operation" label="Operación">
                                        <Select
                                            options={[
                                                { label: 'Venta', value: 'SALE' },
                                                { label: 'Compra', value: 'PURCHASE' },
                                                { label: 'Ambas', value: 'BOTH' },
                                            ]}
                                        />
                                    </Form.Item>

                                    <Form.Item
                                        name="priority"
                                        label="Prioridad"
                                        extra="Si dos reglas chocan, gana la de número más alto. Dejá 0 salvo que necesites una excepción."
                                        rules={[{ required: true, message: 'Ingresá la prioridad' }]}
                                    >
                                        <InputNumber min={0} precision={0} style={{ width: '100%' }} />
                                    </Form.Item>

                                    <Form.Item name="validFrom" label="Vigente desde" rules={[{ required: true, message: 'Elegí la fecha' }]}>
                                        <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                                    </Form.Item>

                                    <Form.Item
                                        name="validUntil"
                                        label="Vigente hasta"
                                        dependencies={['validFrom']}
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
                                        <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} placeholder="Sin vencimiento" />
                                    </Form.Item>

                                    <Alert type="info" showIcon message="Si no tocás nada de acá, la regla aplica el impuesto en ventas, sin vencimiento." />
                                </>
                            ),
                        },
                    ]}
                />
            </Form>
        </Modal>
    );
};

export default AssignmentModal;