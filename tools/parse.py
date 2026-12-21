# 使い方：python -X utf8 parse.py （ocr.jsonのあるフォルダ） 1 80 → raw.json を作り、1〜80問目を表示する
# 「▯」は広い空き（読めなかった文字や表のことが多い）
import json,re,sys,io
d=sys.argv[1]
pages=json.load(io.open(d+'/ocr.json',encoding='utf-8-sig'))
from common import clean
def lines(p):
    ws=[w for l in p['lines'] for w in l['w'] if w[1]>150]; ws.sort(key=lambda w:w[2]+w[4]/2)
    out=[]
    for w in ws:
        c=w[2]+w[4]/2
        # 小さい記号（、。・）は中心がずれるので、行の範囲に入っていれば同じ行
        for L in reversed(out[-3:]):
            if L['a']-12<=c<=L['b']+12: L['w'].append(w); 
            else: continue
            if w[4]>22: L['a']=min(L['a'],w[2]+8); L['b']=max(L['b'],w[2]+w[4]-8)
            break
        else: out.append({'a':w[2]+min(8,w[4]/4),'b':w[2]+w[4]-min(8,w[4]/4),'w':[w]})
    for L in out: L['w'].sort(key=lambda w:w[1])
    out.sort(key=lambda L:L['a']); return out
def join(ws):
    s='';prev=None
    for w in ws:
        t=w[0]
        if prev and re.search(r'[A-Za-z0-9,.)]$',s) and re.match(r'[A-Za-z0-9(]',t) and w[1]-(prev[1]+prev[3])>9: s+=' '
        s+=t; prev=w
    s=re.sub(r'(?<![0-9A-Za-z]),|,(?![0-9A-Za-z ])','，',s)
    s=s.replace('テータ','データ')
    return s

V={'ア':'アァ','イ':'イィ','ウ':'ウゥ','エ':'エェ工'}
qs=[];cur=None;x0=217
for p in pages:
    LS=[L for L in lines(p) if L['a']<=p['h']*0.93 and not (len(L['w'])<=3 and all(w[4]<20 for w in L['w']))]
    for li,L in enumerate(LS):
        ws=L['w']
        if ws[0][0]=='問' and ws[0][1]<330 and len(qs)<80 and len(ws)>2 and (ws[1][0].isdigit() or ws[0][1]<x0+25):
            x0=ws[0][1]; k=1
            while k<len(ws) and ws[k][1]<x0+75: k+=1
            r=re.sub(r'\D','',join(ws[:k])); last=qs[-1]['n'] if qs else 0; no=int(r) if r and last<int(r)<=last+3 else last+1
            cur={'n':no,'page':p['page'],'y':ws[0][2],'q':'','c':[],'raw':join(ws[:k])}; qs.append(cur); ws=ws[k:]
            if not ws: continue
        if not cur or p['page']-cur['page']>1: continue
        rel=ws[0][1]-x0; C=cur['c']; part=[]
        def flush():
            global part
            if not part: return
            t=join(part)
            if C: C[-1]+=t
            else: cur['q']+=('⏎' if cur['q'] and (rel>84 or t[0] in '・〔(') else '')+t
            part=[]
        later=any(X['w'][0][0] in V['イ'] and X['w'][0][1]-x0<100 for X in LS[li+1:li+4])
        head=ws[0][0]
        if len(C)<4 and 138<=rel<=175 and (C or later): C.append('')          # 頭の文字が読めなかった
        elif not C and rel>200 and head in V['イ']: C.append('')               # 横に並んだ選択肢で、アが読めなかった
        for j,w in enumerate(ws):
            before=999 if j==0 else w[1]-(ws[j-1][1]+ws[j-1][3])
            after=999 if j==len(ws)-1 else ws[j+1][1]-(w[1]+w[3])
            exp='アイウエ'[len(C)] if len(C)<4 else None
            ok=False
            if exp and w[0] in V[exp]:
                if j==0: ok=65<=rel<=100 and (after>18 or len(C)>0) or (len(C)==1 and rel>200)
                else: ok=before>40 and len(C)>0 and (after>14 or before>90)
            if ok: flush(); C.append(''); continue
            if before>45 and before<900: part.append([' ▯ ',w[1],0,0,0])
            part.append(w)
        flush()
for q in qs: q['q']=clean(q['q']); q['c']=[clean(c) for c in q['c']]
json.dump(qs,io.open(d+'/raw.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(qs),'ない問:',sorted(set(range(1,81))-{q['n'] for q in qs}),'番号ちがい:',[(q['n'],q['raw']) for q in qs if q['raw'].replace(' ','')!=f"問{q['n']}"],'選択肢が4つでない:',[q['n'] for q in qs if len(q['c'])!=4])
bad=[q['n'] for q in qs if len(q['c'])!=4 or any(not c for c in q['c'])]
a,b=int(sys.argv[2]),int(sys.argv[3])
for q in qs:
    if a<=q['n']<=b and q['n'] not in bad: print(f"#{q['n']} "+q['q'].replace('\n','⏎')+'\n '+'\n '.join(q['c']))

# 選択肢が読めなかった問と、見つからなかった問の場所（sheet.ps1 で画像にまとめて見る）
H={p['page']:p['h'] for p in pages}
with io.open(d+'/crops.txt','w',encoding='utf-8') as f:
    extra=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else []
    for i,q in enumerate(qs):
        nx=qs[i+1] if i+1<len(qs) else None
        end=nx['y'] if nx and nx['page']==q['page'] else int(H[q['page']]*.93)
        if q['n'] in (extra or bad): f.write(f"{q['n']} {q['page']} {max(0,q['y']-45)} {end-q['y']}\n")
        if not extra and nx and nx['n']!=q['n']+1:
            pg=nx['page']; f.write(f"{q['n']+1} {pg} 200 {nx['y']-200}\n" if nx['page']!=q['page'] else f"{q['n']+1} {pg} {q['y']} {nx['y']-q['y']}\n")
