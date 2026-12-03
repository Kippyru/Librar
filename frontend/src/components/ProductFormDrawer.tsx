import { useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Col, Descriptions, Divider, Drawer, Form, Input, InputNumber, message, Row, Select, Space, Tag, Typography } from 'antd';
import type { InputRef } from 'antd';

import { axiosClient } from '../services/axiosClient';
import { PRODUCTS_KEY, useCategories, useProducts, useSuppliers } from '../hooks/useProductData';
import { STOCK_KEY } from '../hooks/useStockData';
import { useTaxCatalog } from '../hooks/useTaxCatalog';
import { resolveTaxes, sumRates } from '../utils/taxResolver';
import { finalFromNet, marginFromNet, money, netFromCost, netFromFinal, roundUpTo } from '../utils/pricing';
import { getRelationId, type Product } from '../types/productTypes';

const { Text } = Typography;

// Margen que se propone en productos nuevos (idealmente viene de la categoría)
const DEFAULT_MARGIN = 30;

interface FormValues {
    barcode: string;
    name: string;
    category: number;
    supplier: number;
    minimumStock: number;
    purchasePrice: number;
    marginPct: number;
    finalPrice: number;
}

interface Props {
    open: boolean;
    product: Product | null;
    initialBarcode?: string;
    onClose: () => void;
}

const ProductFormDrawer = (props: Props) => (props.open ? <ProductFormDrawerInner {...props} /> : null);

