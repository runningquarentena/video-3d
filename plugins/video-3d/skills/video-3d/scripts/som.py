#!/usr/bin/env python3
"""Trilha, efeitos e mixagem. Lê narracao.wav e sons.json; junta com video_mudo.mp4 -> SAIDA."""
import sys,json,subprocess,wave
from pathlib import Path
import numpy as np
SR=48000;rng=np.random.default_rng(4);T=lambda d:np.arange(int(d*SR))/SR
def faixa(x,a,b):
    n=len(x);F=np.fft.rfft(x);f=np.fft.rfftfreq(n,1/SR);g=1/np.sqrt((1+(a/np.maximum(f,1))**4)*(1+(f/b)**4));return np.fft.irfft(F*g,n)
R=lambda d:rng.standard_normal(int(d*SR))
fase=lambda f:np.sin(2*np.pi*np.cumsum(f)/SR)
def vento(d=.45):t=T(d);n=R(d);return (faixa(n,300,1400)*(1-t/d)+faixa(n,1200,5000)*t/d)*np.sin(np.pi*(t/d)**1.5)**2*.6
def clique():t=T(.06);return (np.sin(2*np.pi*2400*t)*np.exp(-t*160)+.6*np.sin(2*np.pi*900*t)*np.exp(-t*90))*.8
def estalo():t=T(.14);return fase(300+500*t/.14)*np.exp(-t*28)*.8
def baque():t=T(.5);return fase(48+90*np.exp(-t*30))*np.exp(-t*9)+faixa(R(.5),100,700)*np.exp(-t*40)*.5
def impacto():t=T(.7);return fase(42+110*np.exp(-t*26))*np.exp(-t*7)*1.1+faixa(R(.7),300,3000)*np.exp(-t*45)*.7
def tique():t=T(.03);return np.sin(2*np.pi*1500*t)*np.exp(-t*190)*.7
def sino():t=T(1.2);return sum(np.sin(2*np.pi*880*k*t)*np.exp(-t*(3+2*k))/k for k in(1,1.5,2,3))*.35
def erro():t=T(.35);return np.tanh(3*np.sin(2*np.pi*150*t))*np.exp(-t*8)*.5
def subida():t=T(1.2);return fase(200+500*t*t)*np.sin(np.pi*t/1.2)*.25
def teclas():
    x=np.zeros(int(.9*SR))
    for i in range(9):c=clique()*(.5+.5*rng.random());p=int((i*.09+.02*rng.random())*SR);x[p:p+len(c)]+=c
    return x
def moeda():t=T(.7);return (np.sin(2*np.pi*1980*t)+.7*np.sin(2*np.pi*2640*t))*np.exp(-t*8)*.35
def papel():t=T(.3);return faixa(R(.3),2000,9000)*np.sin(np.pi*t/.3)**2*.5
def motor():t=T(1.6);return faixa(R(1.6),60,1200)*np.minimum(1,t*5)*np.exp(-np.maximum(0,t-.7)*2.4)*1.4
NOMES={f.__name__:f for f in(vento,clique,estalo,baque,impacto,tique,sino,erro,subida,teclas,moeda,papel,motor)}
def trilha(D):
    N=int(D*SR);mu=np.zeros((N+SR*2,2));B=max(8,round(D*2/4)*4);bt=D/B
    ch=[[110,130.81,164.81],[87.31,110,130.81],[130.81,164.81,196],[98,123.47,146.83]]
    def poe(s,t,g=1,pan=0):i=int(t*SR);mu[i:i+len(s),0]+=(s*g*(1-max(0,pan)))[:max(0,len(mu)-i)];mu[i:i+len(s),1]+=(s*g*(1+min(0,pan)))[:max(0,len(mu)-i)]
    k=T(.3);bumbo=fase(45+100*np.exp(-k*35))*np.exp(-k*13);h=T(.05)
    for b in range(B):
        c=ch[(b//4)%4];t0=b*bt
        if b%2==0:poe(bumbo,t0,.5)
        poe(faixa(R(.05),6000,14000)*np.exp(-h*110),t0+bt/2,.22,.2)
        if b%4==2 and b>7:n=T(.16);poe(faixa(R(.16),900,5000)*np.exp(-n*30),t0,.28)
        for j in range(2):d=T(bt*.55);poe(np.tanh(2*np.sin(2*np.pi*c[0]/2*d))*np.exp(-d*5)*.3,t0+j*bt/2)
        for j in range(4):d=T(.35);f=c[(j+b)%3]*(4 if(b//16)%2 else 2);poe((np.sin(2*np.pi*f*d)+.3*np.sin(4*np.pi*f*d))*np.exp(-d*11)*.11,t0+j*bt/4,1,(-1)**j*.5)
        if b%4==0:
            d=T(bt*4);e=np.minimum(1,np.minimum(d/.25,(bt*4-d)/.25))
            for f in c:poe(sum(np.sin(2*np.pi*f*x*d+x)for x in(.998,1.003,2.001))*e*.05,t0)
    return mu[:N]
def grava(f,x):
    x=x/max(1e-9,np.abs(x).max())*.7
    with wave.open(f,'wb')as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
def mixa(video,saida,D,sons,cortes):
    N=int(D*SR);fx=np.zeros((N,2))
    for i,(t,n,v) in enumerate([[c-.22,'vento',.45] for c in cortes]+sons):
        if n not in NOMES:sys.exit(f'Som "{n}" não existe. Use: {", ".join(NOMES)}')
        s=NOMES[n]()*v;a=int(t*SR)
        if a<0:s=s[-a:];a=0
        s=s[:max(0,N-a)];p=.25*(-1)**i;fx[a:a+len(s),0]+=s*(1-max(0,p));fx[a:a+len(s),1]+=s*(1+min(0,p))
    grava('_efeitos.wav',fx);grava('_trilha.wav',trilha(D))
    f=(f"[1:a]aresample=48000,aformat=channel_layouts=stereo,highpass=f=75,loudnorm=I=-15:TP=-1.5:LRA=8,aresample=48000,apad,atrim=0:{D},asplit=3[n][k][k2];[2:a]volume=0.20[m];[m][k]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=300[md];"
       f"[3:a]volume=0.5[f0];[f0][k2]sidechaincompress=threshold=0.09:ratio=1.8:attack=25:release=160[f];[n][md][f]amix=3:normalize=0,alimiter=limit=0.84:attack=3:release=60:level=0[a]")
    subprocess.run(['ffmpeg','-v','error','-y','-i',video,'-i','narracao.wav','-i','_trilha.wav','-i','_efeitos.wav','-filter_complex',f,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','256k','-t',str(D),'-movflags','+faststart',saida],check=True)
    for a in('_efeitos.wav','_trilha.wav'):Path(a).unlink()
