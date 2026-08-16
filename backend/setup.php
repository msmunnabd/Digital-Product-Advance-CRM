<?php
require_once 'db.php';

$queries = [
    "CREATE TABLE IF NOT EXISTS customers (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type ENUM('Customer', 'Supplier') DEFAULT 'Customer',
        facebook VARCHAR(255),
        youtube VARCHAR(255),
        website VARCHAR(255),
        address TEXT,
        notes TEXT,
        total_orders INT DEFAULT 0,
        total_spent DECIMAL(10,2) DEFAULT 0.00,
        due_amount DECIMAL(10,2) DEFAULT 0.00,
        status ENUM('Active', 'Due', 'Inactive') DEFAULT 'Active',
        avatar_url VARCHAR(255),
        initials VARCHAR(10),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )",
    "CREATE TABLE IF NOT EXISTS customer_contacts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id VARCHAR(50),
        contact_type ENUM('phone', 'email'),
        contact_value VARCHAR(255),
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )",
    "CREATE TABLE IF NOT EXISTS service_accounts (
        id VARCHAR(50) PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        platform VARCHAR(100),
        total_slots INT DEFAULT 1,
        used_slots INT DEFAULT 0,
        renewal_date DATE,
        status ENUM('Active', 'Suspended', 'Expired') DEFAULT 'Active'
    )",
    "CREATE TABLE IF NOT EXISTS account_assignments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        account_id VARCHAR(50),
        customer_id VARCHAR(50),
        assigned_date DATE,
        FOREIGN KEY (account_id) REFERENCES service_accounts(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )",
    "CREATE TABLE IF NOT EXISTS subscriptions (
        id VARCHAR(50) PRIMARY KEY,
        customer_id VARCHAR(50),
        service_name VARCHAR(255),
        activation_date DATE,
        renewal_date DATE,
        amount DECIMAL(10,2),
        status ENUM('ACTIVE', 'DUE SOON', 'EXPIRED', 'CANCELLED'),
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )",
    "CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(50) PRIMARY KEY,
        customer_id VARCHAR(50),
        service_name VARCHAR(255),
        amount DECIMAL(10,2),
        payment_status ENUM('Paid', 'Partial', 'Unpaid'),
        date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )",
    "CREATE TABLE IF NOT EXISTS payments (
        id VARCHAR(50) PRIMARY KEY,
        customer_id VARCHAR(50),
        amount DECIMAL(10,2),
        payment_method VARCHAR(50),
        status ENUM('Paid', 'Failed'),
        date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )"
];

foreach ($queries as $query) {
    if ($conn->query($query) === TRUE) {
        echo "Table setup query executed successfully.<br>";
    } else {
        echo "Error creating table: " . $conn->error . "<br>";
    }
}

// Insert some demo data (if empty)
$check = $conn->query("SELECT COUNT(*) as count FROM customers");
$row = $check->fetch_assoc();
if ($row['count'] == 0) {
    $conn->query("INSERT INTO customers (id, name, type, initials, status) VALUES ('cust-1', 'Demo Customer', 'Customer', 'DC', 'Active')");
    $conn->query("INSERT INTO customer_contacts (customer_id, contact_type, contact_value) VALUES ('cust-1', 'phone', '01700000000')");
    $conn->query("INSERT INTO customer_contacts (customer_id, contact_type, contact_value) VALUES ('cust-1', 'email', 'demo@example.com')");
    
    $conn->query("INSERT INTO service_accounts (id, email, platform, total_slots, used_slots, renewal_date) VALUES ('acc-1', 'admin@google.com', 'Google AI Pro', 5, 1, '2026-12-31')");
    $conn->query("INSERT INTO account_assignments (account_id, customer_id, assigned_date) VALUES ('acc-1', 'cust-1', '2026-08-12')");
    
    echo "Demo data inserted.";
}

$conn->close();
echo "<br>Setup Complete!";
?>
