def ed(p,prs):
    s=open('rm/'+p,'rb').read().decode('utf-8')
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a[:60]); s=s.replace(a,b)
    open('rm/'+p,'wb').write(s.encode('utf-8'))
r=open('rm/README.md','rb').read().decode('utf-8'); i=r.index('- **Genre DNA** lives'); j=r.index('\n',i)+1
ed('README.md',[("routes, platforms, where the genre DNA library is","routes, platforms"),("# scenes, route, clips, genre DNA","# scenes, route, clips"),(r[i:j],"- **No genre DNA here.** Genre is the Writer's: what it gives the film is already in the script, the characters and the Scene Intent. The director reads those and the scene's brief.\n")])
for p in('CLAUDE.md','AGENTS.md'): ed(p,[(" Genre DNA is registered only in the Writer's `genres/DNA INDEX.md`: never list DNA here."," No step reads a genre DNA: genre is the Writer's, and reaches the film through the script.")])
for d in('.claude','.agents'):
    p=d+'/skills/chay-pipeline/SKILL.md'; s=open('rm/'+p,'rb').read().decode('utf-8'); a=s.index(') và chép DNA thể loại cùng vai trò'); b=s.index('hoặc `--dna none`.',a)+len('hoặc `--dna none`.')
    ed(p,[("- `production_preset` đưa mọi scene vào phim, đặt route","- `production_preset` đưa mọi scene vào phim và đặt route"),(s[a:b],")."),("cả kịch bản và các DNA thể loại mà brief nêu","cả kịch bản và hồ sơ nhân vật"),("chỉ đọc sổ tay, kịch bản và DNA một lần","chỉ đọc sổ tay và kịch bản một lần")])
