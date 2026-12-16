#!/usr/bin/env python3
"""Apply code segment edits and a separate block-delta map payload."""
from __future__ import annotations
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def decode_field(pair, field):
    value = pair[field]
    if pair.get('encoding') == 'base64':
        return base64.b64decode(value)
    return value.encode('utf-8')


def apply(base_path: Path, code_path: Path, data_path: Path, output_path: Path):
    base = base_path.read_bytes()
    code_doc = json.loads(code_path.read_text(encoding='utf-8'))
    data_doc = json.loads(data_path.read_text(encoding='utf-8'))
    if sha256(base) != code_doc['base_sha256']:
        raise ValueError('base file SHA-256 does not match patch metadata')

    data_segments = data_doc.get('segments')
    if not isinstance(data_segments, list):
        raise ValueError('data patch has no segment list')
    edits = []
    for segment in data_segments:
        region = segment['base_region']
        base_segment = base[region['start']:region['end']]
        if len(base_segment) != region['size'] or sha256(base_segment) != region['sha256']:
            raise ValueError(f"base data segment does not match: {segment.get('name')}")
        blob_path = data_path.parent / segment['blob_file']
        rebuilt = io.BytesIO()
        with blob_path.open('rb') as blob:
            for op in segment['operations']:
                if 'copy' in op:
                    offset, length = op['copy']
                    if offset < 0 or length < 0 or offset + length > len(base_segment):
                        raise ValueError('copy operation is outside base data segment')
                    rebuilt.write(base_segment[offset:offset+length])
                elif 'insert' in op:
                    offset = op['insert']['offset']
                    length = op['insert']['length']
                    blob.seek(offset)
                    chunk = blob.read(length)
                    if len(chunk) != length:
                        raise ValueError('insert operation is truncated')
                    rebuilt.write(chunk)
                else:
                    raise ValueError('unknown data operation')
        new_segment = rebuilt.getvalue()
        target_region = segment['target_region']
        if len(new_segment) != target_region['size'] or sha256(new_segment) != target_region['sha256']:
            raise ValueError(f"rebuilt data segment mismatch: {segment.get('name')}")
        edits.append((region['start'], region['end'], new_segment, segment.get('name', 'data segment')))
    for pair in code_doc['pairs']:
        start = pair['position']
        old_bytes = decode_field(pair, 'old')
        new_bytes = decode_field(pair, 'new')
        end = start + len(old_bytes)
        if end != pair['position'] + pair['old_length']:
            raise ValueError('pair old_length mismatch')
        if base[start:end] != old_bytes:
            raise ValueError(f"old segment mismatch at byte {start}")
        if pair.get('encoding') == 'base64':
            before = base64.b64decode(pair['context_before'])
            after = base64.b64decode(pair['context_after'])
        else:
            before = pair['context_before'].encode('utf-8')
            after = pair['context_after'].encode('utf-8')
        before_start = max(0, start - len(before))
        if base[before_start:start] != before:
            raise ValueError(f"context-before mismatch at byte {start}")
        if base[end:end+len(after)] != after:
            raise ValueError(f"context-after mismatch at byte {start}")
        edits.append((start, end, new_bytes, f"code pair {pair['pair']}"))

    edits.sort(key=lambda item: (item[0], item[1]))
    cursor = 0
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open('wb') as out:
        for start, end, replacement, label in edits:
            if start < cursor:
                raise ValueError(f'overlapping edits near {label}')
            out.write(base[cursor:start])
            out.write(replacement)
            cursor = end
        out.write(base[cursor:])
    result_hash = hashlib.sha256()
    with output_path.open('rb') as f:
        for chunk in iter(lambda: f.read(8*1024*1024), b''):
            result_hash.update(chunk)
    got = result_hash.hexdigest()
    expected = code_doc['target_sha256']
    if got != expected:
        raise ValueError(f'target SHA-256 mismatch: got {got}, expected {expected}')
    return {'output': str(output_path), 'bytes': output_path.stat().st_size, 'sha256': got, 'matches_target': True}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', required=True)
    ap.add_argument('--code-patch', required=True)
    ap.add_argument('--data-patch', required=True)
    ap.add_argument('--output', required=True)
    args = ap.parse_args()
    result = apply(Path(args.base), Path(args.code_patch), Path(args.data_patch), Path(args.output))
    print(json.dumps(result))

if __name__ == '__main__':
    main()
