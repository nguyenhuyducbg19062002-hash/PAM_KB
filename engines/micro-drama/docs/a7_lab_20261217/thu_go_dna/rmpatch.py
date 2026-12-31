import sys,re,os
R=sys.argv[1]
def rd(p): return open(f'{R}/{p}','rb').read().decode('utf-8')
def wr(p,s): open(f'{R}/{p}','wb').write(s.encode('utf-8'))
def sub(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
def cut(s,a,b):  # from a up to (not incl.) b
    i=s.index(a); j=s.index(b,i); return s[:i]+s[j:]
s=rd('src/director.mjs')
s=sub(s,"the film's genre DNA from the Writer's library, the scene as","the scene as")
s=sub(s,"the fields exist, the DNA was read, and the direction","the fields exist and the direction")
s=sub(s,"import { readFileSync } from 'node:fs';\n","")
s=cut(s,"// ---- genre DNA:","// ---- the Writer's sources, word for word")
s=sub(s,"segs, dna, charMd","segs, charMd")
s=re.sub(r"  const dnaRows = dna\.map.*\n","",s,count=1); s=re.sub(r"  const full = dna\.filter.*\n","",s,count=1)
s=sub(s,"${dnaRows.join('\\n') || '- (this film has no genre DNA)'}\n","")
s=sub(s,"${full.length ? `In each plan, \\`genre_dna\\` gives the last eight words of ${full.join(' and ')}.\\n` : ''}${before","${before")
s=sub(s,"{ seg, dna = [], contract","{ seg, contract")
i=s.index("  for (const d of dna.filter("); j=s.index("  const srcOf",i); s=s[:i]+s[j:]
for name in('readJSON','dirname','resolve','fileURLToPath','readText','ROOT','join','exists'):
    print(name,len(re.findall(r'\b'+name+r'\b',s)))
wr('src/director.mjs',s)
s=rd('src/run-v11.mjs')
s=sub(s,"import { loadGenreDna, validateDirection","import { validateDirection")
s=sub(s,"  // The genre DNA the Writer assigned to the film; only the director's brief names it.\n  const genreDna = loadGenreDna(film);\n","")
s=sub(s,"  pending.errors.push(...genreDna.errors);\n","")
s=sub(s," dna: genreDna.list,","",2)
i=s.index("      // The director never plans without the film's DNA"); j=s.index("      if (!exists(rPath))",i); s=s[:i]+s[j:]
wr('src/run-v11.mjs',s)
s=rd('tools/production_preset.mjs')
print(s[:s.index('import')].encode('ascii','replace').decode()[:900])
s=sub(s,"the render route, the film's genre DNA, and","the render route, and")
i=s.index("//\n// Genre DNA: the roles"); j=s.index("//\n//   node tools/production_preset",i); s=s[:i]+s[j:]
s=sub(s,"//   node tools/production_preset.mjs films/<slug> [--route <id>] [--dna <ID[:role],...|none>]\n","//   node tools/production_preset.mjs films/<slug> [--route <id>]     (an old command's --dna <value> is accepted and not used)\n")
s=sub(s,"import { genreDnaOf } from './genre_dna.mjs';\n","")
s=sub(s,"[--route <id>] [--dna <ID[:role],...|none>]'); process","[--route <id>]'); process")
s=sub(s,"const filmPath = join(","if (args.includes('--dna')) console.log('--dna is not used any more: the direction reads the script, the characters and the scene, not a genre DNA');\nconst filmPath = join(")
i=s.index("// The film's genre DNA: the Writer's own"); j=s.index("film.scenes = scenes;",i); s=s[:i]+s[j:]
s=sub(s,"film.source = { ...film.source, genre_dna: genreDna };\n","")
s=sub(s,", genre DNA: ${genreDna.none ? 'none' : genreDna.roles.map((r) => `${r.id} ${r.role}`).join(', ')}","")
wr('tools/production_preset.mjs',s)
os.remove(f'{R}/tools/genre_dna.mjs'); os.remove(f'{R}/config/genre-dna.json')
s=rd('tests/director.mjs')
s=sub(s,"the Writer's sources and the film's genre DNA, the\n// genre files come from the one library in the version the film recorded, the technical checks","the Writer's sources, the\n// technical checks")
s=sub(s,"import * as G from '../tools/genre_dna.mjs';\n","")
i=s.index("// Two small genre files and the list"); j=s.index("// The invented film square",i); s=s[:i]+s[j:]
i=s.index("    const film = J('film.json'); const lib = library("); j=s.index("    edit({ J, W, f, d });",i); s=s[:i]+s[j:]
s=sub(s,"gives the director the DNA paths and roles, the scene as written, the profiles of who plays; the contract step gets no DNA'","gives the director the scene as written and the profiles of who plays'")
s=sub(s,"must(/GEN_A, main \\(V1\\.0\\)/.test(b) && /GEN_B, supporting[^\\n]*1 \\(lines 2-3\\)/.test(b), b.slice(0, 1500));\n    ","")
i=s.index("    const c = square(({ f }) => rmSync(join(f, 'contracts'"); j=s.index("  });",i); s=s[:i]+s[j:]
s=sub(s,"DIR-4 the DNA must have been read, each line needs a delivery","DIR-4 each line needs a delivery"); s=sub(s,"delete p.genre_dna; ",""); s=sub(s,"/\\[DIR3\\]/.test(r.pending) && ","")
i=s.index("  await add('DIR-7 genre DNA"); j=s.index("  await add('DIR-11",i)
s=s[:i]+"""  await add('DIR-7 a film made when the direction read a genre DNA (film.json source.genre_dna, shots.json genre_dna) runs as it is, its library gone, to the same prompt', () => {
    const r = square(({ J, W }) => { const x = J('film.json'); x.source.genre_dna = { library: 'gone', roles: [{ id: 'GEN_A', role: 'main', version: '1.0', file: 'gone.md', sha256: '0' }] }; W('film.json', x);
      for (const s of ['EP01-S1-A', 'EP01-S1-B', 'EP01-S2-A', 'EP01-S3-A']) { const p = J(`segments/${s}/shots.json`); p.genre_dna = [{ id: 'GEN_A', ends: 'the last words' }]; W(`segments/${s}/shots.json`, p); } });
    must(r.exit === 0 && r.prompt === base.prompt && !/DNA/.test(r.brief + r.pending), r.pending);
  });
"""+s[j:]
i=s.index("  await add('DIR-11"); j=s.index("  await add(",i+20) if "  await add(" in s[i+20:] else None
k=s.index("  // ---- P2 (Owner",i)
b=s[i:k]
b=sub(b,"gives a new film director/1 with its genre DNA, and refuses a film whose DNA nobody named","gives a new film director/1; an old command with --dna still works and records nothing")
b=sub(b,"const run = (...a)","const run = (...a)")
b=sub(b," const before = readFileSync(fj, 'utf8');\n      must(run(d).status === 1 && readFileSync(fj, 'utf8') === before, 'refused, nothing written');\n      must(run('--dna', 'none', d).status === 0, 'none'); const j","\n      must(run(d).status === 0, 'plain'); const plain = readFileSync(fj, 'utf8'); writeFileSync(fj, JSON.stringify({ slug: 'a', segment: { max_s: 30 } }));\n      const old = run('--dna', 'none', d); must(old.status === 0 && /not used/.test(old.stdout) && readFileSync(fj, 'utf8') === plain, 'old command'); const j")
b=sub(b,"j.pipeline === 'director/1' && j.source.genre_dna.none","j.pipeline === 'director/1' && !j.source?.genre_dna")
s=s[:i]+b+s[k:]
wr('tests/director.mjs',s)
s=rd('tests/run-tests.mjs')
s=sub(s,"; the one process tools start is the Writer\\'s DNA reader'",", no process'")
s=sub(s,"'node:url', 'node:child_process'","'node:url'")
i=s.index("    ok(!/node:child_process/"); j=s.index("\n",i)+1; s=s[:i]+s[j:]
s=sub(s,", source: { ...fj.source, genre_dna: { none: true } }","")
s=sub(s,", f, '--dna', 'none', ...a]",", f, ...a]") if ", f, '--dna', 'none', ...a]" in s else sub(s,"f, '--dna', 'none', ...a","f, ...a")
s=sub(s,"free direction printed word for word, genre DNA from the Writer's library.","free direction printed word for word.")
wr('tests/run-tests.mjs',s)
