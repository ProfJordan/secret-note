const crypto = require('crypto');
const nacl = require('tweetnacl');
const { encodeBase64, decodeBase64 } = require('tweetnacl-util');

/**
 * Derive a key from a password using PBKDF2.
 * Uses a constant salt for consistency across the application.
 * 
 * @param {string} password - The password to derive a key from
 * @returns {string} Base64-encoded derived key
 */
function deriveKey(password) {
  const passwordBuffer = Buffer.from(password, 'utf-8');
  const salt = Buffer.from('some_constant_salt'); // Should be securely stored in production
  
  const key = crypto.pbkdf2Sync(
    passwordBuffer,
    salt,
    100000, // Number of iterations
    32, // Key length
    'sha256'
  );
  
  return key.toString('base64');
}

/**
 * Generate a random encryption key for Fernet-like encryption.
 * 
 * @returns {string} Base64-encoded random key
 */
function generateKey() {
  // NaCl secretbox uses 32-byte keys
  const key = nacl.randomBytes(32);
  return encodeBase64(key);
}

/**
 * Encrypt a message using NaCl's secret box.
 * 
 * @param {string} message - The plaintext message to encrypt
 * @param {string} keyBase64 - Base64-encoded encryption key
 * @returns {string} Base64-encoded encrypted message with nonce
 */
function encryptMessage(message, keyBase64) {
  const messageBuffer = Buffer.from(message, 'utf-8');
  const key = decodeBase64(keyBase64);
  
  // Generate a random nonce for this message
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  
  // Encrypt the message
  const box = nacl.secretbox(messageBuffer, nonce, key);
  
  // Combine nonce and box for transmission
  // Format: nonce (24 bytes) + box (variable)
  const encrypted = Buffer.concat([
    Buffer.from(nonce),
    Buffer.from(box)
  ]);
  
  return encrypted.toString('base64');
}

/**
 * Decrypt a message using NaCl's secret box.
 * 
 * @param {string} encryptedBase64 - Base64-encoded encrypted message (nonce + box)
 * @param {string} keyBase64 - Base64-encoded encryption key
 * @returns {string|null} Decrypted message or null if decryption fails
 */
function decryptMessage(encryptedBase64, keyBase64) {
  try {
    const encryptedBuffer = Buffer.from(encryptedBase64, 'base64');
    const key = decodeBase64(keyBase64);
    
    // Extract nonce and box
    const nonceLength = nacl.secretbox.nonceLength;
    const nonce = encryptedBuffer.slice(0, nonceLength);
    const box = encryptedBuffer.slice(nonceLength);
    
    // Decrypt the message
    const decrypted = nacl.secretbox.open(box, nonce, key);
    
    if (!decrypted) {
      return null;
    }
    
    return Buffer.from(decrypted).toString('utf-8');
  } catch (error) {
    return null;
  }
}

module.exports = {
  deriveKey,
  generateKey,
  encryptMessage,
  decryptMessage
};
