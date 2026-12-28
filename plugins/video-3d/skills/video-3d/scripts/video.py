#!/usr/bin/env python3
"""Rode dentro da pasta do vídeo.
  video.py novo PASTA        cria a pasta com o motor e um cenas.js de partida
  video.py conferir          passa as cinco regras; só libera a gravação se passar
  video.py fotos [t ...]     folha.jpg com 3 quadros por cena (ou os segundos pedidos)
  video.py gravar [--tempo 240]  grava em 1080x1920; se o tempo acabar, rode de novo que continua
  video.py som               refaz só o som do vídeo já gravado
  video.py capa SEGUNDO      salva capa.jpg em tamanho cheio"""
import sys;sys.dont_write_bytecode=True
import os,json,base64,subprocess,time,socket,hashlib,shutil,re,threading
from pathlib import Path
AQUI=Path(__file__).resolve().parent;sys.path.insert(0,str(AQUI));FPS=30
def navegador():
    try:from playwright.sync_api import sync_playwright
    except ImportError:
        subprocess.run([sys.executable,'-m','pip','install','-q','--break-system-packages','playwright'],check=True);from playwright.sync_api import sync_playwright
    return sync_playwright
class Palco:
    def __init__(s,k=1):
        with socket.socket() as c:c.bind(('127.0.0.1',0));s.porta=c.getsockname()[1]
        s.srv=subprocess.Popen([sys.executable,'-m','http.server',str(s.porta),'--bind','127.0.0.1'],stdout=-3,stderr=-3);s.k=k
    def __enter__(s):
        for _ in range(100):
            try:socket.create_connection(('127.0.0.1',s.porta),.2).close();break
            except OSError:time.sleep(.1)
        s.pw=navegador()().start();a=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']
        try:s.b=s.pw.chromium.launch(args=a)
        except Exception:
            exe=next((x for x in map(shutil.which,('chromium','chromium-browser','google-chrome'))if x),None)
            if exe:s.b=s.pw.chromium.launch(args=a,executable_path=exe)
            else:subprocess.run([sys.executable,'-m','playwright','install','--with-deps','chromium'],check=True);s.b=s.pw.chromium.launch(args=a)
        s.p=s.b.new_page();s.erros=[];s.p.on('console',lambda m:m.type=='error' and 'favicon' not in m.text and s.erros.append(m.text[:600]));s.p.on('pageerror',lambda e:s.erros.append(str(e)[:600]))
        s.p.goto(f'http://127.0.0.1:{s.porta}/index.html?k={s.k}');s.p.wait_for_function('window.pronto||window.falhou',timeout=90000)
        if s.p.evaluate('!!window.falhou'):print('ERRO em cenas.js:\n'+'\n'.join(s.erros));s.__exit__();sys.exit(1)
        return s
    def foto(s,t):return base64.b64decode(s.p.evaluate('t=>window.foto(t)',t).split(',')[1])
    def __exit__(s,*a):
        for f in(lambda:s.b.close(),lambda:s.pw.stop(),lambda:s.srv.kill()):
            try:f()
            except Exception:pass
def dados(p):
    fonte=Path('cenas.js').read_text(encoding='utf-8');topo=fonte.split('export default')[0]
    d=p.p.evaluate('()=>({cenas:window.CENAS,dur:window.DUR,sons:window.sons(),leg:window.LEGENDAS,pal:window.PALAVRAS})');d['topo']=topo;return d
