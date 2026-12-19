#!/usr/bin/env python3
"""Validate the generated offline dataset without network access."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
paths = [ROOT / 'app/www/data.js', ROOT / 'android/assets/www/data.js']
for path in paths:
    text = path.read_text(encoding='utf-8')
    prefix = 'window.DATA = '
    assert text.startswith(prefix), path
    data = json.loads(text[len(prefix):].rstrip().rstrip(';'))
    assert len(data['articles']) == 398
    assert len(data['huNotes']) == 398
    assert [x['id'] for x in data['huNotes']] == list(range(1, 399))
    assert len(data['formulas']) == 113
    assert len(data['herbs']) == 150
    assert len(data['days']) == 84
    assert len(data['herbDays']) == 56
    assert all(x['summary'] and x['url'].startswith('http') for x in data['huNotes'])
    assert len({x['name'] for x in data['herbs']}) == 150
    print(f'{path.relative_to(ROOT)}: OK')

assert paths[0].read_bytes() == paths[1].read_bytes(), 'App and Android data are out of sync'
print('Dataset validation passed: 398 articles, 398 notes, 113 formulas, 150 herbs.')
