import fs from 'node:fs/promises';
import MDBReader from 'mdb-reader';

export async function getMdbTables(filePath) {
  const buffer = await fs.readFile(filePath);
  const reader = new MDBReader(buffer);
  return reader.getTableNames();
}

export async function readMdbTable(filePath, tableName) {
  const buffer = await fs.readFile(filePath);
  const reader = new MDBReader(buffer);
  const table = reader.getTable(tableName);
  return table.getData();
}