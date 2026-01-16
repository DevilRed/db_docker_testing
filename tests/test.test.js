// __tests__/simple-row-count.test.js

const { MySqlContainer } = require("@testcontainers/mysql");
const mysql = require("mysql2/promise");
const fs = require("fs").promises;
const path = require("path");

describe("Basic row count test with Testcontainers", () => {
  /** @type {MySqlContainer} */
  let container;

  /** @type {import('mysql2/promise').Connection} */
  let connection;

  beforeAll(async () => {
		// start mysql container with specific version
    container = await new MySqlContainer("mysql:8.0")
      .withDatabase("testdb")
      .withUsername("test")
      .withUserPassword("test123")
      .withCommand([
        "--character-set-server=utf8mb4",
        "--collation-server=utf8mb4_unicode_ci",
      ])
      .start();

    connection = await mysql.createConnection({
      host: container.getHost(),
      port: container.getMappedPort(3306),
      user: "test",
      password: "test123",
      database: "testdb",
      multipleStatements: true,// important for .sql files
    });

    // 1. Read the SQL file
    const sqlFilePath = path.join(__dirname, "../db/init.sql");
    const sqlContent = await fs.readFile(sqlFilePath, "utf-8");

    // 2. Execute the entire script (tables + data + procedures...)
    await connection.query(sqlContent);
		console.log("Database initialized from SQL file");
  });

  afterAll(async () => {
    if (connection) await connection.end().catch(() => {});
    if (container) await container.stop().catch(() => {});
  });

  it("should count 5 rows in users table", async () => {
    const [rows] = await connection.execute(
      "SELECT COUNT(*) as total FROM users"
    );

    const count = rows[0].total;

    expect(count).toBe(5);
  });

  // Bonus: very simple variant with different expectation style
  it("users table should have exactly 5 records", async () => {
    const [[{ total }]] = await connection.query(
      "SELECT COUNT(*) as total FROM users"
    );

    expect(total).toBe(5);
  });

	it("should use utf8mb4 charset", async () => {
    const [rows] = await connection.query(`
      SELECT @@character_set_database AS charset
    `);
    expect(rows[0].charset).toBe("utf8mb4");
  });
});
