import { useState } from 'react';
import { Form, Input, message, Modal } from 'antd';

import { supplierService } from '../services/supplierService';
import { getErrorMessage } from '../utils/errors';

import type { Supplier, SupplierRequest } from '../types/supplierTypes';

interface FormValues {
    name: string;
    cellphone?: string;
    phone?: string;
    email?: string;
    note?: string;
}

interface Props {
    open: boolean;
    supplier: Supplier | null;
    onClose: () => void;
    onSaved: () => void;
}

const phoneRule = {
    pattern: /^[0-9+()\s-]*$/,
    message: 'Solo números, espacios y + ( ) -',
};

// Se monta solo cuando está abierto => el formulario siempre arranca limpio
const SupplierFormModal = (props: Props) =>
    props.open ? <SupplierFormModalInner {...props} /> : null;

const SupplierFormModalInner = ({ supplier, onClose, onSaved }: Props) => {
    const [form] = Form.useForm<FormValues>();
    const [saving, setSaving] = useState(false);

    const handleFinish = async (values: FormValues) => {
        if (saving) return; // evita el doble envío
        setSaving(true);

        try {
            // Los campos vacíos se mandan como null
            const request: SupplierRequest = {
                name: values.name.trim(),
                cellphone: values.cellphone?.trim() || null,
                phone: values.phone?.trim() || null,
                email: values.email?.trim() || null,
                note: values.note?.trim() || null,
            };

            if (supplier) {
                await supplierService.update(supplier.id, request);
                message.success('Proveedor actualizado');
            } else {
                await supplierService.create(request);
                message.success('Proveedor creado');
            }

            onSaved();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo guardar el proveedor'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open
            title={supplier ? 'Editar proveedor' : 'Nuevo proveedor'}
            okText="Guardar"
            cancelText="Cancelar"
            confirmLoading={saving}
            onCancel={onClose}
            onOk={() => form.submit()}
        >
            <Form
                form={form}
                layout="vertical"
                onFinish={handleFinish}
                initialValues={{
                    name: supplier?.name ?? '',
                    cellphone: supplier?.cellphone ?? '',
                    phone: supplier?.phone ?? '',
                    email: supplier?.email ?? '',
                    note: supplier?.note ?? '',
                }}
            >
                <Form.Item
                    name="name"
                    label="Nombre / Empresa"
                    rules={[
                        {
                            required: true,
                            whitespace: true,
                            message: 'El nombre es obligatorio',
                        },
                    ]}
                >
                    <Input autoFocus placeholder="Ej. Librería Mayorista SRL" />
                </Form.Item>

                <Form.Item name="cellphone" label="Celular" rules={[phoneRule]}>
                    <Input inputMode="tel" placeholder="Ej. 3447 123456" />
                </Form.Item>

                <Form.Item name="phone" label="Teléfono fijo" rules={[phoneRule]}>
                    <Input inputMode="tel" placeholder="Ej. 123 1234" />
                </Form.Item>

                <Form.Item
                    name="email"
                    label="Correo electrónico"
                    rules={[{ type: 'email', message: 'Ingresá un correo válido' }]}
                >
                    <Input inputMode="email" placeholder="correo@proveedor.com" />
                </Form.Item>

                <Form.Item name="note" label="Notas u observaciones">
                    <Input.TextArea
                        rows={3}
                        placeholder="Detalles de entrega, días de visita..."
                    />
                </Form.Item>
            </Form>
        </Modal>
    );
};

export default SupplierFormModal;
