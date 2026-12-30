-- Local development only. Replace the placeholder before executing.
-- Use a dedicated application account instead of the MySQL root account.
CREATE USER IF NOT EXISTS 'airvisitor_app'@'127.0.0.1'
    IDENTIFIED BY 'replace-with-your-local-password';

GRANT SELECT, INSERT, UPDATE, DELETE ON airvisitor.*
    TO 'airvisitor_app'@'127.0.0.1';
