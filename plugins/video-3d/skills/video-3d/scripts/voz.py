#!/usr/bin/env python3
"""Voz: narrar com voz gratuita, testar a narração e marcar o tempo de cada palavra.
  voz.py narrar roteiro.txt [--ritmo 1.0]     cria narracao.wav (voz masculina pt-BR gratuita)
  voz.py testar roteiro.txt AUDIO [--aceitar] confere o que foi dito e cria palavras.js
No roteiro, {Claude|Clód} mostra "Claude" na legenda e fala "Clód". Números por extenso."""
import sys,os,re,json,subprocess,hashlib,difflib,unicodedata;sys.dont_write_bytecode=True
from pathlib import Path
CACHE=Path(os.environ.get('VIDEO3D_CACHE',Path.home()/'.cache/video-3d'));BASE='https://github.com/k2-fsa/sherpa-onnx/releases/download/'
ASR='sherpa-onnx-nemo-stt_pt_fastconformer_hybrid_large_pc-int8';TTS='vits-piper-pt_BR-faber-medium'
LIGA=set('que de do da dos das em no na nos nas um uma os as se por pra com ao aos e o a'.split())
def lib():
    # versão 1.x: a 2.x não traz mais a parte que transforma texto em português em fala
    d=CACHE/'py'
    if not (d/'sherpa_onnx').exists():subprocess.run([sys.executable,'-m','pip','install','-q','--target',str(d),'sherpa-onnx<2'],check=True)
    try:import numpy
    except ImportError:subprocess.run([sys.executable,'-m','pip','install','-q','--break-system-packages','numpy'],check=True)
    if str(d) not in sys.path:sys.path.insert(0,str(d))
def modelo(tipo,n):
    p=CACHE/n
    if not (p/'tokens.txt').exists():
        CACHE.mkdir(parents=True,exist_ok=True);a=CACHE/(n+'.tar.bz2');print('Baixando',n,'(uma vez só)...',flush=True)
        subprocess.run(['curl','-fsSL','--retry','2','-o',str(a),f'{BASE}{tipo}/{n}.tar.bz2'],check=True);subprocess.run(['tar','xjf',str(a),'-C',str(CACHE)],check=True);a.unlink()
    return p
def ler(f):
    t=Path(f).read_text(encoding='utf-8').strip();t=re.sub(r'^\s*#.*$','',t,flags=re.M)
    return t
mostra=lambda t:re.sub(r'\{([^|{}]*)\|[^{}]*\}',r'\1',t)
fala=lambda t:re.sub(r'\{[^|{}]*\|([^{}]*)\}',r'\1',t)
def chato(s):s=unicodedata.normalize('NFD',s.lower());return re.sub(r'[^a-z0-9]','',''.join(c for c in s if not unicodedata.combining(c)))
def wav(f):
    import numpy as np
    b=subprocess.run(['ffmpeg','-v','error','-i',str(f),'-ac','1','-ar','16000','-f','s16le','-'],stdout=-1,check=True).stdout;return np.frombuffer(b,'<i2').astype('float32')/32768
