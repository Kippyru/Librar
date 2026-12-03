import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, InputNumber, message, Modal, Radio, Select, Space, Table, Tag, Typography } from 'antd';

import { axiosClient } from '../services/axiosClient';
import { PRODUCTS_KEY } from '../hooks/useProductData';
import { finalFromNet, money, netFromFinal, round2, roundToStep } from '../utils/pricing';

import type { Category } from '../types/categoryTypes';
import type { ProductRow } from '../types/productTypes';

const { Text } = Typography;

interface Props {
  open: boolean;
  rows: ProductRow[];
  selectedIds: number[];
  categories: Category[];
  onClose: () => void;
  onApplied: () => void;
}

const BulkPriceModal = (props: Props) => (props.open ? <BulkPriceModalInner {...props} /> : null);

const BulkPriceModalInner = ({ rows, selectedIds, categories, onClose, onApplied }: Props) => {
  const queryClient = useQueryClient();

  const [scope, setScope] = useState<'selected' | 'category' | 'all'>(selectedIds.length ? 'selected' : 'category');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [direction, setDirection] = useState<'up' | 'down'>('up');
  const [percent, setPercent] = useState<number>(10);
  const [target, setTarget] = useState<'SELLING' | 'BOTH'>('SELLING');
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Todo se calcula acá, y exactamente eso es lo que se envía al backend
  const changes = useMemo(() => {
    const factor = 1 + ((direction === 'up' ? 1 : -1) * percent) / 100;

    return rows
      .filter((r) =>
        scope === 'selected' ? selectedIds.includes(r.id) : scope === 'category' ? r.resolvedCategoryId === categoryId : true,
      )
      .map((r) => {
        // con redondeo se redondea el precio FINAL (el que ve el cliente)
        const sellingPrice = step
          ? netFromFinal(roundToStep(r.finalPrice * factor, step), r.taxPct)
          : round2(r.sellingPrice * factor);

        return {
          id: r.id,
          name: r.name,
          oldFinal: r.finalPrice,
          newFinal: finalFromNet(sellingPrice, r.taxPct),
          purchasePrice: target === 'BOTH' ? round2(r.purchasePrice * factor) : r.purchasePrice,
          sellingPrice,
        };
      });
  }, [rows, scope, selectedIds, categoryId, direction, percent, target, step]);

  const canApply = changes.length > 0 && percent > 0 && (scope !== 'category' || categoryId !== undefined);

  const apply = async () => {
    setSaving(true);

    try {
      await axiosClient.put('/api/product/prices/bulk', {
        items: changes.map(({ id, purchasePrice, sellingPrice }) => ({ id, purchasePrice, sellingPrice })),
      });

      message.success(`Se actualizaron ${changes.length} productos`);
      await queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      onApplied();
    } catch (error) {
      console.error(error);
      message.error('No se pudieron actualizar los precios');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      width={640}
      title="Ajustar precios"
      okText={`Aplicar a ${changes.length} producto(s)`}
      cancelText="Cancelar"
      okButtonProps={{ disabled: !canApply }}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={apply}
    >
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <div>
          <Text strong>¿A qué productos?</Text>
          <div style={{ marginTop: 8 }}>
            <Radio.Group value={scope} onChange={(e) => setScope(e.target.value)}>
              <Radio value="selected" disabled={!selectedIds.length}>
                Seleccionados ({selectedIds.length})
              </Radio>
              <Radio value="category">Una categoría</Radio>
              <Radio value="all">Todos</Radio>
            </Radio.Group>
          </div>
          {scope === 'category' && (
            <Select
              style={{ width: '100%', marginTop: 8 }}
              showSearch
              optionFilterProp="label"
              placeholder="Elegí la categoría"
              value={categoryId}
              onChange={setCategoryId}
              options={categories.filter((c) => c.active).map((c) => ({ label: c.name, value: c.id }))}
            />
          )}
        </div>

        <Space wrap size="middle">
          <Radio.Group
            optionType="button"
            buttonStyle="solid"
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
            options={[
              { label: 'Subir', value: 'up' },
              { label: 'Bajar', value: 'down' },
            ]}
          />
          <InputNumber min={0} max={1000} step={0.5} precision={2} addonAfter="%" value={percent} onChange={(v) => setPercent(v ?? 0)} />
          <Select
            style={{ width: 190 }}
            value={step}
            onChange={setStep}
            options={[
              { label: 'Sin redondeo', value: 0 },
              { label: 'Redondear a $10', value: 10 },
              { label: 'Redondear a $50', value: 50 },
              { label: 'Redondear a $100', value: 100 },
            ]}
          />
        </Space>

        <Radio.Group value={target} onChange={(e) => setTarget(e.target.value)}>
          <Radio value="SELLING">Solo precio de venta</Radio>
          <Radio value="BOTH">Costo y precio de venta (mantiene la ganancia)</Radio>
        </Radio.Group>

        <Alert type="info" showIcon message="Mirá la vista previa antes de aplicar. El redondeo se hace sobre el precio final al público." />

        <Table
          size="small"
          rowKey="id"
          pagination={false}
          dataSource={changes.slice(0, 5)}
          locale={{ emptyText: 'No hay productos para ese filtro' }}
          columns={[
            { title: 'Producto', dataIndex: 'name', ellipsis: true },
            { title: 'Precio actual', dataIndex: 'oldFinal', render: (v: number) => money(v) },
            { title: 'Precio nuevo', dataIndex: 'newFinal', render: (v: number) => <Tag color="blue">{money(v)}</Tag> },
          ]}
          footer={changes.length > 5 ? () => <Text type="secondary">y {changes.length - 5} más…</Text> : undefined}
        />
      </Space>
    </Modal>
  );
};

export default BulkPriceModal;