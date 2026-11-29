"""Deployment boundary: packages contain application inputs, never a personal vault."""
from pathlib import Path
import runpy
import tarfile

import pytest

ROOT = Path(__file__).resolve().parents[1]
CONFIGURE = runpy.run_path(str(ROOT / 'scripts/configure_public.py'))['configure']
PACKAGING = runpy.run_path(str(ROOT / 'scripts/package_backend.py'))


def test_public_secret_config_is_private_and_never_overwritten(tmp_path):
    path = CONFIGURE(tmp_path, 'api.example.com', 'owner@example.com')
    assert path.stat().st_mode & 0o777 == 0o600
    previous = path.read_bytes()
    with pytest.raises(FileExistsError):
        CONFIGURE(tmp_path, 'other.example.com', 'owner@example.com')
    assert path.read_bytes() == previous
    with pytest.raises(ValueError):
        CONFIGURE(tmp_path / 'bad', 'example.com\nhttps://evil.example', 'owner@example.com')
    with pytest.raises(ValueError):
        CONFIGURE(tmp_path / 'bad', 'api.example.com', 'owner@example.com\nSECRET=injection')


def test_deployment_archive_excludes_personal_data_and_secrets(tmp_path):
    inputs = ['Dockerfile', '.dockerignore', 'pyproject.toml', 'requirements.lock.txt',
              'deploy/compose.public.yaml', 'deploy/Caddyfile', 'scripts/configure_public.py',
              'docs/PUBLIC_DEPLOYMENT.md', 'scripts/manage_reviewer.py', 'scripts/backup_vault.py', 'docs/LAUNCH_READINESS.md', 'docs/PRODUCT_BRIDGE_FINANCE.md', 'src/uqual/api.py']
    for model in ['berka-robust-v1', 'synthetic-india-v2']:
        inputs.extend('artifacts/' + model + '/' + name for name in PACKAGING['MODEL_FILES'])
    excluded = ['data/private/personal-accounts/personal.sqlite3', 'data/private/encryption.key',
                'deploy/.env.public', '.env', 'src/uqual/__pycache__/private.py']
    for filename in inputs + excluded:
        target = tmp_path / filename
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text('test')
    archive = tmp_path / 'export.tar.gz'
    assert PACKAGING['package'](tmp_path, archive) == len(inputs)
    with tarfile.open(archive) as exported:
        assert set(exported.getnames()) == set(inputs)
    (tmp_path / 'artifacts/synthetic-india-v2/metrics.json').unlink()
    with pytest.raises(ValueError, match='Missing or unsafe'):
        PACKAGING['package'](tmp_path, tmp_path / 'incomplete.tar.gz')
    assert not (tmp_path / 'incomplete.tar.gz').exists()
