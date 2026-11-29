"""Build an allowlisted deployment archive without personal data or secrets."""
import argparse
from pathlib import Path
import tarfile

MODEL_FILES = ['model.joblib', 'metrics.json', 'MODEL_CARD.md', 'explanations.json',
               'test_predictions.csv', 'split_assignments.csv', 'candidate_results.json']


def package(root, output):
    files = [root / item for item in ['Dockerfile', '.dockerignore', 'pyproject.toml',
             'requirements.lock.txt', 'deploy/compose.public.yaml', 'deploy/Caddyfile',
             'scripts/configure_public.py', 'scripts/manage_reviewer.py', 'scripts/backup_vault.py', 'docs/LAUNCH_READINESS.md', 'docs/PRODUCT_BRIDGE_FINANCE.md', 'docs/PUBLIC_DEPLOYMENT.md']]
    files += [p for p in (root / 'src').rglob('*.py') if '__pycache__' not in p.parts]
    for model in ['berka-robust-v1', 'synthetic-india-v2']:
        files += [root / 'artifacts' / model / name for name in MODEL_FILES]
    for path in files:
        if not path.is_file() or path.is_symlink():
            raise ValueError(f'Missing or unsafe deployment input: {path.relative_to(root)}')
    output.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(output, 'w:gz') as archive:
        for path in sorted(files):
            archive.add(path, arcname=path.relative_to(root), recursive=False)
    return len(files)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=Path('artifacts/deployment/uqual-backend.tar.gz'))
    args = parser.parse_args()
    count = package(Path(__file__).resolve().parents[1], args.output)
    print(f'Packaged {count} allowlisted source/config/model files in {args.output}; no user accounts or uploaded statements included.')
