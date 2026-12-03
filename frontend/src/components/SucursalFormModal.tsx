import { useState } from 'react';
import { Form, Input, message, Modal } from 'antd';

import { sucursalService } from '../services/sucursalService';
import { getErrorMessage } from '../utils/errors';

import type { Sucursal, SucursalRequest } from '../types/sucursalTypes';

interface FormValues {
    name: string;
    address?: string;
    phone?: string;
}

interface Props {
    open: boolean;
    sucursal: Sucursal | null;
    onClose: () => void;
    onSaved: () => void;
}

// Se monta solo cuando está abierto => el formulario siempre arranca limpio
const SucursalFormModal = (props: Props) =>
    props.open ? <SucursalFormModalInner {...props} /> : null;

const SucursalFormModalInner = ({ sucursal, onClose, onSaved }: Props) => {
    const [form] = Form.useForm<FormValues>();
    const [saving, setSaving] = useState(false);

    const handleFinish = async (values: FormValues) => {
        if (saving) return; // evita el doble envío
        setSaving(true);

        try {
            const request: SucursalRequest = {
                name: values.name.trim(),
                address: values.address?.trim() || null,
                phone: values.phone?.trim() || null,
            };

            if (sucursal) {
                await sucursalService.update(sucursal.id, request);
                message.success('Sucursal actualizada');
            } else {
                await sucursalService.create(request);
                message.success('Sucursal creada');
            }

            onSaved();
        } catch (error) {
            console.error(error);
            message.error(getErrorMessage(error, 'No se pudo guardar la sucursal'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open
            title={sucursal ? 'Editar sucursal' : 'Nueva sucursal'}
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
                    name: sucursal?.name ?? '',
                    address: sucursal?.address ?? '',
                    phone: sucursal?.phone ?? '',
                }}
            >
                <Form.Item
                    name="name"
                    label="Nombre"
                    rules={[
                        {
                            required: true,
                            whitespace: true,
                            message: 'Ingresá el nombre de la sucursal',
                        },
                    ]}
                >
                    <Input autoFocus placeholder="Ej. Sucursal Centro" />
                </Form.Item>

                <Form.Item name="address" label="Dirección">
                    <Input placeholder="Ej. Av. Principal 123" />
                </Form.Item>

                <Form.Item
                    name="phone"
                    label="Teléfono"
                    rules={[
                        {
                            pattern: /^[0-9+()\s-]*$/,
                            message: 'Solo números, espacios y + ( ) -',
                        },
                    ]}
                >
                    <Input inputMode="tel" placeholder="Ej. 3442 123456" />
                </Form.Item>
            </Form>
        </Modal>
    );
};

export default SucursalFormModal;
