# LINKNEST Supabase setup

This branch adds real Supabase-backed authentication, identity document submission/review, and community creation. Existing demo resources, requests, messages, and other prototype state are intentionally preserved; they are still held in the existing React Context store and are not migrated by this change.

## 1. Create a Supabase project

1. Create a project at https://supabase.com/dashboard.
2. Open **Project Settings → API** (or API Keys in the updated dashboard).
3. Copy the Project URL and the publishable/anon key.
4. In the project root, copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Add the same two variables in **Vercel → Project → Settings → Environment Variables** for Production, Preview, and Development. Redeploy after saving.

Never put a `service_role` or secret key in a `NEXT_PUBLIC_` variable or browser code. This implementation uses the publishable/anon key plus the signed-in user's access token and relies on database/storage RLS.

## 2. Create the database and private storage bucket

1. Open **Supabase → SQL Editor → New query**.
2. Paste and run the complete file `supabase/migrations/202611290001_linknest_identity_communities.sql`.
3. Confirm the `identity_documents` and `communities` tables exist in Table Editor.
4. Confirm the `identity-documents` bucket exists in Storage and is marked **Private**.

The SQL enables RLS. Users can submit and read only their own identity records. Platform admins can review documents only when their trusted `app_metadata.role` claim is `admin`. The storage bucket is private and the upload path is scoped to the authenticated user's UUID.

## 3. Create the first platform administrator

Do not grant admin rights through user-editable metadata. In Supabase Dashboard, open **Authentication → Users**, select the account that should administer LINKNEST, and set its **App Metadata** to include:

```json
{"role":"admin"}
```

Use the dashboard's trusted admin controls or the Supabase Auth Admin API. Never expose a service-role key in the app. Sign out and sign in again after changing app metadata so the JWT contains the updated role claim.

## 4. Authentication settings

In **Authentication → URL Configuration**, set the Site URL to your deployed Vercel domain (for example, `https://v0-linknest.vercel.app`) and add the relevant Vercel preview URLs to Redirect URLs if you use previews. Configure email confirmation according to your needs. If confirmation is enabled, new users must confirm their email before signing in.

## 5. Test checklist

- Sign up with a test account and confirm it in email if confirmation is enabled.
- Log in and log out; confirm invalid passwords are rejected.
- Create a community; verify a row appears in `public.communities` and the creator appears as its owner in `public.community_members`.
- Submit a PDF/JPG/PNG under 5 MB; verify the row appears as `pending` and the file is inside the private bucket under the user's UUID folder.
- Sign in as a normal user and confirm they cannot read another user's identity row or file.
- Sign in as the trusted platform admin and review a submission; confirm status changes to `verified` or `rejected` and a rejection requires a reason.
- Try a file over 5 MB or a non-allowed file type; the upload should be rejected.

## Important product/security boundary

Document upload plus manual admin review is not government identity verification. LINKNEST does not validate an ID against an issuing authority, perform liveness checks, or guarantee that a document is genuine. Add a vetted KYC provider only if formal identity proofing is required. Keep access to identity documents limited, define a retention/deletion policy, and obtain clear user consent before collecting sensitive documents.

## Existing prototype data

The original app uses seeded data and React Context for resources, requests, exchanges, notifications, messages, credits, and much of the profile UI. This change does not silently replace those flows or claim they are database-backed. A separate migration is needed to move those modules to Supabase tables and realtime subscriptions.
