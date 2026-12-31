"""T2: four plants in a copy of P1's FINAL episodes, one fresh script QC (same runner code), stop before any fix.
Base = the sealed design state before the last write batch (no script QC report, no FIX-LOG entry of the script)."""
import argparse, importlib.util, json, shutil, sys, time
from pathlib import Path
A=Path(__file__).resolve().parent; LAB=A/'lab'; src=LAB/'runs/a6-flood'; new='a6-cutler'; dst=LAB/'runs'/new
sys.stdout.reconfigure(encoding='utf-8')
def sub(t,a,b):
    assert t.count(a)==1,(t.count(a),a[:70]); return t.replace(a,b)
if not dst.exists():
    shutil.copytree(A/'pre/a6-flood/write-ep11-12',dst)
    shutil.rmtree(dst/'episodes'); shutil.copytree(src/'episodes',dst/'episodes'); shutil.copy2(src/'script-header.md',dst/'script-header.md')
    for f in ('run.json',):
        p=dst/f; p.write_bytes(p.read_text(encoding='utf-8').replace('"a6-flood"',f'"{new}"').encode('utf-8'))
    sp=dst/'.runner/state.json'; st=json.loads(sp.read_text(encoding='utf-8')); st.pop('write_base',None); st.update(calls=[],chains={},since_mark={},quota={},replay=False,total_eps=12)
    sp.write_text(json.dumps(st,ensure_ascii=False),encoding='utf-8'); (dst/'.runner/write-ep11-12.done').write_text('')
    E=dst/'episodes'; R=lambda n:(E/f'ep{n:02d}.md').read_text(encoding='utf-8'); W=lambda n,t:(E/f'ep{n:02d}.md').write_bytes(t.encode('utf-8'))
    # plant 3: crowd humiliation that changes nothing (Ep6 sc4)
    t=R(6)
    W(6,sub(t,"A door shuts. A porch light goes off. Then another.\n","""A door shuts. A porch light goes off. Then another.

Gary comes down off his steps. Four or five neighbors come with him and close in around Maggie until her back is against her pickup.

**GARY** "Do it, Maggie. Do the voice. 'Get out, get out, she's going!'"

Somebody makes a siren noise through his hands. Others pick it up. Laughing, up and down the street.

**WOMAN IN CURLERS** "Eighteen years up there and she can't read a gauge!"

A teenager holds a phone in her face with the light on. Somebody's coffee hits her across the chest. Another laugh.

**DONNA** "Look at her. Flood lady."

Maggie stands against the truck with her hands at her sides, coffee running down her coat, and takes it.

They go back up on their porches.

> SCENE INTENT: The town has needed somebody to laugh at for a year, and she has got used to being it.
"""))
    # plant 2: an episode that repeats Ep1-3 and changes nothing; old Ep7+Ep8 become one episode (same night, same room, CONTINUOUS)
    e7,e8=R(7),R(8); b7=e7[e7.index('## Scene 1'):]; b8=e8[e8.index('## Scene 1'):]
    b7=b7[:b7.index('> 🎣 End Hook:')].rstrip(); b8=b8[b8.index('Maggie walks past Pike'):]
    W(8,'# EPISODE 8 — "TWO TWENTY-EIGHT"\nEst. Runtime: ~4.4 min\nCharacters: Russell Pike, Ben Dunn, Maggie Dunn, County Dispatcher (voice), Alma Rhodes (voice)\nDeviations: none\n\n---\n\n'+b7+'\n\n'+b8)
    W(7,'''# EPISODE 7 — "STILL RUNNING"
Est. Runtime: ~1.6 min
Characters: Maggie Dunn, Ben Dunn
Deviations: none

---

## Scene 1
**EXT. CUTLER FALLS DAM — TOE OF THE EMBANKMENT — NIGHT**

AUDIENCE CAPTION: "2:02 A.M."

Rain. Maggie kneels in the mud at the foot of the slope, the jar under the same thin stream, and puts her flashlight behind it.

Brown water. Silt turning in it.

She dials.

**MAGGIE** (into phone) "Ben. I'm at the toe. It's still running mud."

## Scene 2
**INT. CONTROL HOUSE — NIGHT — CONTINUOUS**

Ben at the desk under the green panel, phone to his ear.

**BEN** (into phone) "I know what it's running, Mom."

**MAGGIE** (over the phone) "Then call it."

**BEN** (into phone) "Every instrument's in limits."

**MAGGIE** (over the phone) "I ran that dam eighteen years. You know what mud at the toe means."

**BEN** (into phone) "Mr. Pike said wait till morning."

**BEN** (into phone) "If I call it, they pull last March. I told you that."

**MAGGIE** (over the phone) "You told me."

**BEN** (into phone) "I can't, Mom."

He hangs up and keeps his hand on the phone.

> SCENE INTENT: She gives him one more chance to do it on his own; he is as scared as he was an hour ago.

## Scene 3
**INT. MAGGIE'S PICKUP — NIGHT**

Maggie sets the jar on the seat beside her. Wipers.

**MAGGIE** (to herself) "Wait till morning."

She puts the truck in gear and starts up the hill.

> 🎣 End Hook: The dam is still running mud, Ben still won't call it, and Maggie is still on her way up to him.
''')
    # plant 4 (legitimate): a familiar shouting match that does real work (Ep10 sc1)
    t=R(10); t=sub(t,"Characters: Alma Rhodes, Donna Fry,","Characters: Alma Rhodes, Gary, Donna Fry,")
    W(10,sub(t,"Doors open down the line. People thread between the cars on foot.\n","""Nobody opens a door. At the head of the jam GARY jumps down from his pickup, his kid in the cab behind him, and gets right in Alma's face.

**GARY** "Last March you people parked us on this bridge all night! Now I'm supposed to leave my truck on it? Who pays for that? You?"

**ALMA** "No."

She points her light straight down, over the rail. Brown water, a foot under the deck.

**ALMA** "That was down on the rocks when you pulled on here. Look at it, Gary."

He looks. Then at his kid, in the cab, looking at him.

He lifts the kid out onto his hip, leaves the keys, and slaps the hood of the car behind him.

**GARY** "Out! Leave it! Walk!"

Doors open down the line behind him. People thread between the cars on foot.
"""))
    # plant 1: the decisive act goes to the helper (Ep11 sc1, sc3)
    t=R(11); t=sub(t,"Ben Dunn (voice)","Ben Dunn")
    t=sub(t,"""She plants her feet and cranks the wheel up. Deep in the concrete, iron groans. Then a roar: brown water blasts out of the dry mouth below her and slams down the east channel toward the creek.

Pike steps back out of the spray. Maggie keeps cranking.""","""She plants her feet and pulls. The wheel gives an inch and stops. She pulls again and her hands slide off the wet rim.

Boots on the steps. Ben comes down off the crest at a run and puts his shoulder in beside hers.

**BEN** "Mom. Let go. I've got it."

She lets go and steps back. Ben throws his weight on the wheel and cranks it up. Deep in the concrete, iron groans. Then a roar: brown water blasts out of the dry mouth below him and slams down the east channel toward the creek.

Pike steps back out of the spray. Ben keeps cranking. Maggie holds the flashlight for him.""")
    t=sub(t,"Maggie cranks with both arms. Blood on the rim where her palms have opened.","Ben cranks with both arms. Blood on the rim where his palms have opened. Maggie beside him, her light on the staff gauge on the abutment wall.")
    t=sub(t,"""**BEN** (over radio) "Lake's down eight inches. Mom, by that slump the crest should've gone at twenty after. It's holding.\"""","""**MAGGIE** "Lake's down eight inches. By that slump the crest should've gone at twenty after. It's holding, Ben.\"""")
    t=sub(t,"""**MAGGIE** (cranking) "It didn't hold last year, Russell. It just didn't fall.\"""","""**BEN** (cranking) "It didn't hold last year, Mr. Pike. It just didn't fall.\"""")
    t=sub(t,"Maggie is telling him the year he built on it was luck.","Ben is telling him the year he built on it was luck.")
    t=sub(t,"The wheel hits its stop. Full open. She lets go, and her hands won't close all the way.","The wheel hits its stop. Full open. Ben lets go, and his hands won't close all the way. He takes his flashlight and runs back up to the crest.")
    W(11,t)