const ProductFormDrawerInner = ({ product, initialBarcode, onClose }: Props) => {
    const [form] = Form.useForm<FormValues>();
    const nameRef = useRef<InputRef>(null);
    const queryClient = useQueryClient();
    const [saving, setSaving] = useState(false);

    const { data: catalog } = useTaxCatalog();
    const { data: categories = [] } = useCategories();
    const { data: suppliers = [] } = useSuppliers();
    const { data: products = [] } = useProducts();
    const { data: dormant = [] } = useProducts(false);

    const taxPctFor = (categoryId?: number) =>
        catalog ? sumRates(resolveTaxes(catalog, { productId: product?.id, categoryId })) : 0;

    const initialValues = useMemo<Partial<FormValues> | undefined>(() => {
        if (!catalog) return undefined;

        if (!product) {
            return { barcode: initialBarcode, minimumStock: 0, purchasePrice: 0, marginPct: DEFAULT_MARGIN, finalPrice: 0 };
        }

        const category = getRelationId(product.category, product.categoryId);
        const taxPct = sumRates(resolveTaxes(catalog, { productId: product.id, categoryId: category }));

        return {
            barcode: product.barcode,
            name: product.name,
            category,
            supplier: getRelationId(product.supplier, product.supplierId),
            minimumStock: product.minimumStock,
            purchasePrice: product.purchasePrice,
            marginPct: marginFromNet(product.purchasePrice, product.sellingPrice),
            finalPrice: finalFromNet(product.sellingPrice, taxPct),
        };
    }, [catalog, product, initialBarcode]);

    // Datos en vivo para el resumen
    const category = Form.useWatch('category', form);
    const cost = Form.useWatch('purchasePrice', form) ?? 0;
    const finalPrice = Form.useWatch('finalPrice', form) ?? 0;

    const taxes = useMemo(
        () => (catalog ? resolveTaxes(catalog, { productId: product?.id, categoryId: category }) : []),
        [catalog, product?.id, category],
    );
    const taxPct = sumRates(taxes);
    const net = netFromFinal(finalPrice, taxPct);

    // costo / margen / categoría => recalcula el final; final => recalcula el margen
    const handleValuesChange = (changed: Partial<FormValues>, all: FormValues) => {
        if (!catalog) return;

        const pct = taxPctFor(all.category);
        const purchase = all.purchasePrice ?? 0;

        if ('finalPrice' in changed) {
            form.setFieldsValue({ marginPct: marginFromNet(purchase, netFromFinal(all.finalPrice ?? 0, pct)) });
        } else if ('purchasePrice' in changed || 'marginPct' in changed || 'category' in changed) {
            form.setFieldsValue({ finalPrice: finalFromNet(netFromCost(purchase, all.marginPct ?? 0), pct) });
        }
    };

    const roundFinal = (step: number) => {
        const v = form.getFieldsValue();
        const rounded = roundUpTo(v.finalPrice ?? 0, step);
        form.setFieldsValue({
            finalPrice: rounded,
            marginPct: marginFromNet(v.purchasePrice ?? 0, netFromFinal(rounded, taxPct)),
        });
    };

    const handleFinish = async (v: FormValues) => {
        setSaving(true);

        try {
            const payload = {
                barcode: v.barcode.trim(),
                name: v.name.trim(),
                category: v.category,
                supplier: v.supplier,
                minimumStock: v.minimumStock,
                purchasePrice: v.purchasePrice,
                sellingPrice: netFromFinal(v.finalPrice, taxPctFor(v.category)), // el backend guarda el neto
            };

            if (product) await axiosClient.put(`/api/product/update/${product.id}`, payload);
            else await axiosClient.post('/api/product', payload);

            message.success(product ? 'Producto actualizado' : 'Producto creado');
          await queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
          await queryClient.invalidateQueries({ queryKey: STOCK_KEY });
            onClose();
        } catch (error) {
            console.error(error);
            message.error('No se pudo guardar el producto');
        } finally {
            setSaving(false);
        }
    };

    const money$ = { prefix: '$', min: 0, precision: 2, style: { width: '100%' } } as const;

    return (
        <Drawer
            open
            width={560}
            destroyOnHidden
            title={product ? 'Editar producto' : 'Nuevo producto'}
            loading={!catalog}
            onClose={onClose}
            footer={
                <Space style={{ float: 'right' }}>
                    <Button onClick={onClose}>Cancelar</Button>
                    <Button type="primary" loading={saving} disabled={!catalog} onClick={() => form.submit()}>
                        Guardar
                    </Button>
                </Space>
            }
        >
            {catalog && (
                <Form form={form} layout="vertical" initialValues={initialValues} onValuesChange={handleValuesChange} onFinish={handleFinish}>
                    <Form.Item
                        name="barcode"
                        label="Código de barras"
                        rules={[
                            { required: true, message: 'Ingresá el código' },
                            {
                                validator: (_, value?: string) => {
                                    const code = value?.trim();
                                    if (!code) return Promise.resolve();

                                    if (products.some((p) => p.barcode === code && p.id !== product?.id)) {
                                        return Promise.reject(new Error('Ya existe un producto con este código'));
                                    }

                                    if (dormant.some((p) => p.barcode === code && p.id !== product?.id)) {
                                        return Promise.reject(
                                            new Error('Ese código es de un producto dado de baja: reactivalo desde la pestaña "Dados de baja"'),
                                        );
                                    }

                                    return Promise.resolve();
                                },
                            },
                        ]}
                    >
                        <Input
                            autoFocus={!product}
                            placeholder="Escaneá o escribí el código"
                            onPressEnter={(e) => {
                                e.preventDefault(); // el lector manda Enter: pasamos al nombre
                                nameRef.current?.focus();
                            }}
                        />
                    </Form.Item>

                    <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Ingresá el nombre' }]}>
                        <Input ref={nameRef} />
                    </Form.Item>

                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item name="category" label="Categoría" rules={[{ required: true, message: 'Elegí la categoría' }]}>
                                <Select
                                    showSearch
                                    optionFilterProp="label"
                                    placeholder="Seleccionar"
                                    options={categories.filter((c) => c.active).map((c) => ({ label: c.name, value: c.id }))}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="supplier" label="Proveedor" rules={[{ required: true, message: 'Elegí el proveedor' }]}>
                                <Select
                                    showSearch
                                    optionFilterProp="label"
                                    placeholder="Seleccionar"
                                    options={suppliers.map((s) => ({ label: s.name, value: s.id }))}
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item name="minimumStock" label="Stock mínimo" rules={[{ required: true, message: 'Ingresá el stock mínimo' }]}>
                        <InputNumber min={0} precision={0} style={{ width: '100%' }} />
                    </Form.Item>


                    <Divider titlePlacement="start" plain>
                        Precio
                    </Divider>

                    <Row gutter={12}>
                        <Col span={8}>
                            <Form.Item name="purchasePrice" label="Costo (sin imp.)" rules={[{ required: true, message: 'Requerido' }]}>
                                <InputNumber {...money$} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="marginPct" label="Ganancia">
                                <InputNumber addonAfter="%" step={1} precision={2} style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item
                                name="finalPrice"
                                label="Precio final"
                                tooltip="Lo que paga el cliente. Si lo cambiás, se recalcula la ganancia."
                                rules={[{ required: true, message: 'Requerido' }]}
                            >
                                <InputNumber {...money$} />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Space size={8} style={{ marginBottom: 16 }}>
                        <Text type="secondary">Redondear hacia arriba:</Text>
                        {[10, 50, 100].map((step) => (
                            <Button key={step} size="small" onClick={() => roundFinal(step)}>
                                ${step}
                            </Button>
                        ))}
                    </Space>

                    <Descriptions
                        bordered
                        size="small"
                        column={1}
                        items={[
                            { key: 'net', label: 'Precio neto (se guarda)', children: money(net) },
                            {
                                key: 'tax',
                                label: 'Impuestos aplicados',
                                children: taxes.length ? (
                                    <Space size={4} wrap>
                                        {taxes.map((t) => (
                                            <Tag key={t.tax.id}>
                                                {t.tax.name} {t.rate}%
                                            </Tag>
                                        ))}
                                    </Space>
                                ) : (
                                    <Text type="secondary">Ninguno{category ? '' : ' (elegí una categoría)'}</Text>
                                ),
                            },
                            { key: 'gain', label: 'Ganancia por unidad', children: money(net - cost) },
                        ]}
                    />
                </Form>
            )}
        </Drawer>
    );
};

export default ProductFormDrawer;
