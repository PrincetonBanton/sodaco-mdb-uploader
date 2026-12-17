<script setup>
import { computed, ref } from 'vue';
import { useMdbLoader } from '../composables/useMdbLoader.js';
import { useDrProcessor } from '../composables/useDrProcessor.js';
import { useSupabaseUpload } from '../composables/useSupabaseUpload.js';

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

const {
  filterMode,
  validRows,
  invalidRows,
  blankRows,
  filteredRows,
} = useDrProcessor(rawRows);

const {
  checking,
  uploading,
  uploadedCount,
  totalToUpload,
  statusMessage,
  errorMessage,
  checkExistingByFarm,
  uploadRows,
} = useSupabaseUpload();

const visibleRows = computed(() => filteredRows.value);
const existingFarms = ref([]);
const showReplacePrompt = ref(false);

async function handleUploadClick() {
  if (!validRows.value.length) return;
  existingFarms.value = [];
  showReplacePrompt.value = false;

  const found = await checkExistingByFarm(validRows.value);
  if (found === null) return; // error already shown

  if (found.length) {
    existingFarms.value = found;
    showReplacePrompt.value = true;
  } else {
    await uploadRows(validRows.value);
  }
}

async function confirmReplace() {
  const farmsToReplace = existingFarms.value.map((f) => f.dr_from);
  showReplacePrompt.value = false;
  existingFarms.value = [];
  await uploadRows(validRows.value, { replaceFarms: farmsToReplace });
}

function cancelReplace() {
  showReplacePrompt.value = false;
  existingFarms.value = [];
  statusMessage.value = 'Upload cancelled.';
}
</script>

<template>
  <section class="dashboard">
    <h2>Sodaco MDB Dashboard</h2>

    <div class="controls">
      <button type="button" :disabled="loading || checking || uploading" @click="pickAndLoadFile">
        {{ loading ? 'Loading...' : 'Select MDB File' }}
      </button>

      <select
        :disabled="loading || checking || uploading || !tables.length"
        :value="selectedTable"
        @change="loadTableRows($event.target.value)"
      >
        <option value="" disabled>Select a table</option>
        <option v-for="tbl in tables" :key="tbl" :value="tbl">
          {{ tbl }}
        </option>
      </select>

      <button
        v-if="rawRows.length"
        type="button"
        :disabled="checking || uploading || !validRows.length"
        @click="handleUploadClick"
      >
        {{
          checking
            ? 'Checking existing data...'
            : uploading
              ? `Uploading ${uploadedCount.toLocaleString()} / ${totalToUpload.toLocaleString()}...`
              : `Upload Valid (${validRows.length.toLocaleString()})`
        }}
      </button>
    </div>

    <div v-if="showReplacePrompt" class="confirm-box">
      <p><strong>Existing data found in Supabase for:</strong></p>
      <ul>
        <li v-for="farm in existingFarms" :key="farm.dr_from">
          <strong>{{ farm.dr_from }}</strong> —
          {{ farm.count.toLocaleString() }} rows
          ({{ farm.start_date }} to {{ farm.end_date }})
        </li>
      </ul>
      <p>Do you want to replace the existing data for these farm(s)?</p>
      <div class="controls">
        <button type="button" class="btn-danger" @click="confirmReplace">Yes, Replace</button>
        <button type="button" @click="cancelReplace">No, Cancel</button>
      </div>
    </div>

    <p v-if="filePath"><strong>File:</strong> {{ filePath }}</p>
    <p v-if="error" class="error"><strong>Error:</strong> {{ error }}</p>
    <p v-if="errorMessage" class="error"><strong>Upload Error:</strong> {{ errorMessage }}</p>
    <p v-if="statusMessage" class="success">{{ statusMessage }}</p>

    <template v-if="selectedTable">
      <p>
        <strong>Table:</strong> {{ selectedTable }} |
        <strong>Total:</strong> {{ rawRows.length.toLocaleString() }} |
        <strong>Valid:</strong> {{ validRows.length.toLocaleString() }} |
        <strong>Invalid:</strong> {{ invalidRows.length.toLocaleString() }} |
        <strong>Blank:</strong> {{ blankRows.length.toLocaleString() }}
      </p>

      <div class="controls">
        <button type="button" @click="filterMode = 'all'">
          All ({{ rawRows.length.toLocaleString() }})
        </button>
        <button type="button" @click="filterMode = 'valid'">
          Valid ({{ validRows.length.toLocaleString() }})
        </button>
        <button type="button" @click="filterMode = 'invalid'">
          Invalid / Blank ({{ (invalidRows.length + blankRows.length).toLocaleString() }})
        </button>
        <span>
          <strong>Showing:</strong> {{ visibleRows.length.toLocaleString() }} of
          {{ filteredRows.length.toLocaleString() }}
        </span>
      </div>

      <div v-if="visibleRows.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Status</th>
              <th>DRId</th>
              <th>DRDate</th>
              <th>DRFrom</th>
              <th>DRCustomer</th>
              <th>DRProduct</th>
              <th>DRClass</th>
              <th>DRPhase</th>
              <th>DRBlock</th>
              <th>Qty</th>
              <th>Weight</th>
              <th>Cost</th>
              <th>Amount</th>
              <th>CoShare</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in visibleRows"
              :key="row.rowNumber"
              :class="{ 'row-invalid': !row.isValid }"
            >
              <td>{{ row.rowNumber }}</td>
              <td>{{ row.isValid ? 'Valid' : row.errors.join(', ') }}</td>
              <td>{{ row.preview.dr_id }}</td>
              <td>{{ row.preview.dr_date }}</td>
              <td>{{ row.preview.dr_from }}</td>
              <td>{{ row.preview.dr_customer }}</td>
              <td>{{ row.preview.dr_product }}</td>
              <td>{{ row.preview.dr_class }}</td>
              <td>{{ row.preview.dr_phase }}</td>
              <td>{{ row.preview.dr_block }}</td>
              <td>{{ row.preview.dr_qty }}</td>
              <td>{{ row.preview.dr_weight }}</td>
              <td>{{ row.preview.dr_cost }}</td>
              <td>{{ row.preview.dr_amount }}</td>
              <td>{{ row.preview.dr_co_share }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard { display: flex; flex-direction: column; gap: 12px; }
.controls { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.error { color: #b91c1c; }
.success { color: #16a34a; }
.confirm-box { border: 1px solid #d97706; background: rgba(217, 119, 6, 0.12); padding: 12px; border-radius: 6px; }
.confirm-box ul { margin: 8px 0; padding-left: 20px; }
.btn-danger { background: #b91c1c; color: #fff; border: none; padding: 6px 12px; cursor: pointer; }
.table-wrap { overflow-x: auto; max-height: 60vh; border: 1px solid #374151; }
table { width: 100%; border-collapse: collapse; font-size: 12px; }
th, td { padding: 6px 8px; border-bottom: 1px solid #374151; text-align: left; white-space: nowrap; }
thead th { position: sticky; top: 0; background: #111827; }
.row-invalid { background: rgba(185, 28, 28, 0.25); }
</style>