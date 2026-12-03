import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from './routes/AppRoutes';
import esES from 'antd/locale/es_ES';

// Instanciamos el cliente afuera del componente para no perder el caché si App se re-renderiza
const queryClient = new QueryClient();

const App: React.FC = () => {
    return (
        <QueryClientProvider client={queryClient}>
            <ConfigProvider
                locale={esES}
                theme={{
                    token: {
                        colorBgBase: '#f5f5f5',       // Fondo general gris claro
                        colorBgContainer: '#ffffff',  // Tarjetas y tablas en blanco puro
                        colorTextBase: '#262626',     // Texto oscuro para contraste
                        colorPrimary: '#595959'       // Detalles y botones en gris oscuro
                    }
                }}
            >
                <RouterProvider router={router} />
            </ConfigProvider>
        </QueryClientProvider>
    );
};

export default App;