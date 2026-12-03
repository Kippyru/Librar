import { useEffect, useState } from 'react';

import {
    Button,
    Card,
    Form,
    Input,
    message,
    Modal,
    Popconfirm,
    Space,
    Table,
    Tag,
    Typography,
} from 'antd';

import { type TableColumnsType, Segmented } from 'antd';

import {
    PlusOutlined,
    FolderOutlined,
    EditOutlined,
    DeleteOutlined,
    CheckCircleOutlined,
    ReloadOutlined,
} from '@ant-design/icons';

import { categoryService } from '../../services/categoryService';

import type {
    Category,
    CategoryRequest,
} from '../../types/categoryTypes';

const { Title, Text } = Typography;
const { TextArea } = Input;

interface CategoryFormValues {
    name: string;
    description?: string | null;
}

const CategoriesPage = () => {
    const [categories, setCategories] = useState<Category[]>([]);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] =
        useState<Category | null>(null);

    const [form] = Form.useForm<CategoryFormValues>();

    const loadCategories = async () => {
        setLoading(true);

        try {
            const data = await categoryService.getAll();
            setCategories(data);
        } catch (error) {
            console.error(error);
            message.error('Error al cargar las categorías');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCategories();
    }, []);

    const showCreateModal = () => {
        setEditingCategory(null);
        form.resetFields();

        form.setFieldsValue({
            name: '',
            description: '',
        });

        setModalOpen(true);
    };

    const showEditModal = (category: Category) => {
        setEditingCategory(category);
        form.resetFields();

        form.setFieldsValue({
            name: category.name,
            description: category.description ?? '',
        });

        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingCategory(null);
        form.resetFields();
    };

    const handleSubmit = async (values: CategoryFormValues) => {
        const request: CategoryRequest = {
            name: values.name.trim(),
            description: values.description?.trim() || null,
        };

        setSaving(true);

        try {
            if (editingCategory) {
                await categoryService.update(
                    editingCategory.id,
                    request
                );

                message.success('Categoría actualizada correctamente');
            } else {
                await categoryService.create(request);

                message.success('Categoría creada correctamente');
            }

            closeModal();
            await loadCategories();
        } catch (error) {
            console.error(error);
            message.error('Error al guardar la categoría');
        } finally {
            setSaving(false);
        }
    };

    const [statusFilter, setStatusFilter] = useState<
        'ALL' | 'ACTIVE' | 'INACTIVE'
    >('ALL');

    const filteredCategories = categories.filter((category) => {
        if (statusFilter === 'ACTIVE') {
            return category.active;
        }

        if (statusFilter === 'INACTIVE') {
            return !category.active;
        }

        return true;
    });

    const handleDelete = async (category: Category) => {
        try {
            await categoryService.delete(category.id);

            message.success('Categoría eliminada');

            await loadCategories();
        } catch (error) {
            console.error(error);
            message.error('Error al eliminar la categoría');
        }
    };

    const handleRestore = async (category: Category) => {
        try {
            await categoryService.restore(category.id);

            message.success('Categoría restaurada');

            await loadCategories();
        } catch (error) {
            console.error(error);
            message.error('Error al restaurar la categoría');
        }
    };

    const columns: TableColumnsType<Category> = [
        {
            title: 'Categoría',
            dataIndex: 'name',
            key: 'name',
            render: (name: string) => (
                <Space>
                    <FolderOutlined />
                    <Text strong>{name}</Text>
                </Space>
            ),
        },
        {
            title: 'Descripción',
            dataIndex: 'description',
            key: 'description',
            render: (description: string | null) =>
                description || (
                    <Text type="secondary">Sin descripción</Text>
                ),
        },
        {
            title: 'Estado',
            dataIndex: 'active',
            key: 'active',
            width: 120,
            render: (active: boolean) =>
                active
                    ? <Tag color="green">Activa</Tag>
                    : <Tag>Inactiva</Tag>,
        },
        {
            title: 'Acciones',
            key: 'actions',
            width: 220,
            render: (_, category) => (
                <Space>
                    <Button
                        type="link"
                        icon={<EditOutlined />}
                        onClick={() => showEditModal(category)}
                    >
                        Editar
                    </Button>

                    {category.active ? (
                        <Popconfirm
                            title="¿Eliminar esta categoría?"
                            description="La categoría dejará de estar disponible para nuevas asignaciones."
                            onConfirm={() => handleDelete(category)}
                            okText="Eliminar"
                            cancelText="Cancelar"
                        >
                            <Button
                                type="link"
                                danger
                                icon={<DeleteOutlined />}
                            >
                                Eliminar
                            </Button>
                        </Popconfirm>
                    ) : (
                        <Popconfirm
                            title="¿Restaurar esta categoría?"
                            onConfirm={() => handleRestore(category)}
                            okText="Restaurar"
                            cancelText="Cancelar"
                        >
                            <Button
                                type="link"
                                icon={<ReloadOutlined />}
                            >
                                Restaurar
                            </Button>
                        </Popconfirm>
                    )}
                </Space>

            ),
        },
    ];

    return (
        <div style={{ padding: 24 }}>
            <Card>
                <Space
                    direction="vertical"
                    size="large"
                    style={{ width: '100%' }}
                >
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 16,
                            flexWrap: 'wrap',
                        }}
                    >
                        <div>
                            <Title level={3} style={{ margin: 0 }}>
                                Gestión de Categorías
                            </Title>

                            <Text type="secondary">
                                Organizá tus productos en categorías.
                            </Text>
                        </div>

                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={showCreateModal}
                        >
                            Nueva categoría
                        </Button>
                    </div>

                    <Segmented
                        value={statusFilter}
                        onChange={(value) =>
                            setStatusFilter(value as 'ALL' | 'ACTIVE' | 'INACTIVE')
                        }
                        options={[
                            { label: 'Todas', value: 'ALL' },
                            { label: 'Activas', value: 'ACTIVE' },
                            { label: 'Inactivas', value: 'INACTIVE' },
                        ]}
                    />

                    <Table<Category>
                        rowKey="id"
                        dataSource={filteredCategories}
                        columns={columns}
                        loading={loading}
                        pagination={{ pageSize: 8 }}
                        scroll={{ x: 'max-content' }}
                        locale={{
                            emptyText: 'Todavía no hay categorías registradas',
                        }}
                    />
                </Space>
            </Card>

            <Modal
                title={
                    editingCategory
                        ? 'Editar categoría'
                        : 'Nueva categoría'
                }
                open={modalOpen}
                onCancel={closeModal}
                onOk={() => form.submit()}
                okText="Guardar"
                cancelText="Cancelar"
                confirmLoading={saving}
                destroyOnHidden
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                >
                    <Form.Item
                        name="name"
                        label="Nombre"
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: 'Ingresá el nombre de la categoría',
                            },
                            {
                                max: 100,
                                message: 'El nombre no puede superar los 100 caracteres',
                            },
                        ]}
                    >
                        <Input
                            placeholder="Ej. Papelería"
                            prefix={<FolderOutlined />}
                            maxLength={100}
                        />
                    </Form.Item>

                    <Form.Item
                        name="description"
                        label="Descripción"
                    >
                        <TextArea
                            placeholder="Descripción opcional de la categoría"
                            rows={3}
                            maxLength={500}
                            showCount
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default CategoriesPage;