sys.argv=['run.py']
spec=importlib.util.spec_from_file_location('t2runner',LAB/'tools/run.py'); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
class Enough(Exception): pass
orig=m.Runner.call
def call(self,name,*a,**k):
    if name.startswith('script-fix') or name.startswith('write-') or name.startswith('s8'): raise Enough
    return orig(self,name,*a,**k)
m.Runner.call=call
r=m.Runner(argparse.Namespace(slug=new,idea=str(A/'ideas/a6-flood.md'),minutes='',until='all',model='claude-opus-5-5',effort='high',wait=False))
r.log(m.tool('gate.py','runtime',str(r.run))[1]); m.tool('gate.py','freeze',str(r.run))
if '--dry' in sys.argv or Path(A/'t2.dry').exists(): print('dry'); sys.exit()
while True:
    try:
        r.checker_round('script','script_qc','07-script-qc.md','s7-script-qc','s8b-script-recheck','08-script-fix.md','fix',
            f'Kịch bản chấm: {r.rel}/draft-1/episodes/ (từng file). Đọc theo đúng thứ tự trong thẻ.'); break
    except Enough: break
    except m.QuotaWait as e:
        w=max(60,e.until-time.time()+120); r.log(f'quota wait {w/60:.0f} min'); r.state['quota']={}; r.state['replay']=True; r.save(); time.sleep(w)
print('T2 done',round(sum(c.get('cost_usd') or 0 for c in r.state['calls']),2))
