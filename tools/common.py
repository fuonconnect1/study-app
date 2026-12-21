# 文字認識の読みちがいを直す共通の決まりと、問題データのファイルを作る関数
import io,json,re

PAIRS=[('テータ','データ'),('テジタル','デジタル'),('テーブ','テーブ'),('プロック','ブロック'),('プロッ⏎ク','ブロック'),('ブロッ⏎ク','ブロック'),
 ('オプジェクト','オブジェクト'),('コンノヾイ⏎ル','コンパイル'),('コンノヾイル','コンパイル'),('コンバイル','コンパイル'),('コンバイラ','コンパイラ'),('ボアソン','ポアソン'),('バルス','パルス'),
 ('フア','ファ'),('フオ','フォ'),('フイ','フィ'),('ーっ','一つ'),('一っ','一つ'),('プラウザ','ブラウザ'),('サーパー','サーバー'),('サーパ','サーバ'),('サーバ一','サーバー'),('ューザー','ユーザー'),('ューザ','ユーザ'),('ユユーザ','ユーザ'),
 ('バケット','パケット'),('バスワード','パスワード'),('キャパシテイ','キャパシティ'),('セキュリテイ','セキュリティ'),('ポトルネック','ボトルネック'),
 ('スルーブット','スループット'),('バフォーマンス','パフォーマンス'),('ニつ','二つ'),('それそれ','それぞれ'),('インテックス','インデックス'),('ネイテイプ','ネイティブ'),
 ('バッケージ','パッケージ'),('マネシメント','マネジメント'),('工ンティティ','エンティティ'),('工ラー','エラー'),('工クス','エクス'),('ィーサ','イーサ'),('ベルソナ','ペルソナ'),
 ('トボロジ','トポロジ'),('バラメータ','パラメータ'),('バリティ','パリティ'),('ホップ数','ホップ数'),('ディレクトリー','ディレクトリ'),('ポート一','ポート'),('サブネットマスク','サブネットマスク'),
 ('シミュレーシ⏎ョン','シミュレーション'),('インシテント','インシデント'),('アーキテクチャー','アーキテクチャ'),('コンビュータ','コンピュータ'),('スタック','スタック'),('ライプラリ','ライブラリ'),
 ('かっ，','かつ，'),('，かっ','，かつ'),('分かっ適切','分かつ適切'),('をもっこと','をもつこと'),('をもっときは','をもつときは'),('をもっコン','をもつコン'),
 ('サプネット','サブネット'),('べージ','ページ'),('へッダー','ヘッダー'),('ケープル','ケーブル'),('工ッジ','エッジ'),('ブロジェクト','プロジェクト'),('クリティカルバス','クリティカルパス'),('I。T','IoT'),('lP','IP'),
 ('べース','ベース'),('べナルティ','ペナルティ'),('モテル','モデル'),('osコマンド','OSコマンド'),('ocsp','OCSP'),('0S','OS'),('コーデイング','コーディング'),('デブロイ','デプロイ'),('ブルーグ','ブルーグ'),('プルーグ','ブルーグ'),('ディリー','デイリー'),('スペクテイプ','スペクティブ'),
 ('時問','時間'),('タンバ性','タンパ性'),('トランサクション','トランザクション'),('バレート図','パレート図'),('工コノミ','エコノミ'),('工スカ','エスカ'),('セキュアプート','セキュアブート'),('バーソナ','パーソナ'),('スーバー','スーパー'),('スカラブロ','スカラプロ'),('ドライプ','ドライブ'),('D。S','DoS'),('ldentified','Identified'),('lnternet','Internet'),('Fi le','File'),('Li nux','Linux'),('バターン','パターン'),('プリエンプテイプ','プリエンプティブ'),('ェアコン','エアコン'),('1/0回数','I/O回数'),('トランサクション','トランザクション'),('テープル','テーブル'),('テイメンジョン','ディメンション'),('N。SQL','NoSQL'),('ティスク','ディスク'),('アーカイプ','アーカイブ'),('プロープ','プローブ'),('サプクラス','サブクラス'),('工ンタ','エンタ'),('工ンジ','エンジ'),('工ミュ','エミュ'),('プランド','ブランド'),('1oT','IoT'),('工ッシ','エッジ'),('0penFlow','OpenFlow'),('m。d','mod'),('べイズ','ベイズ'),('べンダー','ベンダー'),('ニ次','二次'),('ー般的','一般的'),('テパイス','デバイス'),('パッファ','バッファ'),('スイツチ','スイッチ'),('プロードキャスト','ブロードキャスト'),('ェクスプロイト','エクスプロイト'),('ディープウエプ','ディープウェブ'),('ダーウイン','ダーウィン'),('RT0','RTO'),('RP0','RPO'),('EIectro','Electro'),('そここで，','そこで，'),('ビラミッド','ピラミッド'),('立っこと','立つこと'),('ー定','一定'),('ティープフェイク','ディープフェイク'),
 ('ティープラ','ディープラ'),('ァータ項','データ項'),('ァータ結','データ結'),('工デイタ','エディタ'),('テパッガ','デバッガ'),('べロシ','ベロシ'),('ロコミ','口コミ'),('ファプレス','ファブレス'),('せすに','せずに'),('ならす他','ならず他'),('えす粗','えず粗'),
 ('リノヾース','リバース'),('リ/ヾース','リバース'),('サーノヾ','サーバ'),('cooki e','cookie'),('ドバーティ','ドパーティ'),('トバーティ','トパーティ'),('マスカプル','マスカブル'),('メタポール','メタボール'),('ブロダクト','プロダクト'),('ブログラム','プログラム'),('ベネトレ','ペネトレ'),('プランチャ','ブランチャ'),('シッブ','シップ'),
 ('lnfra','Infra'),('lntel','Intel'),('lnte','Inte'),('lndica','Indica'),('lnfor','Infor'),('lT','IT'),('コーティネ','コーディネ'),('プレーンスト','ブレーンスト'),('を行っ。','を行う。'),('保っため','保つため'),('効かっ総','効かつ総'),('インターネント','インターネット'),('I矼','IoT'),('IOT','IoT'),('10Tデ','IoTデ'),('10Tシ','IoTシ'),('セキ=リティ','セキュリティ'),
 ('メモリインタリープ','メモリインタリーブ'),('オーパフロー','オーバフロー'),('パッシプ','パッシブ'),('演算ュニ','演算ユニ'),('べンダ','ベンダ'),('へッダ','ヘッダ'),('ファシリデータ','ファシリテータ'),('アダブタ','アダプタ'),('ライトスル一方','ライトスルー方'),('設置工リア','設置エリア'),('サププロ','サブプロ'),('マネジメントシステムー','マネジメントシステム－'),('マネジメントー指針','マネジメント－指針'),('ェコノミー','エコノミー'),('ェクストリーム','エクストリーム'),('丁ユー','デュー'),('ュニット','ユニット'),('ポード','ボード'),
 ('アポイダンス','アボイダンス'),('アポート','アボート'),('ロポット','ロボット'),('ボートフォリオ','ポートフォリオ'),('ベトリネット','ペトリネット'),('サービス・ノヾッケージ','サービス・パッケージ'),('ノヾ','パ'),('ペーシフ','ページフ'),('アダブタ','アダプタ'),('ブロダクト','プロダクト'),('ブログラム','プログラム'),('HITP','HTTP'),('VirtuaI','Virtual'),('DispIay','Display'),('VaIue','Value'),('スイッチングハプ','スイッチングハブ'),('ポットネ','ボットネ'),('アクテイプ','アクティブ'),('サプルーチン','サブルーチン'),('デマンドベージ','デマンドページ'),('ファイプフ','ファイブフ'),('に間い合','に問い合'),('ペーシフ','ページフ'),('ずっ製造','ずつ製造'),('残リーつ','残り一つ'),('つまリー方','つまり一方'),('ブラットフォ','プラットフォ'),
 ('スデータス','ステータス'),('業務時問','業務時間'),('/、ツシュ','ハッシュ'),('デイジタル','ディジタル'),('メディア','メディア'),('クラスター','クラスター'),('ヾ','ヾ')]

