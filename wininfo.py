import sys
b=open(sys.argv[1],'rb').read(); p=5
hdr=b[4]
if hdr&4:
    def vi():
        global p; v=0
        while True:
            c=b[p]; p+=1; v=v*128+(c&0x7f)
            if not c&0x80: return v
    n=vi(); p+=n
def vi():
    global p; v=0
    while True:
        c=b[p]; p+=1; v=v*128+(c&0x7f)
        if not c&0x80: return v
n=0; segs={}; maxseg=0
while p<len(b):
    w=b[p]; p+=1; sl=sp=0
    if w&3: sl=vi(); sp=vi()
    vi(); tl=vi(); p+=1; dl=vi(); il=vi(); al=vi()
    if w&4: p+=4
    p+=dl+il+al; n+=1; maxseg=max(maxseg,sl); segs[(sp,sl)]=segs.get((sp,sl),0)+1
print('windows',n,'max seg',maxseg,'distinct segs',len(segs))
print(sorted(segs.items())[:10])
