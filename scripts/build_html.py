"""Publish the PHP player template to the two static entry points."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
template = (ROOT / 'pages/index.php').read_text(encoding='utf-8')

# Static pages are always served from the project root.
html = re.sub(r'^<base href="<\?=.*?\?>">\n', '', template, flags=re.MULTILINE)
if '<?' in html:
    raise ValueError('Unexpected PHP in the static player template')

for name in ('index.html', 'code.html'):
    (ROOT / name).write_text(html, encoding='utf-8')
    print(f'Generated {name}')

# Keep the legacy script URL in sync with the PHP and static players.
(ROOT / 'scripts/player.js').write_bytes((ROOT / 'assets/js/player.js').read_bytes())
