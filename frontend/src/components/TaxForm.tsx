import { Form, Input, Select } from 'antd';
import type { FormInstance } from 'antd';

import type { TaxRequest } from '../types/taxTypes';

const { TextArea } = Input;

interface TaxFormProps {
    form: FormInstance<TaxRequest>;
    onSubmit: (values: TaxRequest) => void;
}

const TaxForm = ({ form, onSubmit }: TaxFormProps) => {
    return (
        <Form
            form={form}
            layout="vertical"
            onFinish={onSubmit}
        >
            <Form.Item
                name="code"
                label="Código"
                rules={[
                    {
                        required: true,
                        whitespace: true,
                        message: 'Ingresá el código del impuesto',
                    },
                    {
                        max: 50,
                        message: 'El código no puede superar los 50 caracteres',
                    },
                ]}
            >
                <Input
                    maxLength={50}
                    placeholder="Ej. IVA"
                />
            </Form.Item>

            <Form.Item
                name="name"
                label="Nombre"
                rules={[
                    {
                        required: true,
                        whitespace: true,
                        message: 'Ingresá el nombre del impuesto',
                    },
                    {
                        max: 100,
                        message: 'El nombre no puede superar los 100 caracteres',
                    },
                ]}
            >
                <Input
                    maxLength={100}
                    placeholder="Ej. Impuesto al Valor Agregado"
                />
            </Form.Item>

            <Form.Item
                name="description"
                label="Descripción"
                rules={[
                    {
                        max: 500,
                        message: 'La descripción no puede superar los 500 caracteres',
                    },
                ]}
            >
                <TextArea
                    rows={3}
                    maxLength={500}
                    placeholder="Descripción opcional"
                />
            </Form.Item>

            <Form.Item
                name="calculationType"
                label="Tipo de cálculo"
                rules={[
                    {
                        required: true,
                        message: 'Seleccioná el tipo de cálculo',
                    },
                ]}
            >
                <Select
                    placeholder="Seleccionar tipo"
                    options={[
                        {
                            label: 'Porcentaje',
                            value: 'PERCENTAGE',
                        },
                    ]}
                />
            </Form.Item>
        </Form>
    );
};

export default TaxForm;
