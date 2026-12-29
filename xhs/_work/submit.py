#!/usr/bin/env python3
"""送审：dry-run → confirm → status（保存回执）。"""
import os, subprocess, json, pathlib, sys, datetime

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
    d = run(['submit', '--source', 'thirdAgent', '--file', str(KIT / 'submit.json'), '--dry-run'])
    print('dry-run status:', d.get('status'))
    plan = d.get('plan') or {}
    print('plan:', json.dumps({k: v for k, v in plan.items() if k != 'payload'}, ensure_ascii=False)[:600])
    assert d.get('status') == 'dry_run', d
    c = run(['submit', '--source', 'thirdAgent', '--file', str(KIT / 'submit.json'), '--confirm', plan['planHash']])
    print('confirm status:', c.get('status'))
    print('confirm raw:', json.dumps(c, ensure_ascii=False)[:800])
    (KIT / 'submit-receipt.json').write_text(json.dumps(c, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    if c.get('status') != 'submitted':
        print('!! not submitted'); return
    app_id = (c.get('data') or {}).get('appId')
    print('appId:', app_id)
    st = run(['status', '--source', 'thirdAgent', '--app-id', app_id])
    print('status raw:', json.dumps(st, ensure_ascii=False)[:800])
    (KIT / 'status-latest.json').write_text(json.dumps(st, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
