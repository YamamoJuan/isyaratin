-- ============================================================================
-- Migration 012: Camera exam for the numbers
-- Purpose: Opens the practical exam whose signs the app can check: exactly the numbers 1 to 5.
--          Other exams stay 'pending', because nothing can check their signs.
-- Safe to run more than once. Touches no learner data. Instructions an admin changed stay.
-- After changing this file: npx vitest run -u
-- ============================================================================
update public.practical_assessments a
set integration_status = 'ready',
    instructions = case
      when a.instructions = '["Duduk di tempat terang dengan latar polos.", "Pastikan wajah dan kedua tangan terlihat.", "Peragakan setiap isyarat yang diminta, satu per satu."]'::jsonb
      then '["Duduk di tempat terang dengan latar polos.", "Pakai satu tangan dan pastikan semua jarinya terlihat. Wajah tidak perlu terlihat.", "Tahan setiap angka sebentar. Angka berikutnya muncul sendiri."]'::jsonb
      else a.instructions
    end
where (select array_agg(t ->> 'label' order by t ->> 'label') from jsonb_array_elements(a.tasks) t)
  = array['ANGKA_1', 'ANGKA_2', 'ANGKA_3', 'ANGKA_4', 'ANGKA_5'];