def pixels(j,w=36,h=64):return subprocess.run(['ffmpeg','-v','error','-i','-','-vf',f'crop=iw:ih*0.62:0:0,scale={w}:{h},format=gray','-f','rawvideo','-'],input=j,stdout=-1,check=True).stdout
def dif(a,b):return sum(abs(x-y)for x,y in zip(a,b))/len(a)
def conferir():
    import som
    ruim,av=[],[];limpa=lambda s:re.sub(r'[^\w ]','',s.lower()).strip()
    try:v=json.loads(Path('voz.json').read_text())
    except FileNotFoundError:v={}
    if not v.get('ok') or v.get('sha')!=hashlib.sha256(Path('narracao.wav').read_bytes()).hexdigest() if Path('narracao.wav').exists() else True:ruim.append('Regra 1, voz testada antes: rode voz.py testar e resolva os problemas')
    with Palco(.5) as p:
        d=dados(p);C=d['cenas'];fala=[w[0]for w in d['pal']]
        pr=p.p.evaluate("async()=>{const m=await import('./cenas.js');return m.default.promessa||''}")
        tx=limpa(' '.join(fala));alvo=limpa(pr)
        if not alvo or alvo not in tx:ruim.append('Regra 2, começo com promessa: preencha "promessa" com a frase falada que diz o que a pessoa ganha')
        else:
            i=len(tx[:tx.index(alvo)].split());t=d['pal'][i][1]
            if t>10:ruim.append(f'Regra 2, começo com promessa: ela só aparece aos {t:.0f} s; traga para os 10 primeiros')
        vistos={}
        print(f'{len(C)} cenas, {d["dur"]:.1f} s\n')
        for n,c in enumerate(C,1):
            ws=[w[0]for w in d['pal']if c['ini']-.05<=w[1]+(.08 if n>1 else 0)and w[1]<c['fim']-.05];D=c['fim']-c['ini'];o=limpa(c.get('objeto')or'');m=(c.get('movimento')or'').strip()
            print(f'{n:2} {c["ini"]:5.1f}-{c["fim"]:5.1f}  {c.get("objeto")} | {m} | {" ".join(ws)}')
            if not o:ruim.append(f'Cena {n}: diga o "objeto"')
            elif o in vistos:ruim.append(f'Regra 3, sem repetir imagem: "{o}" já aparece na cena {vistos[o]} e volta na {n}')
            vistos.setdefault(o,n)
            if len(ws)>18 or D>7:ruim.append(f'Regra 4, uma frase, um objeto: cena {n} tem {len(ws)} palavras e {D:.1f} s; divida')
            if D<.9:av.append(f'Cena {n} dura só {D:.1f} s; talvez não dê para ler')
            if not m or re.search(r'\be\b|,|\+',m):ruim.append(f'Regra 5, um movimento por cena: cena {n} precisa de um só ("{m}")')
        F=[]
        for n,c in enumerate(C,1):
            D=c['fim']-c['ini'];q=[pixels(p.foto(c['ini']+D*k))for k in(.3,.5,.85,.7,.95)];F.append(q[1])
            if max(dif(q[0],q[1]),dif(q[1],q[2]),dif(q[0],q[2]))<.5:ruim.append(f'Cena {n} está parada na tela: o movimento não aparece')
            if D>1.6 and dif(q[3],q[4])<.35:av.append(f'Cena {n} fica quase parada no fim: estique o movimento até perto do corte')
            lg=p.p.evaluate('t=>window.largura(t)',c['ini']+D*.6)
            if lg>1.12:av.append(f'Cena {n} passa das laterais da tela em {(lg-1)*100:.0f}%: afaste a câmera (z x {lg:.2f}) ou diminua o objeto. Se for de propósito, tudo bem')
            if max(q[1])<70:ruim.append(f'Cena {n} está quase preta: objeto fora do quadro ou muito longe')
        for a in range(len(F)):
            for b in range(a+1,len(F)):
                if dif(F[a],F[b])<3:av.append(f'Cenas {a+1} e {b+1} estão muito parecidas na tela')
        for t,n_,_ in d['sons']:
            if n_ not in som.NOMES:ruim.append(f'Som "{n_}" não existe. Use: {", ".join(som.NOMES)}')
        if p.erros:ruim+=['Erro na página: '+e for e in p.erros[:4]]
    if av:print('\nAvisos:\n'+'\n'.join(' - '+a for a in av))
    if ruim:print('\nREPROVADO:\n'+'\n'.join(' - '+a for a in ruim))
    else:print('\nAs cinco regras passaram.')
    return not ruim
