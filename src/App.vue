<script setup>
import { useMdbLoader } from './composables/useMdbLoader.js';

const {
  filePath,
  tables,
  selectedTable,
  rawRows,
  loading,
  error,
  pickAndLoadFile,
  loadTableRows,
} = useMdbLoader();
</script>

<template>
  <main style="padding: 20px; font-family: sans-serif;">
    <h2>Sodaco MDB Table Loader (Phase 2)</h2>

    <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 16px;">
      <button type="button" :disabled="loading" @click="pickAndLoadFile">
        {{ loading ? 'Loading...' : 'Select MDB File' }}
      </button>

      <select
        :disabled="loading || !tables.length"
        :value="selectedTable"
        @change="loadTableRows($event.target.value)"
      >
        <option value="" disabled>Select a table</option>
        <option v-for="tbl in tables" :key="tbl" :value="tbl">
          {{ tbl }}
        </option>
      </select>
    </div>

    <p v-if="filePath"><strong>File:</strong> {{ filePath }}</p>
    <p v-if="error" style="color: #b91c1c;"><strong>Error:</strong> {{ error }}</p>
    <p v-if="selectedTable">
      <strong>Table:</strong> {{ selectedTable }} | <strong>Rows:</strong> {{ rawRows.length }}
    </p>
  </main>
</template>