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
  let setupStartTime;

  beforeAll(async () => {
    setupStartTime = Date.now();
    console.log("\n" + "=".repeat(60));
    console.log("🚀 TEST SETUP STARTING");
    console.log("=".repeat(60));

    // Step 1: Start container
    console.log("\n[1/4] Pulling and starting MySQL 8.0 container...");
    const containerStartTime = Date.now();

    container = await new MySqlContainer("mysql:8.0")
      .withDatabase("testdb")
      .withUsername("test")
      .withUserPassword("test123")
      .withCommand([
        "--character-set-server=utf8mb4",
        "--collation-server=utf8mb4_unicode_ci",
      ])
      .start();

    const containerDuration = ((Date.now() - containerStartTime) / 1000).toFixed(2);
    console.log(`      Container started in ${containerDuration}s`);

    // Step 2: Connect to database
    console.log("\n[2/4] 🔌 Establishing database connection...");
    const connectionStartTime = Date.now();
    connection = await mysql.createConnection({
      host: container.getHost(),
      port: container.getMappedPort(3306),
      user: "test",
      password: "test123",
      database: "testdb",
      multipleStatements: true, // important for .sql files
    });
    const connectionDuration = ((Date.now() - connectionStartTime) / 1000).toFixed(2);
    console.log(`      Connection established in ${connectionDuration}s`);

    // Step 3: Read SQL file
    console.log("\n[3/4] 📄 Reading initialization SQL file...");
    const fileReadStartTime = Date.now();
    const sqlFilePath = path.join(__dirname, "../db/init.sql");
    const sqlContent = await fs.readFile(sqlFilePath, "utf-8");
    const fileReadDuration = ((Date.now() - fileReadStartTime) / 1000).toFixed(2);
    const fileSize = (sqlContent.length / 1024).toFixed(2);
    console.log(`      File loaded in ${fileReadDuration}s (${fileSize} KB)`);

    // Step 4: Execute SQL
    const sqlStartTime = Date.now();
    await connection.query(sqlContent);
    const sqlDuration = ((Date.now() - sqlStartTime) / 1000).toFixed(2);
    console.log(`      Database initialized in ${sqlDuration}s`);

    const totalSetupDuration = ((Date.now() - setupStartTime) / 1000).toFixed(2);
    console.log("\n" + "=".repeat(60));
    console.log(`✨ SETUP COMPLETE - Total time: ${totalSetupDuration}s`);
    console.log("=".repeat(60) + "\n");
  }, 120000); // Increased timeout

  afterAll(async () => {
    const testsCompletedTime = ((Date.now() - setupStartTime) / 1000).toFixed(2);

    console.log("\n" + "=".repeat(60));
    console.log(`Tests completed after ${testsCompletedTime}s total`);
    console.log("=".repeat(60));

    console.log("\n" + "=".repeat(60));
    console.log("🧹 CLEANUP STARTING");
    console.log("=".repeat(60));

    if (connection) {
      console.log("\n[1/2] 🔌 Closing database connection...");
      const closeStartTime = Date.now();
      await connection.end().catch(() => {});
      const closeDuration = ((Date.now() - closeStartTime) / 1000).toFixed(2);
      console.log(`      Connection closed in ${closeDuration}s`);
    }

    if (container) {
      console.log("\n[2/2] 🐳 Stopping MySQL container...");
      const stopStartTime = Date.now();
      await container.stop().catch(() => {});
      const stopDuration = ((Date.now() - stopStartTime) / 1000).toFixed(2);
      console.log(`      Container stopped in ${stopDuration}s`);
    }

    console.log("\n" + "=".repeat(60));
    console.log("✨ CLEANUP COMPLETE");
    console.log("=".repeat(60) + "\n");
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