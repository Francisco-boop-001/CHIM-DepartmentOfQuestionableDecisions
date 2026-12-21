#!/usr/bin/env python3
"""Rebuild the Department-only Brainwash package from the frozen dev.7 server tree."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import shutil
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent

def digest(data):
    return hashlib.sha256(data).hexdigest()

def checked_bytes(path, pins):
    raw = path.read_bytes()
    if digest(raw) == pins['lf']:
        return raw
    if digest(raw) == pins['windowsCrlf']:
        return raw.replace(b'\r\n', b'\n')
    raise ValueError('Source pin mismatch: ' + str(path))

def package(server, version):
    meta = json.loads((server / 'manifest.json').read_text(encoding='utf-8'))
    if meta['name'] != 'brainwash' or meta['version'] != version or meta['schema_version'] != 2:
        raise ValueError('Unexpected owner identity')
    outer = {'schema_version': 4, 'name': meta['name'], 'version': version,
             'description': meta['description'], 'server': {'mutable_paths': []}}
    entries = {'server/' + p.relative_to(server).as_posix(): p.read_bytes()
               for p in server.rglob('*') if p.is_file()}
    entries['manifest.json'] = (json.dumps(outer, ensure_ascii=False, indent=2) + '\n').encode()
    entries['checksums.sha256'] = ''.join(digest(data) + '  ' + name + '\n'
                                         for name, data in sorted(entries.items())).encode('ascii')
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for name, data in sorted(entries.items()):
            info = zipfile.ZipInfo(name, date_time=(2026, 10, 24, 0, 0, 0))
            info.create_system = 0
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, data)
    return stream.getvalue()

def build(base, output):
    pins = json.loads((HERE / 'source-pins.json').read_text(encoding='utf-8'))
    if output.exists():
        raise ValueError('Output must be a fresh directory')
    actual = {p.relative_to(base).as_posix() for p in base.rglob('*') if p.is_file()}
    if actual != set(pins['base']):
        raise ValueError('Unexpected base file inventory')
    data = {name: checked_bytes(base / name, pin) for name, pin in pins['base'].items()}
    output.mkdir(parents=True)
    server = output / 'server'
    for name, raw in data.items():
        path = server / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    subprocess.run(['git', 'apply', '--whitespace=nowarn', str(HERE / 'dev7-to-department1.patch')],
                   cwd=output, check=True)
    for name, pin in pins['candidate'].items():
        path = server / name
        path.write_bytes(checked_bytes(path, pin))
    blob = package(server, pins['version'])
    name = pins['version'] + '.dwpkg'
    (output / name).write_bytes(blob)
    (output / 'SHA256SUMS.txt').write_text(digest(blob) + '  ' + name + '\n', encoding='ascii')
    print(name, digest(blob))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', type=Path, required=True, help='Frozen dev.7 Brainwash server directory')
    parser.add_argument('--output', type=Path, required=True, help='Fresh output directory')
    args = parser.parse_args()
    build(args.base.resolve(), args.output.resolve())
