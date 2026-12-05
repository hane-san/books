#!/usr/bin/env python3
# 青空文庫の外字注記（※［＃「…」、第3水準1-94-55］ など）の面区点 → Unicode 対応表を作る。
# Python 標準の euc_jis_2004 コーデック（JIS X 0213）を使う。出力: tools/jisx0213.json
import json, os
table = {}
for plane in (1, 2):
    for m in range(1, 95):
        for k in range(1, 95):
            b = bytes([0xA0 + m, 0xA0 + k]) if plane == 1 else bytes([0x8F, 0xA0 + m, 0xA0 + k])
            try:
                ch = b.decode('euc_jis_2004')
            except UnicodeDecodeError:
                continue
            if ch and ch != '�':
                table[f'{plane}-{m}-{k}'] = ch
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'jisx0213.json')
with open(out, 'w', encoding='utf-8') as f:
    json.dump(table, f, ensure_ascii=False, separators=(',', ':'))
print(len(table), 'entries ->', out)
