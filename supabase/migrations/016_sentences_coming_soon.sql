-- ============================================================================
-- Migration 016: Sentences wait for the team's own videos
-- Purpose: "Kosakata interaksi harian" and "Ekspresi & umpan balik visual" show "Segera hadir" again, because their
--          lessons (migration 014) still play somebody else's videos from YouTube.
-- Nothing is deleted. To open a lesson later: give its cards the team's videos, then set is_coming_soon to false.
-- Safe to run more than once: a lesson without YouTube videos is left alone. Touches no learner data.
-- After changing this file: npx vitest run -u
-- ============================================================================
update public.lessons l
set is_coming_soon = true
from public.modules m
join public.courses c on c.id = m.course_id
where m.id = l.module_id
  and c.slug in ('kosakata-interaksi-harian', 'ekspresi-dan-umpan-balik')
  and not l.is_coming_soon
  and exists (
    select 1 from public.learning_cards k
    where k.lesson_id = l.id and k.video_url like 'https://www.youtube-nocookie.com/%'
  );
