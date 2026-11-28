"""Create the attack playground's downloadable files, bundle and raster previews."""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / '.runtime-deps'), str(ROOT / 'src')]

from agent_x_evaluation.attack_samples import TEST_FILES, attack_bundle, attack_file
from agent_x_evaluation.ingestion import render_pdf_page


def main():
    directory = ROOT / 'output/pdf/attack-samples'
    previews = ROOT / 'tmp/pdfs/attack-samples'
    directory.mkdir(parents=True, exist_ok=True)
    previews.mkdir(parents=True, exist_ok=True)
    for spec in TEST_FILES:
        content, media, filename = attack_file(spec['id'])
        (directory / filename).write_bytes(content)
        preview = render_pdf_page(content, 1) if media == 'application/pdf' else content
        (previews / (spec['id'] + '.png')).write_bytes(preview)
        print('Created ' + filename)
    (directory / 'agent-x-attack-test-files.zip').write_bytes(attack_bundle())
    print('Created attack-test bundle')


if __name__ == '__main__':
    main()