def clean(t):
    for a,b in PAIRS: t=t.replace(a,b)
    t=re.sub(r'⏎(?![・〔(])','',t)
    t=re.sub(r'(?<!こ)こで，','ここで，',t)
    t=re.sub(r'(?<=[。▯]) *▯? *ここで','ここで',t).replace('▯ここで','ここで')
    t=t.replace(' ▯ ','▯').replace('）▯','）').replace('⏎','\n')
    t=re.sub(r'(?<![A-Za-z])web','Web',t)
    t=re.sub(r'(?<=[ぁ-ん一-龥])リ(?=[ぁ-ん，。一-龥])','り',t).replace('ユユニット','ユニット')
    t=re.sub(r'を行$','を行う。',t); t=re.sub(r'はどれ$','はどれか。',t)
    t=re.sub(r'(\d), (\d{3})(?!\d)',r'\1,\2',t); t=re.sub(r'， +','，',t); t=re.sub(r' +，','，',t)
    t=re.sub(r'(?<=[A-Za-z0-9）)])十(?=[A-Za-z0-9(（])','＋',t)
    t=re.sub(r'(?<![A-Za-z])pc(?![A-Za-z])','PC',t); t=re.sub(r'(?<![A-Za-z])os(?![A-Za-z])','OS',t); t=re.sub(r'(?<![A-Za-z])Ip(?![A-Za-z])','IP',t)
    if len(re.findall('["“”]',t))%2==0:
        k=iter(range(999)); t=re.sub('["“”]',lambda m:'“”'[next(k)%2],t)
    return re.sub(r' +(?=（)','',t.replace('(','（').replace(')','）')).strip(' ▯\n')

