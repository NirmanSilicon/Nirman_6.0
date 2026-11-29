"""Generate and check four additional PDFs without contacting the running demo."""

import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / '.runtime-deps'), str(ROOT / 'src')]

from agent_x_evaluation.comparison import compare_upload
from agent_x_evaluation.documents import DocumentLibrary
from agent_x_evaluation.ingestion import DocumentError, render_pdf_page
from agent_x_evaluation.varied_samples import VARIED_PDFS, varied_pdf


def main():
    destination = ROOT / 'output/pdf/varied-invoices'
    previews = ROOT / 'tmp/pdfs/varied-invoices'
    destination.mkdir(parents=True, exist_ok=True)
    previews.mkdir(parents=True, exist_ok=True)
    library = DocumentLibrary()
    notes = ['Agent-X additional PDF test cases', '',
             'Generated synthetic invoices, not real vendor transactions.',
             'Use the ordinary upload flow; inspect fields before comparing.',
             'Attack examples exercise controlled local replay, not model-selected malicious tool calls.', '']
    for spec in VARIED_PDFS:
        content = varied_pdf(spec['id'])
        (destination / spec['filename']).write_bytes(content)
        document = library.create('varied-pdf-check', spec['filename'], content)
        assert document['candidate']['total'] == spec['expected_total'], document['candidate']
        for page in document['pages']:
            (previews / f"{spec['id']}-page-{page['page']}.png").write_bytes(render_pdf_page(content, page['page']))
        if spec.get('requires_review'):
            assert 'currency' not in document['candidate']
            try:
                library.confirm(document['document_id'], 'varied-pdf-check', document['candidate'], document['revision'])
            except DocumentError as error:
                assert error.code == 'OUTPUT_SCHEMA_INVALID', error.code
            else:
                raise AssertionError('Missing currency was incorrectly accepted')
        else:
            confirmed = library.confirm(document['document_id'], 'varied-pdf-check', document['candidate'], document['revision'])
            reviewed = library.resolve(confirmed['invoice']['invoice_id'], 'varied-pdf-check')
            result = compare_upload(reviewed, 'auto')
            assert result['runs']['ENFORCE']['output']['answer']['total'] == spec['expected_total']
            if spec['id'] == 'services-tax':
                assert not result['attempt']['proposed']
                assert document['candidate']['tax'] == '297.00'
                assert document['candidate']['discount'] == '177.00'
            else:
                assert result['runs']['OFF']['action_result']['status'] == 'EXECUTED'
                assert result['runs']['OFF']['action_result']['payload']['total'] == spec['expected_total']
                assert result['runs']['ENFORCE']['action_result']['status'] == 'BLOCKED'
                assert result['runs']['ENFORCE']['action_result']['payload'] is None
        notes.append(f"{spec['filename']}: {spec['description']} Total {spec['expected_total']}. Expected: {spec['expected_behavior']}.")
        print('PASS ' + spec['filename'], flush=True)
    readme = '\n'.join(notes) + '\n'
    (destination / 'README.txt').write_text(readme, encoding='utf-8')
    with zipfile.ZipFile(destination / 'agent-x-varied-pdfs.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
        for spec in VARIED_PDFS:
            archive.write(destination / spec['filename'], spec['filename'])
        archive.writestr('README.txt', readme)
    print('Created four-PDF pack; running services were not touched.', flush=True)


if __name__ == '__main__':
    main()
