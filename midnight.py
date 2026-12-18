"""Original 16-bar instrumental. Run with numpy and scipy, then encode the stereo master."""
import sys
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
R=44100; B=60/104; bar=4*B; N=round(16*bar*R)
rng=np.random.default_rng(349); pi=np.pi
def hz(m):return 440*2**((m-69)/12)
def time(d):return np.arange(round(d*R))/R
def filt(a,f,kind='low',order=2):return signal.sosfilt(signal.butter(order,f,kind,fs=R,output='sos'),a,axis=0)
def white(t):return rng.normal(size=len(t))
def sat(x):return np.tanh(x)
def env(t,attack,release):return np.minimum(t/attack,1)*np.minimum((t[-1]-t)/release,1)
def mix(bus,at,s,pan=0):
 i=round(at*R)%N
 if s.ndim==1:s=s[:,None]*np.sqrt([1-pan,1+pan])
 n=min(len(s),N-i);bus[i:i+n]+=s[:n]
 if n<len(s):bus[:len(s)-n]+=s[n:]
def analog(t,f,phase=0):
 x=f*t+phase+f*.00017*np.sin(2*pi*(.42*t+phase))
 return 2*(x%1)-1
def wash(a,length,decay,hp,lp):
 t=time(length)
 out=[]
 for c in range(2):
  ir=filt(filt(white(t),hp,'high'),lp)*np.exp(-decay*t)*np.minimum(1,t/.018)
  ir/=np.linalg.norm(ir)
  w=signal.fftconvolve(a[:,c],ir)
  w[:len(ir)-1]+=w[N:];out.append(w[:N])
 return np.stack(out,axis=1)
drums,bass,pad,keys,lead,snare=[np.zeros((N,2)) for _ in range(6)]
# F#m9, Dmaj7, Aadd9, Esus, variations on the return
chords=[(30,[54,57,61,68]),(26,[50,57,61,66]),(33,[52,57,59,64]),(28,[52,56,59,66]),
        (30,[54,57,61,68]),(26,[50,54,57,64]),(23,[50,54,59,61]),(25,[49,56,60,64])]
for m in range(16):
 at=bar*m;root,notes=chords[m%8];t=time(bar+.44)
 for note in notes:
  f=hz(note)
  for off in [-10,-5,0,4,9]:
   v=analog(t,f*2**(off/1200),rng.random())
   v=filt(v,1150 if m<8 else 1850)
   mix(pad,at-.075,v*env(t,.27,.39)*.038,off*.085)
 # short octave bass pulses with an analogue filter sweep
 for j,nn in enumerate([0,0,12,0,0,7,12,0]):
  atb=at+B*j/2
  if root<25:root+=12
  if m%4==3 and j==7:nn=-1 if m%8==7 else 2
  t=time(B*(.43 if j%2==0 else .49));f=hz(root+nn)
  a=analog(t,f)+.6*analog(t,f*1.005,.22)+.3*analog(t,2*f,.34)
  low=filt(a,230);bright=filt(a,1450)
  a=low+(bright-low)*np.exp(-t*16)
  a=sat(a*1.7)*.235+.22*np.sin(2*pi*f*t)
  mix(bass,atb,a*env(t,.006,.047)*(.8 if j%2==0 else 1))
 # stereo chorused plucked synth
 for j in [1,3,5,6,9,11,13,15]:
  t=time(.38);f=hz(notes[[0,2,1,3,0,1,2,3][[1,3,5,6,9,11,13,15].index(j)]]+12)
  s=filt(analog(t,f)+analog(t,f*.996,.08),2300)*np.exp(-t*12)*env(t,.009,.1)
  mix(keys,at+j*B/4,.066*s,(-1)**(j//2)*.55)
 for beat in range(4):
  a=at+beat*B
  t=time(.49)
  kick=np.sin(2*pi*(49*t+2.6*(1-np.exp(-t*57))))*np.exp(-8*t)
  mix(drums,a,.74*sat(kick*1.7+.35*white(t)*np.exp(-320*t))*env(t,.0006,.045))
  if beat%2:
   t=time(.37)
   s=.32*np.sin(2*pi*(182*t+.9*(1-np.exp(-85*t))))*np.exp(-23*t)
   s+=filt(white(t),[1150,9600],'band')*.36*np.exp(-13*t)
   for lag in [.007,.016,.028]:s+=filt(white(t),[920,3600],'band')*.6*np.where(t>lag,np.exp(-75*(t-lag)),0)
   mix(snare,a+.008,s*env(t,.001,.06))
  for j in range(4):
   if j%2 and m<8:continue
   t=time(.24);hh=filt(white(t),[6600,14400],'band',3)
   mix(drums,a+j*B/4+.008*(j%2),hh*env(t,.001,.06)*np.exp(-t*(16 if j==2 else 59))*[.066,.045,.112,.05][j],.34 if j==2 else -.3)
 if m%4==3:
  for j,n in enumerate([49,45,42,37]):
   t=time(.32);mix(drums,at+(3+j*.25)*B,.275*np.sin(2*pi*(hz(n)*t+1.5*(1-np.exp(-55*t))))*env(t,.002,.07)*np.exp(-10*t),j*.36-.54)
 if m%4==0:
  t=time(2);mix(drums,at,filt(white(t),5800,'high')*.109*env(t,.003,.6)*np.exp(-2.5*t),.35)
  t=time(1.7);mix(keys,at-1.7,filt(white(t),[820,7000],'band')*.19*(t/1.7)**3*env(t,.2,.04),-.32)
# Long, gliding lead phrases
melody=[[(.5,73,1.35),(2,76,.62),(2.75,73,1.1)],[(0,69,2.4),(3,66,.85)],[(0,71,.75),(1,73,1.65),(3,76,.7)],[(0,71,2.85)],[(0,69,1.3),(1.5,73,.8),(2.5,78,1.4)],[(0,76,1.35),(1.5,73,1.8)],[(0,69,1),(1,71,2.45)],[(0,68,2.4),(3,65,.66)]]
prev=69
for m in range(16):
 for pos,n,d in melody[m%8]:
  if m>=8 and pos==0:n+=12
  t=time(d*B+.19)
  f=hz(n)+(hz(prev)-hz(n))*np.exp(-t*41)+hz(n)*.0035*np.sin(t*32)*np.minimum(t/.4,1)
  ph=np.cumsum(f)/R;prev=n
  for det in [-.0055,0,.0055]:
   w=ph*(1+det)
   a=.66*(2*(w%1)-1)+.26*np.sin(2*pi*w)+.15*np.sin(pi*w)
   mix(lead,m*bar+pos*B,.118*filt(sat(1.8*a),2600)*env(t,.052,.23),det*95)
def echo(a):return a+.31*np.roll(a[:,::-1],round(B*.75*R),axis=0)+.16*np.roll(a,round(B*1.5*R),axis=0)
t=np.arange(N)/R
pump=(1-.58*np.exp(-(t%B)*11))[:,None]
synth=pad+echo(keys)+echo(lead)
mixdown=drums+snare+.42*wash(snare,.48,5,400,8500)+pump*(synth+.83*bass+.26*wash(synth,2,2.6,340,6300))
out=sat(filt(mixdown,28,'high')*1.46)*.935
write(sys.argv[1] if len(sys.argv)>1 else 'midnight.wav',R,(out*32767).astype('int16'))
