const CryptoJS = require('crypto-js');
const { v4: uuidv4 } = require('uuid');

/**
 * TEACHING POINT: How AES-256 works in our system
 * 
 * Problem: We can't use one master key for all files because:
 * - If key leaks, ALL files are compromised
 * - We can't revoke access per-doctor
 * 
 * Solution: Per-File Key Architecture
 * 1. Generate a UNIQUE random AES key for EACH file (fileKey)
 * 2. Encrypt the file with fileKey
 * 3. Encrypt the fileKey itself with our master key
 * 4. Store encrypted file + encrypted key in DB
 * 
 * To decrypt:
 * 1. Decrypt the stored key using master key → get fileKey
 * 2. Use fileKey to decrypt the file
 * 
 * This is called "Key Wrapping" — industry standard
 */

const MASTER_KEY = process.env.AES_SECRET_KEY; // 32 chars = 256 bits

/**
 * Encrypts file data using AES-256
 * @param {string} fileData - File content as base64 string or text
 * @returns {{ encryptedData: string, encryptedKey: string }}
 */
const encryptFile = (fileData) => {
  // Step 1: Generate a unique key for this specific file
  const fileKey = uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, ''); // 64 hex chars
  
  // Step 2: Encrypt the actual file data with the file-specific key
  const encryptedData = CryptoJS.AES.encrypt(fileData, fileKey).toString();
  
  // Step 3: Encrypt the file key with our master key (key wrapping)
  const encryptedKey = CryptoJS.AES.encrypt(fileKey, MASTER_KEY).toString();
  
  return {
    encryptedData,
    encryptedKey
  };
};

/**
 * Decrypts file data
 * @param {string} encryptedData - The encrypted file content
 * @param {string} encryptedKey - The encrypted file key
 * @returns {string} Decrypted file data
 */
const decryptFile = (encryptedData, encryptedKey) => {
  // Step 1: Decrypt the file key using master key
  const fileKeyBytes = CryptoJS.AES.decrypt(encryptedKey, MASTER_KEY);
  const fileKey = fileKeyBytes.toString(CryptoJS.enc.Utf8);
  
  if (!fileKey) {
    throw new Error('Failed to decrypt file key — invalid master key');
  }
  
  // Step 2: Use the file key to decrypt the actual data
  const decryptedBytes = CryptoJS.AES.decrypt(encryptedData, fileKey);
  const decryptedData = decryptedBytes.toString(CryptoJS.enc.Utf8);
  
  if (!decryptedData) {
    throw new Error('Failed to decrypt file data');
  }
  
  return decryptedData;
};

module.exports = { encryptFile, decryptFile };