import { ref } from 'vue';
import { supabase } from '../lib/supabase.js';

export function useSupabaseUpload() {
  const checking = ref(false);
  const uploading = ref(false);
  const uploadedCount = ref(0);
  const totalToUpload = ref(0);
  const statusMessage = ref('');
  const errorMessage = ref('');

  async function checkExistingByFarm(validItems) {
    if (!supabase) {
      throw new Error(
        'Supabase client is not initialized. Check .env in project root and restart npm run dev.'
      );
    }

    const farms = [
      ...new Set(
        (validItems || [])
          .map((item) => item.payload?.dr_from)
          .filter(Boolean)
      ),
    ];

    if (!farms.length) return [];

    checking.value = true;
    errorMessage.value = '';
    statusMessage.value = '';

    try {
      const results = [];

      for (const farm of farms) {
        const { count, error: countErr } = await supabase
          .from('marketing_dr_sales')
          .select('*', { count: 'exact', head: true })
          .eq('dr_from', farm);

        if (countErr) throw new Error(`Check failed for ${farm}: ${countErr.message}`);
        if (!count || count === 0) continue;

        const { data: minRow, error: minErr } = await supabase
          .from('marketing_dr_sales')
          .select('dr_date')
          .eq('dr_from', farm)
          .order('dr_date', { ascending: true })
          .limit(1)
          .single();

        if (minErr) throw new Error(`Min date check failed for ${farm}: ${minErr.message}`);

        const { data: maxRow, error: maxErr } = await supabase
          .from('marketing_dr_sales')
          .select('dr_date')
          .eq('dr_from', farm)
          .order('dr_date', { ascending: false })
          .limit(1)
          .single();

        if (maxErr) throw new Error(`Max date check failed for ${farm}: ${maxErr.message}`);

        results.push({
          dr_from: farm,
          count,
          start_date: minRow?.dr_date ?? '',
          end_date: maxRow?.dr_date ?? '',
        });
      }

      return results;
    } catch (err) {
      errorMessage.value = err?.message || 'Failed to check existing farm data.';
      return null;
    } finally {
      checking.value = false;
    }
  }

  async function uploadRows(validItems, { replaceFarms = [], batchSize = 500 } = {}) {
    const payloads = (validItems || []).map((item) => item.payload).filter(Boolean);
    if (!payloads.length) return;

    uploading.value = true;
    uploadedCount.value = 0;
    totalToUpload.value = payloads.length;
    statusMessage.value = '';
    errorMessage.value = '';

    try {
      if (!supabase) {
        throw new Error(
          'Supabase client is not initialized. Check .env in project root and restart npm run dev.'
        );
      }

      if (replaceFarms.length) {
        statusMessage.value = `Replacing existing data for: ${replaceFarms.join(', ')}...`;
        const { error: deleteErr } = await supabase
          .from('marketing_dr_sales')
          .delete()
          .in('dr_from', replaceFarms);

        if (deleteErr) {
          throw new Error(`Delete failed: ${deleteErr.message}`);
        }
      }

      for (let i = 0; i < payloads.length; i += batchSize) {
        const batch = payloads.slice(i, i + batchSize);
        const { error } = await supabase
          .from('marketing_dr_sales')
          .insert(batch);

        if (error) {
          throw new Error(`Batch ${Math.floor(i / batchSize) + 1} failed: ${error.message}`);
        }

        uploadedCount.value = Math.min(i + batch.length, payloads.length);
      }

      const action = replaceFarms.length ? 'Replaced and uploaded' : 'Uploaded';
      statusMessage.value = `${action} ${payloads.length.toLocaleString()} valid rows to marketing_dr_sales.`;
    } catch (err) {
      errorMessage.value = err?.message || 'Upload failed.';
    } finally {
      uploading.value = false;
    }
  }

  return {
    checking,
    uploading,
    uploadedCount,
    totalToUpload,
    statusMessage,
    errorMessage,
    checkExistingByFarm,
    uploadRows,
  };
}