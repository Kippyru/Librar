import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Card, Col, Row, Typography, theme } from 'antd';
import {
    AppstoreOutlined,
    BarChartOutlined,
    BarcodeOutlined,
    InboxOutlined,
    PercentageOutlined,
    ShopOutlined,
    ShoppingCartOutlined,
    UserAddOutlined,
    WalletOutlined,
    EnvironmentOutlined,
} from '@ant-design/icons';

import { getUserRole } from '../../utils/auth';

const { Title, Text } = Typography;

interface HomeItem {
    path: string;
    title: string;
    description: string;
    icon: ReactNode;
    adminOnly?: boolean;
}

interface HomeSection {
    title: string;
    items: HomeItem[];
}

const SECTIONS: HomeSection[] = [
    {
        title: 'Operación diaria',
        items: [
            {
                path: '/pos',
                title: 'Punto de venta',
                description: 'Registrar ventas',
                icon: <ShoppingCartOutlined />,
            },
            {
                path: '/caja',
                title: 'Caja',
                description: 'Apertura, cierre y movimientos',
                icon: <WalletOutlined />,
            },
            {
                path: '/stock',
                title: 'Stock',
                description: 'Existencias por sucursal',
                icon: <InboxOutlined />,
            },
        ],
    },
    {
        title: 'Catálogo',
        items: [
            {
                path: '/products',
                title: 'Productos',
                description: 'Alta, precios y baja de productos',
                icon: <BarcodeOutlined />,
            },
            {
                path: '/categories',
                title: 'Categorías',
                description: 'Organizá tus productos',
                icon: <AppstoreOutlined />,
            },
            {
                path: '/suppliers',
                title: 'Proveedores',
                description: 'Datos de tus proveedores',
                icon: <ShopOutlined />,
            },
            {
                path: '/taxes',
                title: 'Impuestos',
                description: 'Tasas y a qué productos se aplican',
                icon: <PercentageOutlined />,
                adminOnly: true,
            },
        ],
    },
    {
        title: 'Administración',
        items: [
            {
                path: '/reports',
                title: 'Reportes',
                description: 'Ventas y resultados',
                icon: <BarChartOutlined />,
                adminOnly: true,
          },
          {
                          path: '/sucursales',
                          title: 'Sucursales',
                          description: 'Sucursales y sus empleados',
                          icon: <EnvironmentOutlined />,
                          adminOnly: true,
                      },
            {
                path: '/register',
                title: 'Empleados',
                description: 'Registrar un nuevo empleado',
                icon: <UserAddOutlined />,
                adminOnly: true,
            },
        ],
    },
];

const NavCard = ({ item }: { item: HomeItem }) => {
    const { token } = theme.useToken();

    return (
        <Link
            to={item.path}
            style={{ display: 'block', height: '100%', color: 'inherit' }}
        >
            <Card
                hoverable
                style={{ height: '100%' }}
                styles={{ body: { padding: 16 } }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div
                        style={{
                            width: 48,
                            height: 48,
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 22,
                            borderRadius: token.borderRadiusLG,
                            background: token.colorPrimaryBg,
                            color: token.colorPrimary,
                        }}
                    >
                        {item.icon}
                    </div>

                    <div style={{ minWidth: 0 }}>
                        <Text strong style={{ display: 'block' }}>
                            {item.title}
                        </Text>
                        <Text type="secondary">{item.description}</Text>
                    </div>
                </div>
            </Card>
        </Link>
    );
};

const HomePage = () => {
    const isAdmin = getUserRole() === 'ROLE_ADMIN';

    // Cada rol ve solo lo suyo; las secciones vacías no se muestran
    const sections = SECTIONS.map((section) => ({
        ...section,
        items: section.items.filter((item) => !item.adminOnly || isAdmin),
    })).filter((section) => section.items.length > 0);

    return (
        <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ marginBottom: 24 }}>
                <Title level={3} style={{ margin: 0 }}>
                    Panel de control
                </Title>
                <Text type="secondary">Elegí una sección para empezar.</Text>
            </div>

            {sections.map((section) => (
                <div key={section.title} style={{ marginBottom: 24 }}>
                    <Title level={5} type="secondary" style={{ marginTop: 0 }}>
                        {section.title}
                    </Title>

                    <Row gutter={[16, 16]}>
                        {section.items.map((item) => (
                            <Col key={item.path} xs={24} sm={12} lg={8} xl={6}>
                                <NavCard item={item} />
                            </Col>
                        ))}
                    </Row>
                </div>
            ))}
        </div>
    );
};

export default HomePage;
