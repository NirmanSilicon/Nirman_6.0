#!/usr/bin/env bash
# Run the whole GhostSight pipeline for one IP address:
# scan, NVD data, analyse, AI explanation, Metasploit dry run, print the report.
# It never runs "validate --confirm" and never edits the scope or policy files.

set -u
set -o pipefail

usage() {
    cat <<'EOF'
Usage: ghostsight-auto [--offline] <ipv4-address>

Runs scan, NVD download, analyse, AI explanation and a Metasploit dry run
for one address, then prints the final report.

  --offline   do not download NVD data (skips the only internet step)
EOF
}

is_ipv4() {
    local ip="$1" octet
    local -a parts
    [[ "$ip" =~ ^[0-9]+[.][0-9]+[.][0-9]+[.][0-9]+$ ]] || return 1
    IFS=. read -r -a parts <<< "$ip"
    for octet in "${parts[@]}"; do
        [[ "$octet" =~ ^(0|[1-9][0-9]{0,2})$ ]] || return 1
        [ "$octet" -le 255 ] || return 1
    done
    return 0
}

offline=0
target=""
for arg in "$@"; do
    case "$arg" in
        -h|--help) usage; exit 0 ;;
        --offline) offline=1 ;;
        -*) echo "Unknown option: $arg" >&2; usage >&2; exit 2 ;;
        *)
            if [ -n "$target" ]; then
                echo "Give exactly one IP address." >&2
                exit 2
            fi
            target="$arg"
            ;;
    esac
done

if [ -z "$target" ]; then
    usage >&2
    exit 2
fi

if ! is_ipv4 "$target"; then
    echo "Refused: give one IPv4 address such as 10.55.23.7. Ranges and host names are not supported." >&2
    exit 2
fi

script_path="$(readlink -f "${BASH_SOURCE[0]}")"
root="$(dirname "$(dirname "$script_path")")"
ghostsight="$root/.venv/bin/ghostsight"
if [ ! -x "$ghostsight" ]; then
    echo "Cannot find $ghostsight. Is GhostSight installed in $root/.venv?" >&2
    exit 2
fi
cd "$root" || exit 2
home_dir="${GHOSTSIGHT_HOME:-$root}"

summary=()
step() { echo; echo "=== $1 ==="; }
note() { summary+=("$1"); }

step "1/6 Scan $target (Nmap, host-up check skipped)"
if ! "$ghostsight" scan --target "$target" --skip-discovery; then
    echo "Stopped: the scan did not finish. Nothing else was run." >&2
    exit 1
fi
note "scan: finished"

step "2/6 Check the saved scan (analyse preview, no file changed)"
preview="$("$ghostsight" analyse 2>&1)"
preview_status=$?
printf '%s\n' "$preview"
if [ "$preview_status" -ne 0 ]; then
    echo "Stopped: analyse could not read the scan." >&2
    exit 1
fi
shown_target="$(printf '%s\n' "$preview" | sed -nE 's/^Target *: *([0-9.]+).*/\1/p' | head -n 1)"
folder="$(printf '%s\n' "$preview" | sed -nE 's/^Scan folder *: *(scan_[0-9]{1,9}).*/\1/p' | head -n 1)"
if [ "$shown_target" != "$target" ] || [ -z "$folder" ]; then
    echo "Stopped: the newest scan is for '$shown_target', not $target, or its folder was not found." >&2
    exit 1
fi
scan_args=(--scan "$folder")
note "analyse preview: read $folder"

step "3/6 CVE data from NVD"
if [ "$offline" -eq 1 ]; then
    echo "Skipped (--offline)."
    note "nvd-fetch: skipped (--offline)"
else
    pairs="$(printf '%s\n' "$preview" | tr '\n' ' ' \
        | grep -oE 'nvd-fetch --vendor [A-Za-z0-9_~-]+([.][A-Za-z0-9_~-]+)* --product [A-Za-z0-9_~-]+([.][A-Za-z0-9_~-]+)*' \
        | sort -u)"
    if [ -z "$pairs" ]; then
        echo "No product needs a download."
        note "nvd-fetch: nothing to download"
    else
        fetched=0
        failed=0
        while read -r _ _ vendor _ product; do
            echo "Downloading CVE data for $vendor:$product (NVD sees only these names)."
            if "$ghostsight" nvd-fetch --vendor "$vendor" --product "$product" --yes < /dev/null; then
                fetched=$((fetched + 1))
            else
                failed=$((failed + 1))
            fi
        done <<< "$pairs"
        note "nvd-fetch: $fetched downloaded, $failed failed"
    fi
fi

step "4/6 Save the findings (analyse --save)"
if "$ghostsight" analyse "${scan_args[@]}" --save; then
    note "analyse --save: saved"
else
    note "analyse --save: not saved (see the message above)"
fi

step "5/6 AI explanation (local Ollama, can take a few minutes)"
if "$ghostsight" explain "${scan_args[@]}" --save; then
    note "explain --save: saved"
else
    note "explain --save: not saved (is Ollama running?)"
fi

step "6/6 Metasploit dry run (read-only questions to your local server)"
"$ghostsight" validate "${scan_args[@]}"
validate_status=$?
case "$validate_status" in
    0) note "validate dry run: finished" ;;
    1) note "validate dry run: refused (for example the target is not in the policy lab list)" ;;
    2) note "validate dry run: scan not found, or Metasploit settings missing (GHOSTSIGHT_MSF_PASSWORD)" ;;
    4) note "validate dry run: Metasploit not reachable, or its reply was unusable" ;;
    *) note "validate dry run: exit code $validate_status" ;;
esac

report="$home_dir/output/scans/$folder/final_report.txt"
echo
echo "=== Final report: $report ==="
if [ -f "$report" ]; then
    tr -d '\000-\010\013-\037\177' < "$report"
else
    echo "The report file was not found at $report" >&2
fi

echo
echo "=== Summary ==="
printf ' - %s\n' "${summary[@]}"
exit 0
