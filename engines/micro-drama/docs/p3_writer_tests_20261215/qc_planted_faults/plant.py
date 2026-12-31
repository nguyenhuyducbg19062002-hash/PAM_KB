import sys,pathlib
E=pathlib.Path(sys.argv[1])/'q/draft-1/episodes'
def ed(n,prs):
    p=E/f'ep{n:02d}.md'; s=p.read_bytes().decode('utf-8').replace('\r\n','\n')
    for o,w in prs:
        assert s.count(o)==1,(n,s.count(o),o[:60]); s=s.replace(o,w)
    p.write_bytes(s.encode('utf-8'))
def span(n,a,b,new):
    p=E/f'ep{n:02d}.md'; s=p.read_bytes().decode('utf-8').replace('\r\n','\n'); i=s.index(a); j=s.index(b,i); p.write_bytes((s[:i]+new+s[j:]).encode('utf-8'))
span(1,'## Scene 1','Through the tall windows','''## Scene 1
**INT. VIVIAN'S CAR — NIGHT**

Atlanta at night. Vivian BROOKS (38) drives home from the airport, a carry-on on the back seat. She checks the time and calls her office.

**VIVIAN** (into phone) "Hi, it's Vivian. I just landed. The conference was good. I'll send the receipts in the morning."

She turns onto Habersham Road, past a row of large houses, and slows at each stop sign. She finds a parking space down the street because there are many cars tonight.

## Scene 2
**EXT. HABERSHAM ROAD HOUSE — FRONT STEPS — NIGHT**

Vivian walks up with her carry-on. On the porch: cartons with her clothes, her wedding dress, her wedding photos with DAMON, a pad of yellow sticky flags. BREE BROOKS (29) is there with her phone.

''')
ed(1,[('## Scene 2\n**EXT. HABERSHAM ROAD HOUSE — FRONT DOOR — CONTINUOUS**','## Scene 3\n**EXT. HABERSHAM ROAD HOUSE — FRONT DOOR — CONTINUOUS**')])
ed(2,[('She slips the staff key into her pocket.','She sets the staff key down on the porch rail.'),('"I\'ll keep the key. Someone in this family is going to need it."','"Keep your key. Someone in this family is going to need it."'),('Then she wipes her face, touches the key in her pocket, and starts the car.','Then she wipes her face and starts the car.'),('nothing signed and the staff key in her pocket.','nothing signed.')])
ed(3,[('**CELESTE** "You own the house they threw you out of. The one you spent three years building. And he still thinks I bought this company from you."','**CELESTE** "As you know, you founded this company thirteen years ago, five years before your marriage. Then, the week of the wedding, you told Damon that you had sold it to me, because you did not want him to feel smaller than you. In reality you are still the sole owner, I am only the president, and you own the house they threw you out of, which took you three years to build."'),('**VIVIAN** "Because I told him you did. The week of our wedding."','**VIVIAN** "Yes. And Damon does not know any of this, which is why he believes he is the owner."')])
span(4,'For a second he looks at the flags.','> 🎣','''Damon looks at the flags. He lowers his voice.

**DAMON** "You're right. I probably should have read more of it. I know this is hard on you, and I'm sorry about the other night."

He nods to Celeste and to the staff, and leaves through the glass doors.

''')
ed(4,[('> 🎣 End Hook: Damon storms out vowing she\'ll sign on her knees and calls Sienna to start her plan.','> 🎣 End Hook: Damon leaves without the signature.')])
ed(5,[('Characters: Sienna, Loretta, Damon, Bree, Vivian, Celeste','Characters: Sienna, Loretta, Damon, Bree, Vivian')])
ed(8,[('Est. Runtime: ~1.9 min','Est. Runtime: ~1.6 min')])
ed(10,[('"Nope. The help uses the service door." (louder, to the line) "And arrested help isn\'t on the list at all."','"You don\'t belong here, Vivian. You should leave."'),('"Oh, look. The woman who wasn\'t enough for this family."','"Vivian, you don\'t belong here. You should go home."'),('"Somebody hand her a tray. She always did look more comfortable holding one."','"She doesn\'t belong here. She should leave."')])
span(11,'The applause dies in pieces.','> 🎣','''Vivian explains the rest of the contract to the room: the owner's written instruction that was never given, and the termination that took effect at midnight. Damon tries several arguments and each one fails. Celeste arrives and confirms that Vivian is the real owner. Everyone in the hall understands that Damon has been lying for years, and he is humiliated.

Across the hall, Mr. Ellis sets down his clipboard and walks straight toward them.

''')
