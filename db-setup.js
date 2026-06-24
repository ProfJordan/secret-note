const sqlite3 = require("sqlite3").verbose();
const path = require("path");

// Connect to SQLite database (it will create the file if it doesn't exist)
const db = new sqlite3.Database(path.join(__dirname, "secret.db"));

// Create table if it doesn't exist
db.run(
  `
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    message TEXT,
    salt TEXT
  )
`,
  (err) => {
    if (err) {
      console.error("Error creating table:", err);
    } else {
      console.log("Database initialized successfully!");
    }
    db.close();
  },
);
