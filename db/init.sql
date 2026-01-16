-- init.sql
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    active BOOLEAN DEFAULT TRUE
);

INSERT INTO users (username) VALUES
    ('alice'),
    ('bob'),
    ('carlos'),
    ('diana'),
    ('emma');