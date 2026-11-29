# Internet deployment and Android connection

Status (9 November 2026): **deployed and verified** at https://uqual.80-225-245-31.sslip.io. Always Free ARM and trial E4 creation failed for capacity; the user approved E5 (1 OCPU/6 GB RAM/50 GB boot disk), displayed estimate $46.11/month against trial credits. The account remains Free Trial; no paid upgrade was made. A systemd shutdown timer is installed and verified for **7 December 2026, 00:00 UTC / 05:30 IST**, before the subscription's displayed 8 December renewal date. This is a fixed-date safeguard, not a live credit-balance monitor. Oracle's non-upgraded trial policy remains the protection against automatic paid continuation if credits expire earlier. Stopping compute does not itself erase disks or make paid storage free; do not upgrade the account without reviewing retained resources.

The signed ARM64 preview APK is `artifacts/mobile-v0.3/UQUAL-0.3.0-cloud-arm64-preview.apk` (40,596,752 bytes), SHA-256 `d84865db2060685ce2df257a3af1f573456b402f1ce7fdc1370491650dc9733e`. Its hosted origin is embedded, `usesCleartextTraffic=false`, signature verified. Native installation/physical-phone operation of this new cloud build remains unverified; no Android device was attached. The public API passed real signup, logout/login, queued scoring of the generated sample (45.49/100), 271-row ledger access, original source download, history and cross-account isolation. Test accounts/uploads were erased.

Public ports are TCP 80/443. SSH/22 is restricted to the deployment owner's current /32 address in the cloud and host firewalls. That source may change with the owner's network. API/worker port 8000 and SQLite are not published. Private deployment state, SSH key and known-host verification are kept under ignored `data/private/cloud`. The VM has a fresh vault: prior local bank statements and accounts were excluded from the deployment archive. TLS is provided by Caddy/Let's Encrypt; the free sslip.io hostname depends on the assigned public IP and external DNS service.

## Free services checked (9 November 2026)

| Provider | Current free offering / restriction | Fit for this version |
| --- | --- | --- |
| Oracle Cloud Always Free | Ampere A1: 1,500 OCPU-hours and 9,000 GB-hours monthly, equivalent to 2 OCPUs/12 GB; 200 GB combined boot/block storage in home region. Idle VMs may be reclaimed; capacity is not guaranteed. | Recommended for a limited pilot: API, Python model, worker and persistent database on one VM. Account verification required. |
| Render Free | Free web compute; no persistent disk. Free PostgreSQL expires after 30 days. Provider explicitly discourages production use. | Cannot preserve this version's SQLite vault across restarts. |
| Railway Free | $1 monthly resource credit following the initial trial. | Usage limited; not a promise of continuously free ML hosting. |
| Hugging Face Spaces | CPU Basic has no hourly charge, but current documentation requires a paid subscription to create Docker/Gradio compute Spaces. Static Spaces remain free. | Not a free Docker deployment for a new free personal account. |
| Koyeb Free | 512 MB RAM/0.1 vCPU and no persistent volumes on the free instance. | Too constrained for this model/process architecture and local private vault. |

