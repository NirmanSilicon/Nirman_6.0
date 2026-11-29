-- PAUSEPAY backend — 06: grants
-- RLS policies decide WHICH rows a role can touch; these GRANTs decide which
-- operations are even on the table for that role in the first place. Both
-- layers are required — without the grants below, RLS policies never get
-- evaluated because Postgres blocks the command before it gets that far.

grant usage on schema public to authenticated;

grant select, insert, update on public.profiles                     to authenticated;
grant select, insert, update, delete on public.family_connections   to authenticated;
grant select, insert on public.payment_analyses                     to authenticated;
grant select, insert, update on public.payment_approval_requests    to authenticated;
grant select, insert on public.scam_reports                         to authenticated;
grant select, insert, update, delete on public.trusted_contacts     to authenticated;

grant execute on function public.analyze_payment_hybrid_v1(text, text, numeric, text) to authenticated;
grant execute on function public.check_scam_identifier(text, text)                    to authenticated;
grant execute on function public.report_scam(text, text, text)                        to authenticated;
grant execute on function public.respond_to_payment_request(uuid, text)               to authenticated;
grant execute on function public.mask_upi_vpa(text)                                   to authenticated;