def narrar(rot,ritmo):
    lib();import sherpa_onnx as s,numpy as np,wave
    d=modelo('tts-models',TTS);m=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(model=str(d/'pt_BR-faber-medium.onnx'),tokens=str(d/'tokens.txt'),data_dir=str(d/'espeak-ng-data')),num_threads=2)
    tts=s.OfflineTts(s.OfflineTtsConfig(model=m));out=[];sr=22050
    for par in re.split(r'\n+',fala(ler(rot))):
        for fr in re.findall(r'[^.!?…]+[.!?…]*',par):
            if not chato(fr):continue
            a=tts.generate(fr.strip(),sid=0,speed=ritmo);sr=a.sample_rate;x=np.array(a.samples,dtype='float32');n=np.nonzero(np.abs(x)>.01)[0]
            if len(n):x=x[max(0,n[0]-int(.02*sr)):n[-1]+int(.06*sr)]
            out+=[x,np.zeros(int(.16*sr),'float32')]
        if out:out.append(np.zeros(int(.12*sr),'float32'))
    x=np.concatenate(out);x=x/np.abs(x).max()*.85
    with wave.open('narracao.wav','wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
    print(f'narracao.wav pronta: {len(x)/sr:.1f} s. Agora rode: voz.py testar {rot} narracao.wav')
def ouvir(x):
    """duas listas [palavra, inicio]: a primeira para conferir o texto, a segunda, cortada nas pausas, para o tempo"""
    lib();import sherpa_onnx as s,numpy as np
    d=modelo('asr-models',ASR);r=s.OfflineRecognizer.from_nemo_ctc(model=str(d/'model.int8.onnx'),tokens=str(d/'tokens.txt'),num_threads=2)
    # corta em pausas para não perder precisão em áudio longo
    q=1600;e=np.array([np.sqrt((x[i:i+q]**2).mean()) for i in range(0,len(x),q)]);cortes=[0]
    while (len(x)-cortes[-1])/16000>25:
        a=cortes[-1]//q+120;b=min(cortes[-1]//q+240,len(e));cortes.append((a+int(np.argmin(e[a:b])))*q+q//2)
    def passa(cortes):
        P=[]
        for n,(a,b) in enumerate(zip(cortes,cortes[1:]+[len(x)])):
            st=r.create_stream();st.accept_waveform(16000,x[a:b]);r.decode_stream(st)
            novo=True
            for tk,t in zip(st.result.tokens,st.result.timestamps):
                if tk[:1] in ' ▁' or novo:P.append(['',a/16000+t,n]);novo=False
                P[-1][0]+=tk.strip(' ▁')
        return [p for p in P if chato(p[0])]
    texto=passa(cortes)
    q=320;e=np.array([np.sqrt((x[i:i+q]**2).mean()) for i in range(0,len(x),q)]);e=np.convolve(e,np.ones(5)/5,'same')
    p15,p90=np.percentile(e,[10,90]);lim=p15+.18*(p90-p15);ps=[0];i=0
    while i<len(e):
        j=i
        while j<len(e) and e[j]<lim:j+=1
        if (j-i)*.02>.13 and j<len(e) and j*q-ps[-1]>16000*1.2:ps.append(max(0,j-3)*q)
        i=max(j,i+1)
    T=passa(ps)
    # o transcritor erra uns décimos no meio da frase: equilibra com o ritmo das letras
    for n in range(len(ps)):
        G=[p for p in T if p[2]==n]
        if not G:continue
        a=ps[n]//q;b=ps[n+1]//q if n+1<len(ps) else len(e);on=[k for k in range(a,b) if e[k]>=lim] or [a,b-1];t0=on[0]*.02+.03;t1=on[-1]*.02
        L=[len(chato(g[0]))+1.2 for g in G];ac=0
        for g,l in zip(G,L):g[1]=.5*g[1]+.5*(t0+(t1-t0)*ac/sum(L));ac+=l
    return texto,T
def testar(rot,aud,aceitar):
    import numpy as np
    txt=ler(rot);x=wav(aud);dur=len(x)/16000
    # pares (legenda, fala) palavra a palavra
    pares=[]
    for m in re.finditer(r'((?:[^\s{}]|\{[^{}]*\})+)',txt):
        a,b=mostra(m[1]),fala(m[1])
        if chato(a):pares+=[[a if i==0 else None,w] for i,w in enumerate(b.split())] if ' ' not in a else [[p,(b.split()+['']*9)[i]] for i,p in enumerate(a.split())]
        elif pares and pares[-1][0]:pares[-1][0]+=a
    alvo=[chato(p[1]) for p in pares];tempos=[None]*len(alvo);prob=[];aviso=[];testou=True
    try:O,TT=ouvir(x)
    except Exception as er:
        testou=False;print('AVISO: não consegui baixar/rodar o transcritor:',str(er)[:200])
    if testou:
        O2=[chato(o[0]) for o in O]
        for op,a,b,c,d in difflib.SequenceMatcher(None,alvo,[chato(o[0]) for o in TT],autojunk=False).get_opcodes():
            if op=='equal' or (op=='replace' and b-a==d-c):
                for i in range(b-a):tempos[a+i]=TT[c+i][1]
            elif op=='replace':
                fim=TT[d][1] if d<len(TT) else dur
                for i in range(b-a):tempos[a+i]=TT[c][1]+(fim-TT[c][1])*i/(b-a)
        for op,a,b,c,d in difflib.SequenceMatcher(None,alvo,O2,autojunk=False).get_opcodes():
            onde=O[min(c,len(O)-1)][1] if O else 0
            if op=='equal':continue
            dito=' '.join(o[0] for o in O[c:d]);esp=' '.join(p[1] for p in pares[a:b])
            sim=difflib.SequenceMatcher(None,''.join(alvo[a:b]),''.join(O2[c:d])).ratio()
            if op=='insert' and d-c==1 and len(O2[c])<=1:continue
            t=f'{onde:5.1f}s  esperado "{esp}"  ouvido "{dito}"'
            (aviso if sim>=.6 or (b-a==1==d-c and alvo[a] in LIGA and sim>.4) or (op=='delete' and len(''.join(alvo[a:b]))<=2) else prob).append(t)
    # voz não testada: distribui o tempo pelas letras, dentro dos trechos com som
    if not testou or sum(t is not None for t in tempos)<len(tempos)*.5:
        q=320;e=np.array([np.sqrt((x[i:i+q]**2).mean()) for i in range(0,len(x),q)]);som=np.convolve(e>max(.01,e.max()*.05),np.ones(5),'same')>0;cum=np.cumsum(som)/max(1,som.sum());let=np.cumsum([0]+[len(a)+1 for a in alvo]);tempos=[float(np.searchsorted(cum,l/let[-1])*q/16000) for l in let[:-1]]
        if testou:prob.append('mais da metade das palavras não bateu com o roteiro: áudio errado ou voz ruim')
    ult=0
    for i,t in enumerate(tempos):
        if t is None:
            j=next((k for k in range(i,len(tempos)) if tempos[k] is not None),None);n=(j if j is not None else len(tempos))-i;f=tempos[j] if j is not None else dur-.1;t=ult+(f-ult)/(n+1)
        tempos[i]=ult=max(ult+.02 if i else 0,t)
    q=160;e=np.array([np.sqrt((x[i:i+q]**2).mean()) for i in range(0,len(x),q)]);lim=max(.008,e.max()*.06)
    pal=[[p[0],round(t,3)] for p,t in zip(pares,tempos) if p[0]]
    for i in range(1,len(pal)):pal[i][1]=round(max(pal[i][1],pal[i-1][1]+.03),3)
    # silêncio longo no meio cansa: avisa
    baixo=0
    for i,v in enumerate(e):
        if v<lim:baixo+=1
        else:
            if baixo>110 and i-baixo>0:aviso.append(f'{(i-baixo)/100:5.1f}s  pausa de {baixo/100:.1f} s: encurte ou dê função a ela')
            baixo=0
    if Path(aud).resolve()!=Path('narracao.wav').resolve():subprocess.run(['ffmpeg','-v','error','-y','-i',str(aud),'-ac','1','-ar','48000','narracao.wav'],check=True)
    ok=testou and (not prob or aceitar)
    Path('palavras.js').write_text(f'window.PALAVRAS={json.dumps(pal,ensure_ascii=False)};\nwindow.DURACAO={dur+.35:.3f};\n',encoding='utf-8')
    Path('voz.json').write_text(json.dumps({'ok':ok,'testada':testou,'problemas':prob,'sha':hashlib.sha256(Path('narracao.wav').read_bytes()).hexdigest()},ensure_ascii=False))
    print(f'\nNarração: {dur:.1f} s, {len(pal)} palavras')
    if testou:print('OUVIDO:',' '.join(o[0] for o in O))
    if aviso:print('\nConfira de leve (nome estrangeiro costuma cair aqui):');print('\n'.join(' - '+a for a in aviso))
    if prob:print('\nPROBLEMA, provável gagueira, corte ou palavra errada:');print('\n'.join(' - '+a for a in prob));print('\nTroque a frase por outra mais fácil de falar e gere a voz de novo. Se a pessoa ouviu e está certo, rode com --aceitar.')
    if not testou:print('\nVOZ NÃO TESTADA. Diga isso à pessoa e peça que ela ouça a narração antes de seguir. Depois do ok dela, rode: voz.py liberar')
    elif ok:print('\nVoz aprovada. palavras.js criado.')
    sys.exit(0 if ok else 1)
if __name__=='__main__':
    a=[v for v in sys.argv[1:] if not v.startswith('--')]
    if a[:1]==['narrar'] and len(a)>1:narrar(a[1],float(sys.argv[sys.argv.index('--ritmo')+1]) if '--ritmo' in sys.argv else 1.0)
    elif a[:1]==['testar'] and len(a)==3:testar(a[1],a[2],'--aceitar' in sys.argv)
    elif a[:1]==['liberar']:
        d=json.loads(Path('voz.json').read_text());d['ok']=True;d['liberada']='pela pessoa, que ouviu';Path('voz.json').write_text(json.dumps(d,ensure_ascii=False));print('Voz liberada pela pessoa.')
    else:print(__doc__);sys.exit(2)
