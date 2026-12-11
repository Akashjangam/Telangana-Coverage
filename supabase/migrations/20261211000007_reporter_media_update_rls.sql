-- Phase 4 Migration 000007: Allow active reporters to associate their uploaded media with their articles

CREATE POLICY "Active reporters can update own media"
  ON public.media FOR UPDATE
  USING (
    public.is_active_reporter()
    AND uploader_id = auth.uid()
  )
  WITH CHECK (
    public.is_active_reporter()
    AND uploader_id = auth.uid()
  );
