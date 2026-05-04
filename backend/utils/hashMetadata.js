const CryptoJS = require('crypto-js');

/**
 * TEACHING POINT: Searchable Encryption
 * 
 * Problem: We need to search through encrypted records by keyword
 * BUT we can't store plaintext keywords (that defeats encryption)
 * 
 * Solution: Store SHA-256 hashes of keywords
 * - "diabetes" → "sha256(diabetes)" → "b94f6f125c......"
 * - When user searches "diabetes", we hash the query and compare hashes
 * - Server never sees the actual keyword, only the hash
 * - SHA-256 is deterministic: same input ALWAYS gives same hash
 * 
 * Limitation: Vulnerable to rainbow table attacks on common medical terms
 * Advanced solution: Add a salt before hashing (HMAC-SHA256)
 */

const HASH_SALT = process.env.METADATA_HASH_SALT || 'meditrack_salt_2024';

/**
 * Hash a keyword for secure storage/search
 * Using HMAC-SHA256 for better security than plain SHA-256
 */
const hashKeyword = (keyword) => {
  const normalized = keyword.toLowerCase().trim();
  // HMAC adds a secret to the hash, preventing rainbow table attacks
  return CryptoJS.HmacSHA256(normalized, HASH_SALT).toString();
};

/**
 * Hash multiple keywords from a record
 */
const hashKeywords = (keywords) => {
  if (!Array.isArray(keywords)) return [];
  return keywords
    .filter(k => k && k.trim().length > 0)
    .map(hashKeyword);
};

/**
 * Search: hash the search query and look for matching hashes
 */
const hashSearchQuery = (query) => {
  // Split query into individual keywords
  const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 1);
  return keywords.map(hashKeyword);
};

module.exports = { hashKeyword, hashKeywords, hashSearchQuery };