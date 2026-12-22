#!/usr/bin/env python3
"""Pipeline table and folder checks.

  python3 tools/pipeline.py list [status]
  python3 tools/pipeline.py new <slug>                       create opportunities/<slug>/ from the template
  python3 tools/pipeline.py check <slug> [research|automation|video]
  python3 tools/pipeline.py add <slug>                       checked research goes in the table
  python3 tools/pipeline.py set <slug> <status> [--note "..."] [--scenario id] [--video path]
"""
import argparse, csv, datetime, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OPP, CSV = os.path.join(ROOT, 'opportunities'), os.path.join(ROOT, 'pipeline', 'pipeline.csv')
COLS = 'id,slug,title,place,language,complexity,status,owner,next_action,scenario,video,notes,updated'.split(',')
FLOW = {  # status: (owner, next action)
    'ready_for_build': ('automation-builder', 'build the Make automation'),
    'building': ('automation-builder', 'finish the automation'),
    'ready_for_video': ('explainer-video-maker', 'make the 20 s video'),
    'video_in_progress': ('explainer-video-maker', 'finish the video'),
    'ready_for_review': ('user', 'watch, listen and approve'),
    'changes_requested': ('orchestrator', 'send the changes to the right agent'),
    'approved': ('user', 'offer it to clients'),
    'delivered': ('user', 'done'),
    'blocked': ('user', 'read the note'),
}
LEVELS = ('simple', 'standard', 'advanced')
PARTS = ('branching', 'memory', 'human_approval', 'error_handling', 'several_scenarios', 'loops', 'ai_agent', 'scheduled_follow_up')
SECRET = re.compile(r'sk-[A-Za-z0-9_-]{16,}|AIza[\w-]{30,}|gh[pousr]_\w{20,}|\b\d{8,10}:[\w-]{35}\b|xox[abp]-[\w-]{10,}|Bearer\s+[\w.-]{20,}')

def folder(slug):
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', slug or ''): sys.exit(f'bad slug: {slug} (lowercase letters, digits, hyphens)')
    return os.path.join(OPP, slug)

def read(slug, rel):
    p = os.path.join(folder(slug), rel)
    if not os.path.exists(p): return None
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except ValueError as e: sys.exit(f'{slug}/{rel} is not valid JSON: {e}')

def load():
    if not os.path.exists(CSV): return []
    with open(CSV, newline='', encoding='utf-8') as f: return list(csv.DictReader(f))

def save(rows):
    with open(CSV, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, COLS); w.writeheader(); w.writerows(rows)

def need(d, keys, bad, where=''):
    for k in keys.split():
        if (d or {}).get(k) in (None, '', [], {}): bad.append(f'missing {where}{k}')

def research(slug, bad, warn):
    d = read(slug, 'opportunity.json')
    if d is None: bad.append('no opportunity.json'); return
    need(d, 'title scope target language problem evidence solution price score resources verified_facts researched_on', bad)
    need(d.get('scope'), 'place sector', bad, 'scope.'); need(d.get('target'), 'type', bad, 'target.')
    need(d.get('language'), 'code name why', bad, 'language.')
    need(d.get('problem'), 'summary who_suffers how_often today cost complexity complexity_why', bad, 'problem.')
    need(d.get('solution'), 'starts_when steps result apps', bad, 'solution.')
    if d.get('slug') != slug: bad.append('slug does not match the folder')
    if (d.get('problem') or {}).get('complexity') not in LEVELS: bad.append(f'problem.complexity must be one of {LEVELS}')
    ev = d.get('evidence') or []
    for i, e in enumerate(ev, 1):
        if not (e.get('claim') and str(e.get('source', '')).startswith('http') and e.get('seen_on')): bad.append(f'evidence {i} needs claim, http source and seen_on')
    if len({e.get('source') for e in ev}) < 2: bad.append('needs evidence from at least 2 different pages')
    if any('FICTIONAL EXAMPLE' in json.dumps(e) for e in ev + (d.get('verified_facts') or [])): bad.append('template text is still in evidence or verified_facts')
    for k in ('need', 'reach', 'feasible', 'money'):
        if (d.get('score') or {}).get(k) not in (1, 2, 3, 4, 5): bad.append(f'score.{k} must be 1 to 5')
    for r in d.get('resources') or []:
        if not os.path.isfile(os.path.join(folder(slug), r.get('file') or '?')): bad.append(f"missing file {r.get('file')}")
    if not os.path.exists(os.path.join(folder(slug), 'BRIEF.md')): bad.append('missing BRIEF.md')

