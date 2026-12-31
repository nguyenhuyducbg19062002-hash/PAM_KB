import json, os, sys
for f in sys.argv[1:]:
    print('=====', os.path.basename(f))
    acts = {}; order = []
    for l in open(f, encoding='utf-8'):
        e = json.loads(l)
        if e.get('type') == 'assistant':
            m = e['message']; u = m['usage']; mid = m['id']
            if mid not in acts:
                acts[mid] = {'ctx': u['input_tokens'] + u['cache_read_input_tokens'] + u['cache_creation_input_tokens'], 't': []}; order.append(mid)
            for c in m.get('content', []):
                if c['type'] == 'tool_use':
                    i = c['input']; p = os.path.basename(str(i.get('file_path') or i.get('pattern') or '').replace(chr(92), '/'))
                    acts[mid]['t'].append(c['name'][:4] + ':' + p)
                elif c['type'] == 'text': acts[mid]['t'].append('TEXT')
    for i, mid in enumerate(order):
        a = acts[mid]; print(f"{i:3d} {a['ctx']:7,d} {' '.join(a['t'])[:140]}")
