import { useRef, useState } from 'react';
import { Alert, Form, InputNumber, message, Modal, Select, Typography } from 'antd';

import { stockService } from '../services/stockService';
import { getErrorMessage } from '../utils/errors';

import type { Product } from '../types/productTypes';

const { Text } = Typography;

interface FormValues {
    productId?: number;
    quantity: number;
}

interface Props {
    open: boolean;
    sucursalName: string;
    products: Product[]; // solo productos activos
    currentStock: Map<number, number>; // stock actual de la sucursal por producto
    initialProductId?: number;
    onClose: () => void;
    onSaved: () => void;
}

// Se monta solo cuando está abierto => el formulario siempre arranca limpio
const StockAddModal = (props: Props) =>
    props.open ? <StockAddModalInner {...props} /> : null;

const StockAddModalInner = ({
    sucursalName,
    products,
    currentStock,
    initialProductId,
    onClose,
    onSaved,
}: Props) => {
    const [form] = Form.useForm<FormValues>();
    const quantityRef = useRef<HTMLInputElement>(null);
    const [saving, setSaving] = useState(false);

    const productId = Form.useWatch('productId', form);
    const quantity = Form.useWatch('quantity', form) ?? 0;

    const current = productId != null ? (currentStock.get(productId) ?? 0) : null;

    const handleFinish = async (values: FormValues) => {
        if (saving || values.productId == null) return; // evita el doble envío
        setSaving(true);

        try {
            await stockService.addStock({
                productId: values.productId,
                quantity: values.quantity,
            });

            const name = products.find((p) => p.id === values.productId)?.name ?? 'el producto';
            message.success(`Se agregaron ${values.quantity} unidad(es) de «${name}»`);
            onSaved();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo agregar el stock'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open
            title="Agregar stock"
            okText="Agregar"
            cancelText="Cancelar"
            confirmLoading={saving}
            onCancel={onClose}
            onOk={() => form.submit()}
        >
            <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                message={`Se suma al stock de «${sucursalName}», la sucursal asignada a tu usuario.`}
            />

            <Form
                form={form}
                layout="vertical"
                onFinish={handleFinish}
                initialValues={{ productId: initialProductId, quantity: 1 }}
            >
                <Form.Item
                    name="productId"
                    label="Producto"
                    rules={[{ required: true, message: 'Elegí un producto' }]}
                >
                    <Select
                        showSearch
                        autoFocus={initialProductId == null}
                        optionFilterProp="label"
                        placeholder="Buscá por nombre o escaneá el código de barras"
                        options={products.map((p) => ({
                            label: p.barcode ? `${p.name} — ${p.barcode}` : p.name,
                            value: p.id,
                        }))}
                        // Al elegir (o escanear + Enter) se pasa directo a la cantidad
                        onChange={() => setTimeout(() => quantityRef.current?.focus(), 0)}
                    />
                </Form.Item>

                <Form.Item
                    name="quantity"
                    label="Cantidad a agregar"
                    rules={[{ required: true, type: 'number', min: 1, message: 'Ingresá una cantidad mayor a 0' }]}
                >
                    <InputNumber
                        ref={quantityRef}
                        autoFocus={initialProductId != null}
                        min={1}
                        precision={0}
                        style={{ width: '100%' }}
                        onPressEnter={() => form.submit()}
                    />
                </Form.Item>

                {current !== null && (
                    <Text>
                        Stock actual: <strong>{current}</strong> → quedará en{' '}
                        <strong>{current + quantity}</strong>
                    </Text>
                )}
            </Form>
        </Modal>
    );
};

export default StockAddModal;
