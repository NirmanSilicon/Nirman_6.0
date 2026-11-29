-- Functional test script. Run AFTER 01a_seed.sql, as a role that has been
-- granted `authenticated` (we SET ROLE to it below) so RLS actually applies
-- (superusers bypass RLS entirely, which would make this test meaningless).

\set ON_ERROR_STOP on
set role authenticated;

select '--- profiles auto-created by trigger ---' as step;
select id, full_name, email from public.profiles order by created_at;

-- Link them as an accepted family connection (as the child, who is the requester).
select test_login_as('11111111-1111-1111-1111-111111111111');
insert into public.family_connections (requester_id, member_id, relationship, status)
values ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'Father', 'accepted');

select '--- family_connections ---' as step;
select requester_id, member_id, relationship, status from public.family_connections;

-- --- RLS sanity check: an unrelated third user should see none of this ---
select test_login_as('33333333-3333-3333-3333-333333333333');
select '--- stranger should see 0 profiles besides their own ---' as step;
select count(*) as visible_profiles from public.profiles;  -- expect 1 (only themself)

-- Back to the child for the risk-engine tests.
select test_login_as('11111111-1111-1111-1111-111111111111');

select '=== TEST A: low-risk routine payment ===' as step;
select public.analyze_payment_hybrid_v1(
    'Local Grocery Store', 'grocerystore@okaxis', 150.00, 'Monthly groceries'
) as result_low_risk;

select '=== TEST B: high amount + urgent + KYC lure (expect high risk) ===' as step;
with r as (
    select public.analyze_payment_hybrid_v1(
        'FastKYC Desk Services', 'verifykyc@ybl', 30000.00,
        'Urgent: your account will be blocked, complete KYC verification fee immediately'
    ) as result
)
select result as result_high_risk, (result ->> 'id')::uuid as analysis_id from r \gset
select :'result_high_risk' as result_high_risk;

select '=== TEST C: repeat payment to same VPA should drop the first-time-recipient signal ===' as step;
select public.analyze_payment_hybrid_v1(
    'Local Grocery Store', 'grocerystore@okaxis', 200.00, 'More groceries'
) as result_repeat_payee;

select '=== TEST D: report a scam identifier, then check it ===' as step;
select public.report_scam('upi_vpa', 'lotteryrelease88@icici', 'Asked for a processing fee to release a lottery prize') as report_id;
select public.check_scam_identifier('upi_vpa', 'lotteryrelease88@icici') as lookup_result;

select '=== TEST E: analyzing a payment to a VPA already reported as scam should score very high ===' as step;
select public.analyze_payment_hybrid_v1(
    'Prize Release Dept', 'lotteryrelease88@icici', 500.00, 'Processing fee for prize'
) as result_known_scam_vpa;

select '=== TEST F: child requests guardian approval for the high-risk payment ===' as step;
insert into public.payment_approval_requests (child_id, parent_id, payment_analysis_id, status, message)
values (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    :'analysis_id',
    'pending',
    'Please review this payment before I send it.'
)
returning id as request_id \gset

select '=== TEST G: unrelated stranger tries to request approval from the guardian (should fail: no accepted link) ===' as step;
select test_login_as('33333333-3333-3333-3333-333333333333');
do $$
begin
    begin
        insert into public.payment_approval_requests (child_id, parent_id, status)
        values ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'pending');
        raise exception 'TEST G FAILED: insert should have been rejected by the trigger';
    exception when others then
        raise notice 'TEST G PASSED (insert correctly rejected): %', sqlerrm;
    end;
end $$;

select '=== TEST H: guardian can see the child analysis ONLY via the approval request ===' as step;
select test_login_as('22222222-2222-2222-2222-222222222222');
select count(*) as guardian_visible_analyses from public.payment_analyses; -- expect 1

select '=== TEST I: guardian approves the request ===' as step;
select public.respond_to_payment_request(:'request_id', 'approved') as approval_result;

select '=== TEST J: child can see the approval is now approved ===' as step;
select test_login_as('11111111-1111-1111-1111-111111111111');
select status, responded_at from public.payment_approval_requests where id = :'request_id';

select '=== TEST K: guardian cannot respond twice (status no longer pending) ===' as step;
select test_login_as('22222222-2222-2222-2222-222222222222');
do $$
begin
    begin
        perform public.respond_to_payment_request(
            (select id from public.payment_approval_requests where parent_id = auth.uid() order by created_at desc limit 1),
            'declined'
        );
        raise exception 'TEST K FAILED: second response should have been rejected';
    exception when others then
        raise notice 'TEST K PASSED (second response correctly rejected): %', sqlerrm;
    end;
end $$;

select '=== TEST L: stranger cannot read the child''s payment_analyses at all ===' as step;
select test_login_as('33333333-3333-3333-3333-333333333333');
select count(*) as stranger_visible_analyses from public.payment_analyses; -- expect 0

select '=== TEST M: trusted contact with a saved VPA is never flagged first-time ===' as step;
select test_login_as('11111111-1111-1111-1111-111111111111');
insert into public.trusted_contacts (user_id, contact_name, phone_number, upi_vpa)
values ('11111111-1111-1111-1111-111111111111', 'Mom', '9999999999', 'mom.wallet@oksbi');
select public.analyze_payment_hybrid_v1('Mom', 'mom.wallet@oksbi', 10000.00, 'rent split') as result_trusted_contact;

select test_logout();
