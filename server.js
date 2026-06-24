const express = require("express");
const path = require("path");
const { v4: uuid } = require("uuid");
const crypto = require("./crypto-utils");
const db = require("./db-utils");

const app = express();

// Set up templating engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "static")));

/**
 * GET / - Display the form to create a new secret note
 */
app.get("/", (req, res) => {
  res.render("index");
});

/**
 * POST / - Create a new secret note
 * Accepts form data with 'message' and optional 'salt' fields
 */
app.post("/", async (req, res) => {
  const { message, salt } = req.body;

  // Validate message
  if (!message || message.trim() === "") {
    return res.render("display_error", { error: "Message cannot be empty." });
  }

  // Generate or derive encryption key
  let key;
  if (!salt || salt.trim() === "") {
    // Generate a random key if no salt is provided
    key = crypto.generateKey();
  } else {
    // Derive key from the provided salt
    key = crypto.deriveKey(salt);
  }

  // Encrypt the message
  const encryptedMessage = crypto.encryptMessage(message, key);

  // Save to database and get note ID
  const noteId = uuid();

  try {
    await db.saveNote(noteId, encryptedMessage, key);

    // Generate the full URL for the note
    const protocol = req.protocol;
    const host = req.get("host");
    const link = `${protocol}://${host}/note/${noteId}`;

    // Render the link page
    res.render("note_link", { link });
  } catch (error) {
    console.error("Error saving note:", error);
    res.render("display_error", { error: "Failed to save the note." });
  }
});

/**
 * GET /note/:noteId - Retrieve and display a secret note
 * Automatically deletes the note after display (self-destruct)
 */
app.get("/note/:noteId", async (req, res) => {
  const { noteId } = req.params;

  try {
    // Retrieve the note from database
    const row = await db.getNote(noteId);

    if (!row) {
      return res.render("display_error", {
        error: "Note not found or already read and destroyed.",
      });
    }

    // Decrypt the message
    const message = crypto.decryptMessage(row.message, row.salt);

    if (!message) {
      return res.render("display_error", {
        error: "Salt incorrect or message corrupted.",
      });
    }

    // Delete the note from database (self-destruct)
    await db.deleteNote(noteId);

    // Display the decrypted message
    res.render("display_note", { message });
  } catch (error) {
    console.error("Error retrieving note:", error);
    res.render("display_error", {
      error: "An error occurred while retrieving the note.",
    });
  }
});

/**
 * Handle 404 - Not Found
 */
app.use((req, res) => {
  res.status(404).render("display_error", {
    error: "Page not found.",
  });
});

/**
 * Start the server
 */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Secret Note app is running on http://localhost:${PORT}`);
});