Sources: [Oracle Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), [Render Free](https://render.com/docs/free), [Railway plans](https://docs.railway.com/pricing/plans), [Hugging Face Spaces](https://huggingface.co/docs/hub/spaces-overview), [Koyeb instances](https://www.koyeb.com/docs/reference/instances).

Free resources have quotas and no unlimited-user guarantee. These choices concern hosting; they do not validate the synthetic credit model.

## What is already connected

- Email/password signup/login, native secure session persistence, logout and account deletion.
- Default API origin supplied at build time through `EXPO_PUBLIC_API_URL`; only the public origin goes in the app. No database key, developer bearer key or model secret is embedded.
- CSV/text-PDF/XLSX uploads use `/v1/statement-jobs`; vault shows pending/running/failed jobs, polls processing, and supports cancellation.
- Saved result selection, normalized ledger preview, private history and deletion.
- Cloud builds disable cleartext HTTP and reject a missing/invalid HTTPS address. Local builds retain the emulator/Wi-Fi configuration.

## 1. Create the VM (account owner)

Create/sign in to your [Oracle Cloud account](https://www.oracle.com/cloud/free/). In your home region, choose an **Always Free-eligible** Ubuntu 24.04 Arm instance with `VM.Standard.A1.Flex`, at most 2 OCPUs and 12 GB RAM in total across all A1 instances, and an eligible 50 GB boot volume. Check the console's current free-eligibility labels and pricing before creating anything. Save the SSH private key privately. If capacity is unavailable, deployment cannot proceed until a suitable VM is available; do not silently substitute paid resources.

Add public network ingress for TCP 80/443; restrict SSH/22 to your own IP. Do not expose 8000 or the database. Assign a public IP and point a DNS hostname you control at it. A free dynamic-DNS hostname can be used if you already have one; it must resolve publicly to the VM. Caddy obtains/renews the HTTPS certificate once DNS and ports work. No domain or hosting account has been created for you.

Install Docker Engine and Compose using [Docker's Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/). The deployment uses non-root application containers, a private container-only API port and [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https).

## 2. Transfer the isolated deployment package

On the Mac, from this repository root:

```sh
.venv/bin/python scripts/package_backend.py
```

This creates `artifacts/deployment/uqual-backend.tar.gz` from an explicit allowlist: source, deployment configuration and the two required frozen model bundles. It excludes local accounts, private statements, keys, `.env` files, the training datasets and mobile dependencies. Only the synthetic model is used by personal scoring; Berka remains a separate research route.

Transfer it to your VM, replacing the host/key placeholders with your own values:

```sh
scp -i /path/to/your-vm.key artifacts/deployment/uqual-backend.tar.gz ubuntu@YOUR_VM_IP:~/
ssh -i /path/to/your-vm.key ubuntu@YOUR_VM_IP
mkdir -p ~/uqual
cd ~/uqual
tar -xzf ~/uqual-backend.tar.gz
python3 scripts/configure_public.py --domain api.YOUR_DOMAIN --email YOU@YOUR_EMAIL
sudo docker compose --env-file deploy/.env.public -f deploy/compose.public.yaml config --quiet
sudo docker compose --env-file deploy/.env.public -f deploy/compose.public.yaml up --build -d
```

The secret configuration is created with mode 0600 and never overwrites an existing file. The API and worker initialize a fresh encrypted vault on the VM. Your local users/statements are not migrated or published. Named volumes preserve accounts, encryption key and TLS state across restarts. Do not run `down -v` unless intentionally erasing all volumes.

Check:

```sh
curl --fail https://api.YOUR_DOMAIN/health/ready
curl --fail https://api.YOUR_DOMAIN/v1/info
sudo docker compose --env-file deploy/.env.public -f deploy/compose.public.yaml logs --tail=50
```

`ready` must be true. If certificate issuance fails, check DNS and port reachability. If model startup fails, check architecture/package availability and complete artifact manifests. The Docker build/runtime and public HTTPS certificate have now been verified on the deployed E5 VM. The Compose configuration targets 12 GB-class hosts (API 2 GiB, worker 3 GiB caps), not 512 MB free web instances.

## 3. Build the connected APK

On the Mac:

```sh
cd /Users/sahin/Documents/ChatGPT/UNIQLO/mobile
EXPO_PUBLIC_API_URL=https://api.YOUR_DOMAIN sh scripts/build-cloud-android.sh
```

The script checks `/health/ready` and `/v1/info`, embeds this public origin, disables HTTP, generates native Android config and builds the APK. It requires the existing Android SDK/JDK setup. Output: `mobile/android/app/build/outputs/apk/release/app-release.apk`. This is a locally signed preview; use a maintained release signing key for public distribution/updates.

Or set `EXPO_PUBLIC_API_URL` in your EAS build environment and run `npx eas-cli@latest build --platform android --profile cloud-preview` after connecting your own Expo account. The build profile checks the HTTPS origin configuration; use the local cloud-check script as well to verify the hosted API is ready.

Existing preview APKs can point at the hosted origin using **Server connection → Configure** on the signup/login screen, but v0.2's synchronous CSV uploads are disabled by the public Compose deployment. Build v0.3 for queued uploads and additional formats.

## 4. Verify over the internet

From a phone using mobile data (Wi-Fi off): create a new test account, sign out/in, upload the generated sample statement (`2022-03-31`), wait for completed processing, view its result/transactions, reopen the app and verify history. Confirm a second account cannot see the first account's files. Restart the hosted services and verify records persist. Delete the test statement/account afterward. Do not claim an internet deployment is complete until these checks pass.

Keep encrypted backups of the database **and** encryption key; stop API/worker before a filesystem backup, or use SQLite's backup API. Restrict backup access. Hosting is a limited pilot: email ownership verification/password recovery, external abuse controls, monitoring and demonstrated real Indian repayment validation are not connected by this change. Signup works with email/password without claiming email verification.
