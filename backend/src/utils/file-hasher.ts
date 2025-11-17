import crypto from 'crypto';
import fs from 'fs';

/**
 * Generates SHA256 hash for file content
 * @param filepath - Path to the file
 * @returns Promise resolving to hex hash string
 */
export async function hashFile(filepath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filepath);

    stream.on('data', (data) => {
      hash.update(data);
    });

    stream.on('end', () => {
      resolve(hash.digest('hex'));
    });

    stream.on('error', (error) => {
      reject(error);
    });
  });
}

/**
 * Generates SHA256 hash for string content
 * @param content - String content to hash
 * @returns Hex hash string
 */
export function hashString(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}
