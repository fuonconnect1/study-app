# crop.ps1 が書き出した .gray を、余白を切って半分に縮め、16段階の灰色の軽いPNGにする
# 使い方：python figure.py （.grayの場所） （crop.ps1の出力） （画像の置き場所） （試験 例 R07F）
import sys,zlib,struct
d,sizes,out,exam=sys.argv[1:5]
def png(path,rows,w):
    raw=b''.join(b'\0'+bytes((r[i]<<4)|(r[i+1] if i+1<w else 15) for i in range(0,w,2)) for r in rows)
    ch=lambda t,b: struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,len(rows),4,0,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
for line in open(sizes,encoding='utf-8-sig'):
    n,w,h,st=map(int,line.split()); b=open(f'{d}/{n}.gray','rb').read()
    g=[b[y*st:y*st+w*3:3] for y in range(h)]
    H,W=h//2,w//2
    s=[[(g[2*y][2*x]+g[2*y][2*x+1]+g[2*y+1][2*x]+g[2*y+1][2*x+1])/4 for x in range(W)] for y in range(H)]
    s=[[15 if v>215 else 0 if v<60 else round((v-60)/155*15) for v in r] for r in s]
    ys=[y for y in range(H) if sum(v<8 for v in s[y])>1]; xs=[x for x in range(W) if sum(s[y][x]<8 for y in range(H))>1]
    y0,y1=max(0,ys[0]-6),min(H,ys[-1]+7); x0,x1=max(0,xs[0]-6),min(W,xs[-1]+7)
    rows=[r[x0:x1] for r in s[y0:y1]]
    png(f'{out}/{exam}-{n:02}.png',rows,x1-x0); print(n,x1-x0,y1-y0)
