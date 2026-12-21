# 使い方：python -X utf8 parse.py （ocr.jsonのあるフォルダ） 1 80 → raw.json を作り、1〜80問目を表示する
import json,re,sys,io
d=sys.argv[1]
pages=json.load(io.open(d+'/ocr.json',encoding='utf-8'))
def lines(p):
    ws=[w for l in p['lines'] for w in l['w']]; ws.sort(key=lambda w:w[2]+w[4]/2)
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

FIX=[('テータ','データ'),('プロック','ブロック'),('オプジェクト','オブジェクト'),('コンノヾイル','コンパイル'),('コンバイル','コンパイル'),('ボアソン','ポアソン'),('バルス','パルス'),('フア','ファ'),('ーっ','一つ'),('。こで','。ここで'),('プラウザ','ブラウザ'),('デバッガ','デバッガ'),('サーパー','サーバー'),('サーバ一','サーバー'),('ューザー','ユーザー'),('バケット','パケット'),('バスワード','パスワード'),('ディジタル','ディジタル'),('システム-','システム')]
def fix(t):
    for a,b in FIX: t=t.replace(a,b)
    t=re.sub(r'^こで','ここで',t)
    return t
V={'ア':'アァ','イ':'イィ','ウ':'ウゥ','エ':'エェ工'}
qs=[];cur=None
for p in pages:
    for L in lines(p):
        ws=L['w']
        if L['a']>p['h']*0.93: continue
        if ws[0][0]=='問' and ws[0][1]<250 and len(qs)<80:
            k=1
            while k<len(ws) and ws[k][1]<292: k+=1
            cur={'n':len(qs)+1,'page':p['page'],'q':'','c':[],'raw':join(ws[:k])}; qs.append(cur); ws=ws[k:]
            if not ws: continue
        if not cur or p['page']-cur['page']>1: continue
        part=[]
        def flush():
            global part
            if not part: return
            t=join(part)
            if cur['c']: cur['c'][-1]+=('' if not cur['c'][-1] or not newline else '')+t
            else: cur['q']+=('⏎' if part[0][1]>300 and cur['q'] or t[0] in '・〔(' else '')+t
            part=[]
        newline=True
        for j,w in enumerate(ws):
            before=999 if j==0 else w[1]-(ws[j-1][1]+ws[j-1][3])
            after=999 if j==len(ws)-1 else ws[j+1][1]-(w[1]+w[3])
            exp='アイウエ'[len(cur['c'])] if len(cur['c'])<4 else None
            if exp and w[0] in V[exp] and before>40 and after>18 and (j>0 or w[1]<325) and (cur['c'] or j==0):
                flush(); cur['c'].append(''); continue
            if before>45 and before<900: part.append([' ▯ ',w[1],0,0,0])
            part.append(w)
        flush()
for q in qs: q['q']=fix(q['q']); q['c']=[fix(c).strip(' ▯') for c in q['c']]
json.dump(qs,io.open(d+'/raw.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(qs),'選択肢が4つでない:',[q['n'] for q in qs if len(q['c'])!=4])
a,b=int(sys.argv[2]),int(sys.argv[3])
for q in qs:
    if a<=q['n']<=b: print(f"#{q['n']} p{q['page']} [{q['raw']}] {q['q']}\n  "+'\n  '.join(q['c']))