def automation(slug, bad, warn):
    a, d = read(slug, 'automation/automation.json'), read(slug, 'opportunity.json') or {}
    if a is None: bad.append('no automation/automation.json'); return
    need(a, 'product_name one_line complexity scenarios connections usage how_it_works test client_must_connect', bad)
    if a.get('complexity') not in LEVELS: bad.append(f'complexity must be one of {LEVELS}')
    parts = a.get('complex_parts') or []
    for p in parts:
        if p not in PARTS: bad.append(f'complex_parts: unknown "{p}", use {", ".join(PARTS)}')
    if (d.get('problem') or {}).get('complexity') == 'advanced' and len(set(parts)) < 2:
        bad.append('the problem is advanced but the automation has fewer than 2 complex_parts: it probably does not solve all of it')
    for s in a.get('scenarios') or []:
        if not (isinstance(s.get('id'), int) and s['id'] > 0): bad.append(f"scenario {s.get('name')}: needs the real Make id")
        if not os.path.isfile(os.path.join(folder(slug), s.get('blueprint') or '?')): bad.append(f"scenario {s.get('name')}: missing {s.get('blueprint')}")
    t = a.get('test') or {}
    if t.get('status') not in ('passed', 'not_run', 'failed'): bad.append('test.status must be passed, not_run or failed')
    if t.get('status') == 'passed' and not t.get('execution_id'): bad.append('test passed needs the execution_id that proves it')
    if t.get('status') == 'failed': bad.append('the test failed: fix it first')
    if t.get('status') == 'not_run': warn.append('NOT TESTED: ' + (t.get('note') or 'no reason given'))
    u = a.get('usage') or {}
    try:
        if u['operations_per_run'] * u['runs_per_month'] > u['operations_per_month']: bad.append('usage: operations_per_month is lower than per_run x runs')
        if u['operations_per_month'] > 1000: warn.append(f"{u['operations_per_month']} operations a month: more than the whole free Make plan (1000)")
    except (KeyError, TypeError): bad.append('usage needs operations_per_run, runs_per_month and operations_per_month as numbers')
    for f in ('README.md', 'PITCH.md'):
        if not os.path.exists(os.path.join(folder(slug), 'automation', f)): bad.append(f'missing automation/{f}')
    for base, _, files in os.walk(os.path.join(folder(slug), 'automation')):
        for f in files:
            with open(os.path.join(base, f), encoding='utf-8', errors='ignore') as h:
                if SECRET.search(h.read()): bad.append(f'{f} seems to contain a key or token: remove it')

def video(slug, bad, warn):
    row = next((r for r in load() if r['slug'] == slug), {})
    v = row.get('video') or f'opportunities/{slug}/video/{slug}.mp4'
    if not os.path.exists(os.path.join(ROOT, v)): bad.append(f'no video at {v}')
    if not os.path.exists(os.path.join(folder(slug), 'video', 'post.md')): bad.append('missing video/post.md')
    warn.append('also run: node tools/video-studio/scripts/build.mjs check ' + slug)

STAGES = {'research': research, 'automation': automation, 'video': video}

def check(slug, stage):
    bad, warn = [], []
    STAGES[stage](slug, bad, warn)
    print(f"{slug} [{stage}]: {'OK' if not bad else 'PROBLEMS:'}")
    for b in bad: print('  - ' + b)
    for w in warn: print('  note: ' + w)
    return not bad

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest='cmd', required=True)
    s.add_parser('list').add_argument('status', nargs='?', choices=FLOW)
    s.add_parser('new').add_argument('slug'); s.add_parser('add').add_argument('slug')
    c = s.add_parser('check'); c.add_argument('slug'); c.add_argument('stage', nargs='?', choices=STAGES, default='research')
    q = s.add_parser('set'); q.add_argument('slug'); q.add_argument('status', choices=FLOW)
    for o in ('--note', '--scenario', '--video'): q.add_argument(o)
    a, rows, today = p.parse_args(), load(), datetime.date.today().isoformat()
    if a.cmd == 'list':
        shown = [r for r in rows if not a.status or r['status'] == a.status]
        for r in shown: print(f"{r['id']:>3}  {r['slug']:<34}{r['language']:<4}{r['complexity']:<10}{r['status']:<19}{r['next_action']}" + (f"  [{r['notes']}]" if r['notes'] else ''))
        if not shown: print('nothing here yet')
        return
    row = next((r for r in rows if r['slug'] == a.slug), None)
    if a.cmd == 'new':
        d = folder(a.slug)
        if os.path.exists(d): sys.exit(f'{a.slug} already exists')
        for x in ('resources', 'automation', 'video'): os.makedirs(os.path.join(d, x))
        with open(os.path.join(ROOT, 'templates', 'opportunity.example.json'), encoding='utf-8') as f: t = json.load(f)
        t['slug'] = a.slug
        with open(os.path.join(d, 'opportunity.json'), 'w', encoding='utf-8') as f: json.dump(t, f, ensure_ascii=False, indent=2)
        print(f'opportunities/{a.slug}/ created: replace every value in opportunity.json')
    elif a.cmd == 'check':
        sys.exit(0 if check(a.slug, a.stage) else 1)
    elif a.cmd == 'add':
        if row: sys.exit(f'{a.slug} is already in the pipeline')
        if not check(a.slug, 'research'): sys.exit(1)
        d = read(a.slug, 'opportunity.json')
        rows.append(dict(zip(COLS, [max([int(r['id']) for r in rows] or [0]) + 1, a.slug, d['title'], d['scope']['place'], d['language']['code'], d['problem']['complexity'], 'ready_for_build', *FLOW['ready_for_build'], '', '', '', today])))
        save(rows)
    else:
        if not row: sys.exit(f'{a.slug} is not in the pipeline')
        gate = {'ready_for_video': 'automation', 'ready_for_review': 'video'}.get(a.status)
        if a.video: row['video'] = a.video; save(rows)
        if gate and not check(a.slug, gate): sys.exit(1)
        row['status'], (row['owner'], row['next_action']), row['updated'] = a.status, FLOW[a.status], today
        if a.note is not None: row['notes'] = a.note
        if a.scenario: row['scenario'] = a.scenario
        save(rows); print(f'{a.slug}: {a.status}')

if __name__ == '__main__': main()
