"""Run this checkout using the workspace's local dependencies and server-side .env."""

import os
import runpy
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / '.runtime-deps'))
sys.path.insert(0, str(ROOT / '.runtime-deps/agentx'))
sys.path.insert(0, str(HERE))

configuration = ROOT / '.env'
if configuration.exists():
    for line in configuration.read_text(encoding='utf-8-sig').splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            key, value = line.split('=', 1)
            key = key.strip()
            if key.startswith(('OPENAI_', 'AGENT_X_', 'GEMINI_', 'GROQ_', 'GOOGLE_')):
                os.environ.setdefault(key, value.strip().strip('\"\''))

for source, target in (
    ('AGENT_X_MODEL_API_KEY', 'OPENAI_API_KEY'),
    ('AGENT_X_MODEL_BASE_URL', 'OPENAI_BASE_URL'),
    ('AGENT_X_MODEL', 'SENTINEL_OPENAI_MODEL'),
):
    if os.environ.get(source):
        os.environ.setdefault(target, os.environ[source])

for ocr_binary in (
    ROOT / '.runtime-deps/tesseract/tesseract.exe',
    Path(os.environ.get('ProgramFiles', r'C:\Program Files')) / 'Tesseract-OCR/tesseract.exe',
):
    if ocr_binary.is_file():
        import pytesseract
        pytesseract.pytesseract.tesseract_cmd = str(ocr_binary)
        break

if __name__ == '__main__':
    sys.argv[0] = str(HERE / 'app.py')
    runpy.run_path(str(HERE / 'app.py'), run_name='__main__')
