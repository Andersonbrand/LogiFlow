-- ═══════════════════════════════════════════════════════════════════════════
-- Ativa o RLS em ai_suggestions_dismissed (era a única tabela sem proteção).
-- Comportamento mantido: quem usa o dashboard (admin/operador) continua vendo as sugestões
-- dispensadas por todos e dispensando/restaurando as SUAS. Motoristas e acessos sem login ficam
-- sem acesso. Rode no SQL Editor do Supabase.
-- ═══════════════════════════════════════════════════════════════════════════
DROP POLICY IF EXISTS "ai_sugg_dismissed_select" ON public.ai_suggestions_dismissed;
DROP POLICY IF EXISTS "ai_sugg_dismissed_insert" ON public.ai_suggestions_dismissed;
DROP POLICY IF EXISTS "ai_sugg_dismissed_update" ON public.ai_suggestions_dismissed;
DROP POLICY IF EXISTS "ai_sugg_dismissed_delete" ON public.ai_suggestions_dismissed;

CREATE POLICY "ai_sugg_dismissed_select" ON public.ai_suggestions_dismissed FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role IN ('admin','master','staff','operador')));

CREATE POLICY "ai_sugg_dismissed_insert" ON public.ai_suggestions_dismissed FOR INSERT TO authenticated
    WITH CHECK (dismissed_by = auth.uid()
        AND EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role IN ('admin','master','staff','operador')));

CREATE POLICY "ai_sugg_dismissed_update" ON public.ai_suggestions_dismissed FOR UPDATE TO authenticated
    USING (dismissed_by = auth.uid()) WITH CHECK (dismissed_by = auth.uid());

CREATE POLICY "ai_sugg_dismissed_delete" ON public.ai_suggestions_dismissed FOR DELETE TO authenticated
    USING (dismissed_by = auth.uid());

ALTER TABLE public.ai_suggestions_dismissed ENABLE ROW LEVEL SECURITY;
-- Para desfazer: ALTER TABLE public.ai_suggestions_dismissed DISABLE ROW LEVEL SECURITY;
