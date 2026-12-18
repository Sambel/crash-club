"""Neon Vice, original instrumental for HEAT. Stereo, 32 bars, 132 BPM.
Render with numpy/scipy. Pass an output path for the PCM WAV master.
"""
import sys
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
R=44100
B=60/132
S=B/4
N=round(32*16*S*R)
TAU=2*np.pi
rand=np.random.default_rng(535)
def time(d):return np.arange(round(d*R))/R
def hz(note):return 440*2**((note-69)/12)
def noise(t):return rand.standard_normal(len(t))
def saw(p):return (p%1)*2-1
def shape(t,a=.002,r=.015):return np.minimum(t/a,1)*np.minimum((t[-1]-t)/r,1)
def filt(x,cut,mode='low',order=2):
 return signal.sosfilt(signal.butter(order,cut,mode,fs=R,output='sos'),x,axis=0)
def add(bus,step,x,pan=0):
 i=round(step*S*R)%N
 y=x[:,None]*np.sqrt([1-pan,1+pan])
 n=min(N-i,len(y))
 bus[i:i+n]+=y[:n]
 if n<len(y):bus[:len(y)-n]+=y[n:]
def delay(x,s):return np.roll(x,round(s*S*R),axis=0)
def room(x,d):
 t=time(d)
 y=np.zeros_like(x)
 for ch in range(2):
  ir=filt(noise(t),[480,7200],'band')*np.exp(-5*t/d)*shape(t,.025,.02)
  conv=signal.fftconvolve(x[:,ch],ir/np.linalg.norm(ir))
  y[:,ch]=conv[:N]
  y[:len(ir)-1,ch]+=conv[N:]
 return y
drums,clap,bass,arp,lead,air=[np.zeros((N,2)) for _ in range(6)]
# Tight transient over a descending sine and a clipped low tail.
t=time(.39)
kick=.81*np.tanh(2.6*np.sin(TAU*(48*t+3.1*(1-np.exp(-58*t))))*np.exp(-9*t)
    +.65*filt(noise(t),5500)*np.exp(-290*t))*shape(t,.0003,.05)
t=time(.31)
snare=.5*np.sin(TAU*(192*t+1.6*(1-np.exp(-60*t))))*np.exp(-24*t)
snare+=.49*filt(noise(t),[1200,11000],'band')*np.exp(-15*t)
for lag in [0,.009,.021,.032]:
 snare+=1.3*filt(noise(t),[850,3800],'band')*np.where(t>lag,np.exp(-92*(t-lag)),0)
snare=.64*np.tanh(snare*1.5)*shape(t,.001,.04)
roots=[29,29,25,27,29,29,30,24]
chords=[[0,3,7,12],[0,3,7,10],[0,4,7,12],[0,4,7,10],
        [0,3,7,12],[0,3,7,15],[0,4,7,12],[0,4,7,13]]
# Two answering phrases. Drop into half time, then return in octaves.
hook=[[(0,72,2),(3,72,1.7),(6,77,3),(10,75,1.5),(12,72,3)],
      [(2,68,2),(5,70,2),(8,72,4),(14,67,1.3)],
      [(0,68,5),(6,65,2),(9,68,2),(12,72,3)],
      [(0,70,5),(7,67,2),(10,63,2),(13,67,2)],
      [(0,72,2),(3,72,2),(6,77,3),(10,80,2),(12,79,3)],
      [(0,77,5),(6,75,2),(9,72,3),(13,68,2)],
      [(0,70,3),(4,73,3),(8,78,6)],
      [(0,76,6),(7,72,3),(11,67,1),(13,64,2)]]
