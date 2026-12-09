# Ước lượng số trang 1 MB nguồn mỗi cửa sổ cần (mô phỏng lượt 1 của patcher.js)
import sys
b=open(sys.argv[1],'rb').read(); p=5
def vi():
    global p; v=0
    while True:
        c=b[p]; p+=1; v=v*128+(c&0x7f)
        if not c&0x80: return v
if b[4]&4: n=vi(); p+=n
CODE=[]
RUN,ADD,COPY,NOOP=0,1,2,3
CODE.append((RUN,0,0,NOOP,0,0))
for s in range(18): CODE.append((ADD,s,0,NOOP,0,0))
for m in range(9):
    CODE.append((COPY,0,m,NOOP,0,0))
    for s in range(4,19): CODE.append((COPY,s,m,NOOP,0,0))
for m in range(6):
    for a in range(1,5):
        for c in range(4,7): CODE.append((ADD,a,0,COPY,c,m))
for m in range(6,9):
    for a in range(1,5): CODE.append((ADD,a,0,COPY,4,m))
for m in range(9): CODE.append((COPY,4,m,ADD,1,0))
SH=int(sys.argv[2]); mx=0; tot=0; nw=0
while p<len(b):
    w=b[p]; p+=1; sl=sp=0
    if w&3: sl=vi(); sp=vi()
    vi(); tl=vi(); p+=1; dl=vi(); il=vi(); al=vi()
    if w&4: p+=4
    ip=p+dl; ap=p+dl+il; end=p+dl+il+al
    near=[0]*4; same=[0]*768; ns=0; tp=0; need=set()
    def rv(pos):
        v=0
        while True:
            c=b[pos]; pos+=1; v=v*128+(c&0x7f)
            if not c&0x80: return v,pos
    while tp<tl:
        code=CODE[b[ip]]; ip+=1
        for k in (0,3):
            t=code[k]
            if t==NOOP: continue
            sz=code[k+1]
            if sz==0: sz,ip=rv(ip)
            if t==COPY:
                m=code[k+2]; here=sl+tp
                if m==0: a,ap=rv(ap)
                elif m==1: a,ap=rv(ap); a=here-a
                elif m<6: a,ap=rv(ap); a+=near[m-2]
                else: a=same[(m-6)*256+b[ap]]; ap+=1
                near[ns]=a; ns=(ns+1)%4; same[a%768]=a
                if a<sl:
                    for pg in range((sp+a)>>SH, ((sp+min(sl,a+sz)-1)>>SH)+1): need.add(pg)
            tp+=sz
    p=end; nw+=1; mx=max(mx,len(need)); tot+=len(need)
print('page',1<<SH,'windows',nw,'max MB/window',mx*(1<<SH)/2**20,'avg MB',tot/nw*(1<<SH)/2**20)
