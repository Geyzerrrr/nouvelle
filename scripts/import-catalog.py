"""Import every priced service; keep original labels and audit exclusions.
Usage: python3 scripts/import-catalog.py /absolute/path/to/price.html
Writes services-data.mjs and catalog-coverage.json; no network or prices in UI.
"""
from pathlib import Path
import hashlib
import html
import json
import re
import sys

source = Path(sys.argv[1]).read_text()
def clean(value):
    return re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', value))).strip()

blocks = []
for rec in re.split(r'(?=<div id="rec\d+"\s)', source):
    for table in re.finditer(r'<table\b.*?</table>', rec, re.S):
        headings = re.findall(r'<[^>]+class="t668__title[^"\n]*"[^>]*>(.*?)</[^>]+>', rec[:table.start()], re.S)
        rows = []
        for tr in re.findall(r'<tr\b.*?</tr>', table.group(), re.S):
            cells = [clean(t) for t in re.findall(r'<t[dh]\b[^>]*>(.*?)</t[dh]>', tr, re.S)]
            if len(cells) >= 2 and cells[0]: rows.append(cells[0])
        if rows: blocks.append((clean(headings[-1]) if headings else '', rows))
assert len(blocks) == 46, 'Price structure changed: inspect and update mappings before importing.'

block_ids = ['consult-cosmetology','cleansing','histolab','peels','arosha','permanent','face-massage',
 'contour','botulinum','collagen','biorevitalization','prp','medical-support',None,'ultraformer','rf',
 'geneo','rsleek','pdt','pressotherapy','laser-men','laser-women','ipl','ipl-lift','vascular',
 'photofraction','resurfx','indiba','consult-gynecology','gyne-hyaluronic','gyne-biomimetics',
 'gyne-collagen','gyne-prp','gyne-diagnostics','gyne-treatment','gyne-indiba','consult-dermatology',
 'skin-removal',None,None,None,None,None,'medical-procedures','genetics','consult-trichology']
groups = {}
excluded = []
included = []
for block_index, (category, rows) in enumerate(blocks):
    for row_index, title in enumerate(rows):
        if block_index == 13 or 38 <= block_index <= 42 or re.search(r'\bУЗИ\b|УЗ-цервикометр|ультразвукового исследования', title, re.I):
            excluded.append({'category': category, 'title': title, 'reason': 'piercing' if block_index == 13 else 'ultrasound'})
            continue
        group = block_ids[block_index]
        if block_index == 0 and 'трихолог' in title: group = 'consult-trichology'
        if block_index == 2 and 'Экзосом' in title: group = 'exosomes'
        if block_index == 10 and 'интралипотерап' in title: group = 'lipolysis'
        if block_index == 8 and 'гипергидроз' in title: group = 'hyperhidrosis'
        if block_index == 3 and 'Mandelac' in title: group = 'mandelac'
        if block_index == 27 and 'трихолог' in title: group = 'indiba-hair'
        elif block_index == 27 and 'реабилитация' in title and not 'по телу 1 зона' in title: group = 'rehabilitation'
        elif block_index == 27 and 'по телу 1 зона' in title: group = 'indiba-body'
        elif block_index == 27 and 'пилинг' in title: group = 'peels'
        if block_index == 26 and 'часть головы' in title: group = 'resurfx-hair'
        if block_index == 26 and 'части головы' in title: group = 'resurfx-hair'
        # Functional labels only, without reusing the site's marketing descriptions.
        label = title.split(' — ')[0] if block_index == 44 else title
        identifier = 'v-' + hashlib.sha1(f'{block_index}|{title}'.encode()).hexdigest()[:12]
        lower = title.lower()
        regions = []
        if re.search(r'волосист|трихопигмент|трихолог|фототрих', lower): regions.append('hair')
        if re.search(r'лицо|лица|веки|век\b|лоб|щёк|щек|\bнос(?:а|у|ом)?\b|губ|ше[яию]|подбород|периорбит|подчелюст', lower): regions.append('face')
        if re.search(r'тело|телу|спин|живот|бёдер|бедер|бедр|ягодиц|плеч|руки|рук|кисти|кистей|ног|локт|декольте|бикини|подмыш|ареол|груд|голен|пальц|колен|стоп|поясниц|промежност', lower): regions.append('body')
        if 28 <= block_index <= 35: regions = ['women']
        if block_index in [12,43,44]: regions = ['health']
        count_match = re.search(r'(\d+)\s*процедур', lower)
        count = int(count_match.group(1)) if count_match else 1
        supply = bool(re.search(r'костюм|аренда костюма|канюля', lower))
        variant = {'id': identifier, 'title': label, 'regions': list(dict.fromkeys(regions)), 'count': count}
        if supply: variant['supportOnly'] = True
        groups.setdefault(group, []).append(variant)
        included.append({'id': identifier, 'group': group, 'category': category, 'title': label})

output = '/* Generated from the clinic price list; do not hand-edit. */\nexport const SERVICE_VARIANTS = ' + json.dumps(groups, ensure_ascii=False, indent=2) + ';\n'
Path('services-data.mjs').write_text(output)
report = {'source': 'https://nouvelle.clinic/price', 'checked': '2026-12-15',
          'sourceRows': sum(len(rows) for _, rows in blocks), 'includedRows': len(included),
          'excludedRows': len(excluded), 'groups': len(groups), 'excluded': excluded,
          'included': included}
Path('catalog-coverage.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({k: v for k, v in report.items() if k not in ['included','excluded']}, ensure_ascii=False))
