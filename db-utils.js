const sqlite3 = require("sqlite3").verbose();
const path = require("path");

// Initialize database connection
const db = new sqlite3.Database(path.join(__dirname, "secret.db"));

/**
 * Get a note from the database by ID.
 *
 * @param {string} noteId - The unique ID of the note
 * @returns {Promise<Object|null>} Object with message and salt, or null if not found
 */
function getNote(noteId) {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT message, salt FROM notes WHERE id = ?",
      [noteId],
      (err, row) => {
        if (err) reject(err);
        else resolve(row || null);
      },
    );
  });
}

/**
 * Save an encrypted message to the database.
 *
 * @param {string} noteId - The unique ID for the note
 * @param {string} encryptedMessage - The encrypted message
 * @param {string} salt - The encryption key/salt
 * @returns {Promise<void>}
 */
function saveNote(noteId, encryptedMessage, salt) {
  return new Promise((resolve, reject) => {
    db.run(
      "INSERT INTO notes (id, message, salt) VALUES (?, ?, ?)",
      [noteId, encryptedMessage, salt],
      (err) => {
        if (err) reject(err);
        else resolve();
      },
    );
  });
}

/**
 * Delete a note from the database by ID.
 *
 * @param {string} noteId - The unique ID of the note to delete
 * @returns {Promise<void>}
 */
function deleteNote(noteId) {
  return new Promise((resolve, reject) => {
    db.run("DELETE FROM notes WHERE id = ?", [noteId], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

/**
 * Close the database connection.
 */
function closeDatabase() {
  db.close();
}

module.exports = {
  db,
  getNote,
  saveNote,
  deleteNote,
  closeDatabase,
};