prev=72
for m in range(32):
 a=m*16;k=m%8;root=roots[k];br=16<=m<20
 fill=k==7
 for j in range(16):
  if fill and j>=14:break
  at=a+j+.048*(j%2)
  if (j in (0,7,10) if br else j%4==0) or (k==3 and j==14):add(drums,at,kick)
  if (j==8 if br else j in (4,12)):add(clap,at+.035,snare)
  if fill and j in [8,10,11,13]:add(clap,at,snare*.52,(j-11)/6)
  if j%2==0 or (m>=8 and not br):
   t=time(.22)
   metal=sum(np.sign(np.sin(TAU*f*t)) for f in (417,629,988,1244))
   h=filt(noise(t)+.34*metal,[6800,14800],'band',3)
   add(drums,at,h*shape(t,.0008,.04)*np.exp(-t*(16 if j%4==2 else 66))*[.078,.05,.15,.043][j%4],.4 if j%4==2 else -.38)
 # Rolling bass: alternating pulse widths, fifths and octave accents.
 patt=[(0,0,1.65),(2,0,1.5),(4,0,.8),(5,12,.8),(6,0,1.7),(8,0,1.7),
       (10,7,1),(11,0,.9),(12,0,1.6),(14,12,.8),(15,0,.8)]
 if br:patt=[(0,0,6),(7,12,2),(10,0,5)]
 for j,off,d in patt:
  if fill and j>=12:break
  t=time(d*S);f=hz(root+off);p=f*t+.13*(1-np.exp(-100*t))
  osc=saw(p)+.52*saw(p*1.009+.18)+.5*np.sign(np.sin(TAU*p*2+.6))
  dark=filt(osc,210 if br else 380)
  grit=filt(osc,2300)+filt(osc,[590,1020],'band')*1.3
  tone=np.tanh(1.95*(dark+(grit-dark)*np.exp(-t*(32 if br else 18))))
  add(bass,a+j,shape(t,.003,.017)*(.29*tone+.31*np.sin(TAU*f*t)))
 # Wide detuned chord stabs.
 for j in ([0] if br else [0,6,12] if m<8 else [2,10]):
  t=time(S*(14 if br else 3.2))
  for off in chords[k][:3]:
   for side in (-1,1):
    p=t*hz(root+24+off)*(1+.005*side)+rand.random()
    v=filt(saw(p)+.45*saw(2*p+.4),1100 if br else 2450)
    add(air,a+j,.069*v*shape(t,.05 if br else .006,.12)*np.exp(-t*(.9 if br else 5)),side*.78)
 if not br and not (m<4 and m%2==0):
  for j,idx in enumerate([0,2,1,3,0,2,1,2]):
   if fill and j>=6:break
   t=time(.24);f=hz(root+36+chords[k][idx])
   phase=TAU*f*t
   v=np.sin(phase+2.7*np.exp(-30*t)*np.sin(2*phase))
   add(arp,a+2*j+.05,v*.116*shape(t,.002,.07)*np.exp(-t*14),(-1)**j*.6)
 if 8<=m<16 or m>=20:
  for j,n,d in hook[k]:
   if fill and j>10:break
   t=time(S*d+.06)
   freq=hz(n)+(hz(prev)-hz(n))*np.exp(-67*t)+hz(n)*.006*np.sin(34*t)*np.minimum(t/.19,1)
   phase=np.cumsum(freq)/R;prev=n
   for det in (-.006,0,.006):
    p=phase*(1+det)
    raw=saw(p)+.48*np.sign(np.sin(TAU*p))+.48*saw(.5*p+.21)
    if m>=24:raw+=.43*saw(2*p)
    v=filt(np.tanh(1.6*raw),3300 if m>=24 else 2500)
    add(lead,a+j,.112*v*shape(t,.012,.09),det*98)
 if k in (0,4):
  t=time(1.45)
  add(drums,a,.14*filt(noise(t),[4800,13800],'band')*shape(t,.003,.3)*np.exp(-3.3*t),.23)
  add(air,a-12,.16*filt(noise(t),[650,7200],'band')*(t/t[-1])**3*shape(t,.32,.07),-.33)
 if fill:
  for j,n in enumerate([51,46,41,36]):
   t=time(.29)
   add(drums,a+12+j,.42*np.sin(TAU*(hz(n)*t+1.2*(1-np.exp(-56*t))))*np.exp(-10*t)*shape(t,.001,.08),.56-j*.37)
synth=air+arp+lead
synth+=.31*delay((lead+arp)[:,::-1],3)+.15*delay(lead,6)+.19*room(synth,1.36)
duck=(1-.84*np.exp(-((np.arange(N)/R)%B)*13))[:,None]
mix=drums+clap+.33*room(clap,.45)+duck*(synth+bass)
master=.89*np.tanh(1.58*filt(mix,31,'high'))
write(sys.argv[1],R,np.int16(master*32767))