# 出題の順に並ばない「技術戦略マネジメント」の問（技術開発・産学連携など）
TECH={'R05S-70','R05F-70','R06F-70','R04F-70','R03F-69','R03S-69','R03S-71','R02F-70','R01F-70'}

KIND={'Ｔ':'テクノロジ系','Ｍ':'マネジメント系','Ｓ':'ストラテジ系'}

def load(folder):
    raw={q['n']:{'q':q['q'],'c':q['c']} for q in json.load(io.open(folder+'/raw.json',encoding='utf-8'))}
    ans={int(n):(a,k) for n,a,k in re.findall(r'問 *(\d+) +([アイウエ]) +([ＴＭＳ])',io.open(folder+'/ans.txt',encoding='utf-8').read())}
    assert len(ans)==80
    return raw,ans

def write(code,Q,ans,subs,figures=(),choice_figures=(),columns={},root='C:/study-app'):
    """code は R07F など。subs は [(最後の問, 分野), …]。figures は図のある問、choice_figures は選択肢が図の問"""
    era={'R':'令和','H':'平成'}[code[0]]; year=int(code[1:3]); term={'S':'春期','F':'秋期'}[code[3]]
    exam='令和2年度10月' if code=='R02F' else f"{era}{'元' if code[:3]=='R01' else year}年度{term}"; site=f"{code[1:3]}_{'haru' if code[3]=='S' else 'aki'}"
    out=[]; warn=[]
    for n in range(1,81):
        q=Q[n]; assert len(q['c'])==4,(n,q)
        cols=columns.get(n,[]); assert all(len(c)==len(cols) for c in q['c']) if cols else all(isinstance(c,str) for c in q['c']),(n,q['c'])
        out.append({'id':f'{code}-{n:02}','exam':exam,'number':n,'category':KIND[ans[n][1]],'subcategory':'技術戦略マネジメント' if f'{code}-{n:02}' in TECH else next(s for m,s in subs if n<=m),
          'question':q['q'],'choices':q['c'],'answer':ans[n][0],'source':f'{exam} 応用情報技術者試験 午前 問{n}','hasFigure':n in figures,
          'choicesHaveFigure':n in choice_figures,'choiceColumns':cols,'url':f'https://www.ap-siken.com/kakomon/{site}/q{n}.html'})
        t=q['q']+'\n'+'\n'.join(c if isinstance(c,str) else '｜'.join(c) for c in q['c'])
        m=re.findall(r'.{0,8}(?:(?<!範)囲(?!む|ま|み)|[純▯⏎"\']|十(?!分|進|二|数)|工(?![場程作具事業数学])|ニ(?=[つ相乗])|(?<!こ)こで，|[ァ-ヶ]っ[ァ-ヶ]|せい$|[ØО]).{0,8}',t)
        if m: warn.append((n,m))
        if n not in choice_figures and any(not c for c in q['c']): warn.append((n,'空の選択肢'))
    io.open(f'{root}/js/data/{code}.js','w',encoding='utf-8',newline='\n').write(f'// @ts-check\n// 出典：{exam} 応用情報技術者試験 午前（IPA）。図は img に置き、表は文字にしてある\nQUESTIONS.push(\n'+''.join(json.dumps(x,ensure_ascii=False)+',\n' for x in out)+');\n')
    print(code,len(out),'図',len(set(figures)),'あやしい所:',warn)

