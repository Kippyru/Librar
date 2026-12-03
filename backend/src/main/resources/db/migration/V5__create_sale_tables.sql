-- table: venta
CREATE TABLE sale
(
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id          BIGINT         NOT NULL,
    sucursal_id      BIGINT         NOT NULL,
    cash_register_id BIGINT         NOT NULL,
    total_amount     DECIMAL(12, 2) NOT NULL,
    payment_method   ENUM('EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'MIXTO') NOT NULL,
    status           ENUM('COMPLETED', 'CANCELED') NOT NULL DEFAULT 'COMPLETED',
    created_at       DATETIME       NOT NULL,
    CONSTRAINT fk_sale_user FOREIGN KEY (user_id) REFERENCES user (id),
    CONSTRAINT fk_sale_sucursal FOREIGN KEY (sucursal_id) REFERENCES sucursal (id),
    CONSTRAINT fk_sale_cash_register FOREIGN KEY (cash_register_id) REFERENCES cash_register (id)
);

-- table: detalle_venta
CREATE TABLE sale_detail
(
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    sale_id   BIGINT         NOT NULL,
    product_id BIGINT         NOT NULL,
    quantity   INT            NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    subtotal   DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_sale_detail_sale FOREIGN KEY (sale_id) REFERENCES sale (id) ON DELETE CASCADE,
    CONSTRAINT fk_sale_detail_product FOREIGN KEY (product_id) REFERENCES product (id)
);