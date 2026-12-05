-- 보관한 행사도 관리 권한자는 읽을 수 있게(보관 해제·과거 행사 보기)
create policy event_read_manager on public.frm_event for select using (public.can('forms.read', org_unit_id));
