#!/usr/bin/env python3
"""上传 pkg / icon / cover：每件先 dry-run 取 planHash 再 confirm，回执写入 upload-kit/。"""
import os, subprocess, json, pathlib, sys, hashlib, datetime

root = pathlib.Path('/Users/as/WorkBuddy/2026-12-29-21-31-15/xhs')
kit = root / 'upload-kit'
if not kit.exists():
    kit.mkdir()

env = os.environ.copy()
env['HTTP_PROXY'] = 'http://127.0.0.1:10808'
env['HTTPS_PROXY'] = 'http://127.0.0.1:10808'
env['npm_config_prefix'] = '/tmp/redapp-cli-npm-prefix'
env['npm_config_cache'] = '/tmp/redapp-cli-npm-cache'
env['PATH'] = '/tmp/redapp-cli-npm-prefix/bin:' + env['PATH']

targets = [
    ('pkg', root / '团团的小窝-xhs.zip', 'pkg'),
    ('icon', root / 'assets/logo.png', 'image'),
    ('cover', root / 'assets/cover.jpg', 'image'),
]


def run(args):
    p = subprocess.run(['redapp'] + args + ['--agent'], capture_output=True, text=True, env=env)
    out = p.stdout + '\n' + p.stderr
    lines = [l for l in out.splitlines() if l.startswith('RESULT_JSON:')]
    if not lines:
        print('NO RESULT_JSON:', out[-1500:])
        sys.exit(1)
    return json.loads(lines[-1].split('RESULT_JSON:', 1)[1])


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


receipts = {}
for role, path, typ in targets:
    d = run(['upload', '--file', str(path), '--type', typ, '--dry-run'])
    if d.get('status') != 'dry_run':
        print('DRY RUN FAILED', role, json.dumps(d, ensure_ascii=False)[:600])
        sys.exit(1)
    plan = d['plan']
    ph = plan['planHash']
    payload = plan['payload']
    print('[%s] dry-run OK | size=%s md5=%s | apiBase=%s account=%s' % (
        role, payload.get('size'), payload.get('md5'), plan.get('apiBase'), plan.get('account')))
    c = run(['upload', '--file', str(path), '--type', typ, '--confirm', ph])
    print('[%s] confirm -> %s' % (role, json.dumps(c, ensure_ascii=False)[:400]))
    data = c.get('data') or {}
    fid = data.get('fileId')
    if c.get('status') != 'ok' and not fid:
        print('UPLOAD FAILED', role, c)
        sys.exit(1)
    receipts[role] = {
        'path': str(path), 'fileId': fid, 'md5': data.get('md5') or payload.get('md5'),
        'sha256': sha256(path), 'size': path.stat().st_size, 'status': c.get('status'), 'raw': data,
        'uploadedAt': datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),
    }

(kit / 'upload-receipts.json').write_text(json.dumps(receipts, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('SAVED', kit / 'upload-receipts.json')

pkg = receipts['pkg']
print('PKG fileId:', pkg['fileId'], '| md5:', pkg['md5'])
print('ICON fileId:', receipts['icon']['fileId'])
print('COVER fileId:', receipts['cover']['fileId'])