class Fix:
    """1回分の直し。q は問題を丸ごと書きなおす、c は選択肢だけ、s は一部だけ"""
    def __init__(self,folder): self.folder=folder; self.Q,self.ans=load(folder); self.fig=[]; self.cfig=[]; self.cols={}; self.spec=[]; self.shade=[]
    def q(self,n,text,*choices,cols=None):
        self.Q[n]={'q':text,'c':[list(c) if isinstance(c,(list,tuple)) else c for c in choices] or self.Q[n]['c']}
        if cols: self.cols[n]=cols
    def c(self,n,*choices): self.Q[n]['c']=list(choices)
    def s(self,n,i,a,b):
        t=self.Q[n]['q'] if i=='q' else self.Q[n]['c'][i]; 
        if a not in t: print('直す所が見つからない:',n,i,a); return
        t=t.replace(a,b)
        if i=='q': self.Q[n]['q']=t
        else: self.Q[n]['c'][i]=t
    def figure(self,n,y0,y1,x0,x1,off=45,top=None,page=None,choices=False,shade=False):
        """sheet の画像の上での位置（切り抜きの左上から）。top と page は、見つからなかった問のとき"""
        r=next((x for x in json.load(io.open(self.folder+'/raw.json',encoding='utf-8')) if x['n']==n),{})
        y=(top if top is not None else r['y']-off); X=lambda v:int(180+v/.4114)
        self.spec.append(f"{n} {page or r['page']} {X(x0)} {int(y+y0/.4)} {min(2000,X(x1))-X(x0)} {int((y1-y0)/.4)}"); self.fig.append(n)
        if shade: self.shade.append(str(n))
        if choices: self.cfig.append(n); self.Q[n]['c']=['']*4
    def save(self,code,subs):
        import subprocess
        self.Q[80]['c'][3]=self.Q[80]['c'][3].split('〔')[0].strip('▯ ')
        write(code,self.Q,self.ans,subs,self.fig,self.cfig,self.cols)
        io.open(self.folder+'/figs.txt','w').write('\n'.join(self.spec)+'\n')
        r=subprocess.run(['powershell','-NoProfile','-ExecutionPolicy','Bypass','-File','C:/study-app/tools/crop.ps1',self.folder,self.folder+'/figs.txt'],capture_output=True,text=True,check=True)
        io.open(self.folder+'/sizes.txt','w').write(r.stdout)
        print(subprocess.run(['python','C:/study-app/tools/figure.py',self.folder,self.folder+'/sizes.txt','C:/study-app/img',code,','.join(self.shade)],capture_output=True,text=True,check=True).stdout.replace('\n','; '))
