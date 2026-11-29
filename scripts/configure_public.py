"""Create a deployment-only secret file; never copy the local personal vault."""
import argparse
import os
from pathlib import Path
import re
import secrets


def configure(directory, domain, email):
    domain = domain.strip().lower()
    if not re.fullmatch(r'(?=.{4,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}', domain):
        raise ValueError('Use a public DNS hostname only, without https:// or a path')
    if any(not part or len(part) > 63 or part.startswith('-') or part.endswith('-') for part in domain.split('.')):
        raise ValueError('Invalid hostname')
    if not re.fullmatch(r'[a-zA-Z0-9.!#$%&\'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}', email):
        raise ValueError('Enter a valid certificate contact email')
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / '.env.public'
    descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, 'w') as handle:
        # Compose single quoting prevents literal dollar signs in addresses being interpolated.
        handle.write(f"UQUAL_DOMAIN='{domain}'\nUQUAL_TLS_EMAIL='{email.replace(chr(39), chr(92)+chr(39))}'\nUQUAL_API_KEY='{secrets.token_urlsafe(48)}'\n")
    return path


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--domain', required=True)
    parser.add_argument('--email', required=True)
    args = parser.parse_args()
    output = configure(Path(__file__).resolve().parents[1] / 'deploy', args.domain, args.email)
    print(f'Created {output}. Existing files are never overwritten. Keep this file private.')