def fotos(ts):
    Path('_f').mkdir(exist_ok=True);[f.unlink()for f in Path('_f').glob('*')]
    with Palco(1) as p:
        d=dados(p)
        if not ts:ts=[c['ini']+(c['fim']-c['ini'])*k for c in d['cenas']for k in(.12,.5,.88)]
        for i,t in enumerate(ts):Path(f'_f/{i:03}.jpg').write_bytes(p.foto(t))
    col=6 if len(ts)>3 else len(ts);lin=-(-len(ts)//col);w=300 if len(ts)>3 else 540
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','1','-i','_f/%03d.jpg','-vf',f'scale={w}:-2,tile={col}x{lin}:padding=6','-frames:v','1','-update','1','folha.jpg'],check=True);shutil.rmtree('_f')
    print('folha.jpg pronta. Quadros, da esquerda para a direita:',', '.join(f'{t:.1f}s'for t in ts))
def enc(f):return subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-','-vf','scale=out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','veryfast','-video_track_timescale','15360',f],stdin=-1)
def partes(d):
    """blocos de até 60 quadros; o nome carrega a assinatura da cena, então só o que mudou é refeito"""
    motor=b''.join(f.read_bytes()for f in[Path('motor/motor.js')]);tot=round(d['dur']*FPS);L=[]
    for n,c in enumerate(d['cenas']):
        a=round(c['ini']*FPS);b=tot if n==len(d['cenas'])-1 else round(c['fim']*FPS)
        for i in range(a,b,60):
            j=min(b,i+60);leg=[g for g in d['leg']if i/FPS-6<g[0]<j/FPS]
            h=hashlib.sha1(motor+json.dumps([d['topo'],d['src'][n],c['ini'],c['fim'],d['dur'],leg,d['cfg']],sort_keys=True).encode()).hexdigest()[:10];L.append((i,j,f'partes/{i:05}_{j:05}_{h}.mp4'))
    return L
def dados_g(p):
    d=dados(p);x=p.p.evaluate("async()=>{const m=(await import('./cenas.js')).default;return{src:m.cenas.map(c=>String(c.monta)+String(c.anda)),cfg:JSON.stringify([m.cores,m.destaques])}}");d.update(x);return d
def trabalha(r,ate):
    gasto=0
    with Palco(1.5) as p:
        for k,(i,j,f) in enumerate(partes(dados_g(p))):
            if k%2!=r or Path(f).exists():continue
            if time.time()+gasto>ate:return
            ini=time.time();e=enc(f+'.tmp.mp4')
            for q in range(i,j):e.stdin.write(p.foto(q/FPS+1e-4))
            e.stdin.close()
            if e.wait()==0:os.replace(f+'.tmp.mp4',f)
            gasto=max(gasto,time.time()-ini)
        if p.erros:print('Erros na página:',p.erros[:3])
def junta_som():
    import som
    d=json.loads(Path('cenas.json').read_text());som.mixa('video_mudo.mp4','video_final.mp4',d['dur'],d['sons'],[c['ini']for c in d['cenas'][1:]])
    print(f'video_final.mp4 pronto: {d["dur"]:.1f} s, {Path("video_final.mp4").stat().st_size/1e6:.1f} MB, 1080x1920')
def gravar(tempo):
    ate=time.time()+tempo
    if not conferir():sys.exit('\nGravação bloqueada. Corrija os itens acima.')
    Path('partes').mkdir(exist_ok=True)
    with Palco(.25) as p:d=dados_g(p)
    L=partes(d);bons={f for*_,f in L};[f.unlink()for f in Path('partes').glob('*')if str(f)not in bons]
    ps=[subprocess.Popen([sys.executable,__file__,'_t',str(r),str(ate)])for r in(0,1)];[x.wait()for x in ps]
    falta=[f for*_,f in L if not Path(f).exists()]
    if falta:print(f'\nPARCIAL: {len(L)-len(falta)} de {len(L)} partes gravadas. Rode "gravar" de novo para continuar.');sys.exit(3)
    Path('partes/lista.txt').write_text(''.join(f"file '{Path(f).name}'\n"for*_,f in L));subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','partes/lista.txt','-c','copy','video_mudo.mp4'],check=True)
    Path('cenas.json').write_text(json.dumps({k:d[k]for k in('cenas','dur','sons')},ensure_ascii=False));junta_som()
def novo(pasta):
    p=Path(pasta);p.mkdir(parents=True,exist_ok=True);shutil.copytree(AQUI.parent/'motor',p/'motor',dirs_exist_ok=True);shutil.move(p/'motor/index.html',p/'index.html')
    for a in('cenas.js','roteiro.txt'):
        if not(p/a).exists():shutil.copy(AQUI.parent/'exemplo'/a,p/a)
    print('Pasta criada:',p.resolve())
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['novo']and len(a)==2:novo(a[1])
    elif a[:1]==['conferir']:sys.exit(0 if conferir()else 1)
    elif a[:1]==['fotos']:fotos([float(x)for x in a[1:]])
    elif a[:1]==['gravar']:gravar(float(a[a.index('--tempo')+1])if'--tempo'in a else 240)
    elif a[:1]==['som']:
        with Palco(.25) as p:d=dados(p)
        Path('cenas.json').write_text(json.dumps({k:d[k]for k in('cenas','dur','sons')},ensure_ascii=False));junta_som()
    elif a[:1]==['capa']and len(a)==2:
        with Palco(1.5) as p:Path('capa.jpg').write_bytes(p.foto(float(a[1])));print('capa.jpg pronta')
    elif a[:1]==['_t']:trabalha(int(a[1]),float(a[2]))
    else:print(__doc__);sys.exit(2)
