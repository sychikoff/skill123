"""Rebuild the offline interface from existing exported models, without training."""
from pathlib import Path

root = Path(__file__).resolve().parent
web = root / 'web'
source = web / 'src'
page = (source / 'index.html').read_text(encoding='utf8')
replacements = {
    '/* INLINE_STYLES */': (source / 'style.css').read_text(encoding='utf8'),
    '/* INLINE_MODEL */': (web / 'model.json').read_text(encoding='utf8').replace('</', r'<\/'),
    '/* INLINE_ENGINE */': (source / 'engine.js').read_text(encoding='utf8'),
    '/* INLINE_APP */': (source / 'app.js').read_text(encoding='utf8'),
}
for marker, value in replacements.items():
    if marker not in page:
        raise ValueError(f'Missing template marker: {marker}')
    page = page.replace(marker, value)
(web / 'index.html').write_text(page, encoding='utf8')
print('Created web/index.html')
