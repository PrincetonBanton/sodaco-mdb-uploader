import { ref, shallowRef } from 'vue';

export function useMdbLoader() {
  const filePath = ref('');
  const tables = ref([]);
  const selectedTable = ref('');
  const rawRows = shallowRef([]);
  const loading = ref(false);
  const error = ref('');

  async function pickAndLoadFile() {
    error.value = '';
    const chosen = await window.mdbBridge.selectFile();
    if (!chosen) return;

    filePath.value = chosen;
    loading.value = true;
    try {
      const tableList = await window.mdbBridge.getTables(chosen);
      tables.value = tableList;

      const defaultTable =
        tableList.find((t) => t.toLowerCase() === 'drdetails') || tableList[0] || '';
      selectedTable.value = defaultTable;

      if (defaultTable) {
        await loadTableRows(defaultTable);
      } else {
        rawRows.value = [];
      }
    } catch (err) {
      error.value = err?.message || 'Failed to read MDB file.';
    } finally {
      loading.value = false;
    }
  }

  async function loadTableRows(tableName) {
    if (!filePath.value || !tableName) return;
    selectedTable.value = tableName;
    loading.value = true;
    error.value = '';
    try {
      const rows = await window.mdbBridge.readTable(filePath.value, tableName);
      rawRows.value = rows;
    } catch (err) {
      error.value = err?.message || `Failed to read table "${tableName}".`;
      rawRows.value = [];
    } finally {
      loading.value = false;
    }
  }

  return {
    filePath,
    tables,
    selectedTable,
    rawRows,
    loading,
    error,
    pickAndLoadFile,
    loadTableRows,
  };
}