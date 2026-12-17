import { computed, ref } from 'vue';

function toCleanNumber(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  const normalized = String(value).replace(/,/g, '').trim();
  if (normalized === '' || normalized === '-') return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function toIsoDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function useDrProcessor(rawRows) {
  const filterMode = ref('all'); // 'all' | 'valid' | 'invalid'

  const records = computed(() => {
    return (rawRows.value || []).map((raw, idx) => {
      const drIdRaw = raw.DRId;
      const drId =
        drIdRaw !== null && drIdRaw !== undefined && String(drIdRaw).trim() !== ''
          ? Number(drIdRaw)
          : NaN;

      const drDate = toIsoDate(raw.DRDate);
      const drFrom = String(raw.DRFrom ?? '').trim();
      const drCustomer = String(raw.DRCustomer ?? '').trim();
      const drProduct = String(raw.DRProduct ?? '').trim();
      const drClass = String(raw.DRClass ?? '').trim();
      const drPhase = String(raw.DRPhase ?? '').trim();
      const drBlock = String(raw.DRBlock ?? '').trim();

      const drQty = toCleanNumber(raw.DRQty);
      const drWeight = toCleanNumber(raw.DRWeight);
      const drCost = toCleanNumber(raw.DRCost);
      const drAmount = toCleanNumber(raw.DRAmount);
      const drCoShare = toCleanNumber(raw.DRCoShare);

      const isBlank =
        !Number.isFinite(drId) &&
        !drDate &&
        !drFrom &&
        !drCustomer &&
        !drProduct &&
        !drClass &&
        !drPhase &&
        !drBlock &&
        (Number.isNaN(drQty) || drQty === 0) &&
        (Number.isNaN(drWeight) || drWeight === 0) &&
        (Number.isNaN(drCost) || drCost === 0) &&
        (Number.isNaN(drAmount) || drAmount === 0) &&
        (Number.isNaN(drCoShare) || drCoShare === 0);

      const errors = [];

      if (isBlank) {
        errors.push('Blank row');
      } else {
        if (!Number.isFinite(drId) || !Number.isInteger(drId)) {
          errors.push('Invalid/missing DRId');
        }
        if (!drDate) errors.push('Invalid/missing DRDate');
        if (!drFrom) errors.push('Missing DRFrom');
        if (!drProduct) errors.push('Missing DRProduct');

        if (Number.isNaN(drQty)) errors.push('Invalid DRQty');
        if (Number.isNaN(drWeight)) errors.push('Invalid DRWeight');
        if (Number.isNaN(drCost)) errors.push('Invalid DRCost');
        if (Number.isNaN(drAmount)) errors.push('Invalid DRAmount');
        if (Number.isNaN(drCoShare)) errors.push('Invalid DRCoShare');
      }

      const isValid = errors.length === 0;

      const payload = isValid
        ? {
            dr_id: drId,
            dr_date: drDate,
            dr_from: drFrom,
            dr_customer: drCustomer || null,
            dr_product: drProduct,
            dr_class: drClass || null,
            dr_phase: drPhase || null,
            dr_block: drBlock || null,
            dr_qty: drQty,
            dr_weight: drWeight,
            dr_cost: drCost,
            dr_amount: drAmount,
            dr_co_share: drCoShare,
          }
        : null;

      return {
        rowNumber: idx + 1,
        isBlank,
        isValid,
        errors,
        preview: {
          dr_id: Number.isInteger(drId) ? drId : (drIdRaw ?? ''),
          dr_date: drDate || String(raw.DRDate ?? ''),
          dr_from: drFrom,
          dr_customer: drCustomer,
          dr_product: drProduct,
          dr_class: drClass,
          dr_phase: drPhase,
          dr_block: drBlock,
          dr_qty: drQty,
          dr_weight: drWeight,
          dr_cost: drCost,
          dr_amount: drAmount,
          dr_co_share: drCoShare,
        },
        payload,
      };
    });
  });

  const validRows = computed(() => records.value.filter((r) => r.isValid));
  const invalidRows = computed(() => records.value.filter((r) => !r.isValid && !r.isBlank));
  const blankRows = computed(() => records.value.filter((r) => r.isBlank));

  const filteredRows = computed(() => {
    if (filterMode.value === 'valid') return validRows.value;
    if (filterMode.value === 'invalid') return records.value.filter((r) => !r.isValid);
    return records.value;
  });

  return {
    filterMode,
    records,
    validRows,
    invalidRows,
    blankRows,
    filteredRows,
  };
}