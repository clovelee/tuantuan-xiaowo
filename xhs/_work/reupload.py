#!/usr/bin/env python3
"""重传代码包并同步 submit.json / preview.json（复用已有图标封面 fileId）。"""
import os, subprocess, json, pathlib, sys, hashlib, datetime

ROOT = pathlib.Path('/Users/as/WorkBuddy/2026-12-29-21-31-15/xhs')
KIT = ROOT / 'upload-kit'
ENV = os.environ.copy()
ENV.update({
    'HTTP_PROXY': 'http://127.0.0.1:10808', 'HTTPS_PROXY': 'http://127.0.0.1:10808',
    'npm_config_prefix': '/tmp/redapp-cli-npm-prefix', 'npm_config_cache': '/tmp/redapp-cli-npm-cache',
    'PATH': '/tmp/redapp-cli-npm-prefix/bin:' + ENV['PATH'],
})


def run(args):
    p = subprocess.run(['redapp'] + args + ['--agent'], capture_output=True, text=True, env=ENV)
    out = p.stdout + '\n' + p.stderr
    lines = [l for l in out.splitlines() if l.startswith('RESULT_JSON:')]
    if not lines:
        print('NO RESULT_JSON:', out[-1500:]); sys.exit(1)
    return json.loads(lines[-1].split('RESULT_JSON:', 1)[1])


def main():
    path = ROOT / '团团的小窝-xhs.zip'
    d = run(['upload', '--file', str(path), '--type', 'pkg', '--dry-run'])
    assert d.get('status') == 'dry_run', d
    ph = d['plan']['planHash']
    print('dry-run size', d['plan']['payload'].get('size'), 'md5', d['plan']['payload'].get('md5'))
    c = run(['upload', '--file', str(path), '--type', 'pkg', '--confirm', ph])
    data = c.get('data') or {}
    fid, md5 = data.get('fileId'), data.get('md5')
    print('confirm status:', c.get('status'), 'fileId:', fid, 'md5:', md5)
    assert c.get('status') == 'ok' and fid and md5, c

    r = json.loads((KIT / 'upload-receipts.json').read_text(encoding='utf-8'))
    prev = r.get('pkg')
    hist = r.get('pkg_history') or []
    if prev:
        hist.append(prev)
    r['pkg_history'] = hist
    r['pkg'] = {
        'path': str(path), 'fileId': fid, 'md5': md5,
        'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
        'size': path.stat().st_size, 'status': c.get('status'), 'raw': data,
        'uploadedAt': datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),
    }
    (KIT / 'upload-receipts.json').write_text(json.dumps(r, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    for name in ('submit.json', 'preview.json'):
        obj = json.loads((KIT / name).read_text(encoding='utf-8'))
        obj['pkgFileId'] = fid
        obj['md5'] = md5
        (KIT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('synced submit.json / preview.json')


if __name__ == '__main__':
    main()
