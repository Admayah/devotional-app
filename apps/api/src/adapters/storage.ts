import { promises as fs } from "fs";
import path from "path";
import os from "os";

export interface StorageAdapter {
  upload(key: string, body: Buffer, contentType: string): Promise<string>;
  getUrl(key: string): string;
  delete(key: string): Promise<void>;
}

export class FakeStorageAdapter implements StorageAdapter {
  private dir: string;

  constructor() {
    this.dir = path.join(os.tmpdir(), "devotional-fake-storage");
  }

  async upload(key: string, body: Buffer): Promise<string> {
    const filePath = path.join(this.dir, key.replace(/\//g, "_"));
    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(filePath, body);
    console.log(`[FAKE STORAGE] Stored: ${key}`);
    return this.getUrl(key);
  }

  getUrl(key: string): string {
    return `http://localhost:9000/devotional/${key}`;
  }

  async delete(key: string): Promise<void> {
    console.log(`[FAKE STORAGE] Deleted: ${key}`);
  }
}

export function createStorageAdapter(): StorageAdapter {
  return new FakeStorageAdapter();
}
