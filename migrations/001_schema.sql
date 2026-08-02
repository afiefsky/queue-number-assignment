CREATE TABLE IF NOT EXISTS stores (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    store_id BIGINT UNSIGNED NOT NULL,
    status ENUM('pending_payment', 'paid') NOT NULL DEFAULT 'pending_payment',
    queue_number INT UNSIGNED NULL,
    queue_day DATE NULL,
    payment_id VARCHAR(64) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP NULL,
    queued_at TIMESTAMP NULL,
    CONSTRAINT fk_orders_store FOREIGN KEY (store_id) REFERENCES stores (id),
    CONSTRAINT uk_orders_payment_id UNIQUE (payment_id),
    CONSTRAINT uk_orders_store_day_number UNIQUE (store_id, queue_day, queue_number)
) ENGINE=InnoDB;

CREATE INDEX idx_orders_status ON orders (status);
CREATE INDEX idx_orders_store_day ON orders (store_id, queue_day);
