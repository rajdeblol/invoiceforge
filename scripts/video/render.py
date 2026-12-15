from PIL import Image,ImageDraw,ImageFont
import math,subprocess,imageio_ffmpeg,pathlib
out=pathlib.Path(__file__).resolve().parents[2]/'public/demo'
out.mkdir(parents=True,exist_ok=True)
font='/System/Library/Fonts/Supplemental/Arial.ttf'
bold='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
def f(n,b=False):return ImageFont.truetype(bold if b else font,n)
W,H=1280,720
scenes=[
('WORK. APPROVE. GET PAID.','InvoiceForge','Milestone escrow for freelancers.','A client funds the invoice. Payment follows approved work.'),
('01 / AGREE ON THE WORK','One invoice. Clear milestones.','100 tUSD funded upfront','Milestone 01 · 40 tUSD       Milestone 02 · 60 tUSD'),
('02 / MOVE THE PAYMENT','From delivery to release.','40 tUSD released · 60 tUSD refunded','Confirmed on Atlantic. V2 sponsor paid the invoice gas.'),
('03 / PROTECT THE SPONSOR','Every wallet has a limit.','Exact credit passes. One wei over declines.','Simulation checks fee caps and credit before broadcast.'),
('04 / MAKE IT CHECKABLE','Follow the evidence.','Source → tests → receipts','Native 0x53 control confirmed on the official reference app.'),
('05 / READY FOR REVIEW','Inspect it yourself.','Six native 0x53 invoice actions confirmed','invoiceforge-mu.vercel.app/#judge'),
]
proc=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-f','rawvideo','-vcodec','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','24','-i','-','-an','-vcodec','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',str(out/'invoiceforge.mp4')],stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
for frame in range(720):
 t=frame/24;s=min(5,int(t/5));u=t%5;ease=1-(1-min(1,u/.8))**3;dy=int((1-ease)*45)
 im=Image.new('RGB',(W,H),'#f8f8f4');d=ImageDraw.Draw(im)
 d.text((64,32),'/// InvoiceForge',font=f(26,True),fill='#24251f');d.text((970,40),'PHAROS ATLANTIC',font=f(16),fill='#65675f')
 d.line((64,88,1216,88),fill='#dadbd2',width=1)
 tag,title,sub,foot=scenes[s]
 d.text((64,130+dy),tag,font=f(18,True),fill='#a63c11')
 d.text((64,178+dy),title,font=f(56,True),fill='#24251f')
 d.text((64,260+dy),sub,font=f(28),fill='#61645b')
 # A moving transaction path grounded in the real invoice amounts.
 labels=['Create','Fund','Deliver','Approve','Release','Refund']
 active=min(5,int(u/5*6)) if s==2 else min(5,s)
 for i,label in enumerate(labels):
  x=100+i*210
  if i<5:d.line((x,385,x+210,385),fill='#d5d7ce',width=3)
  r=18+(3*math.sin(u*3) if i==active else 0)
  d.ellipse((x-r,385-r,x+r,385+r),fill='#f25a22' if i<=active else '#e5e7de')
  d.text((x-30,419),label,font=f(18,True),fill='#34372e')
 d.rounded_rectangle((64,477,1216,590),radius=16,fill='#eeeee7')
 if s==3:
  exact=u<2.5
  d.text((92,496),'450,000 gas × 2 gwei = 0.0009 PROS reserved',font=f(24,True),fill='#24251f')
  d.text((92,540),'PASS · Credit 0.0009 PROS' if exact else 'DECLINE · Credit 0.000899999999999999 PROS',font=f(22),fill='#246d48' if exact else '#ae3a1e')
 elif s==2:
  d.text((92,498),'100 tUSD escrow → 40 tUSD freelancer + 60 tUSD client',font=f(25,True),fill='#24251f')
  d.text((92,543),'Recorded v2 invoice · Sponsor-paid gas · Receipts linked in the app',font=f(20),fill='#65675f')
 elif s==5:
  d.text((92,498),'12 local tests passed · Registry exit tested on an Atlantic fork',font=f(25,True),fill='#24251f')
  d.text((92,543),'Organizer bytecode audit passed · Explorer badge pending',font=f(20),fill='#65675f')
 else:
  d.text((92,510),foot,font=f(24),fill='#34372e')
 d.text((64,625),foot if s in [2,3,5] else 'Testnet demonstration · No real-value assets',font=f(20),fill='#65675f')
 d.rectangle((0,708,int(W*t/30),720),fill='#f25a22')
 d.text((1140,650),f'{s+1:02d} / 06',font=f(18),fill='#65675f')
 if frame==36:im.save(out/'poster.jpg',quality=92)
 proc.stdin.write(im.tobytes())
proc.stdin.close()
assert proc.wait()==0
vtt='WEBVTT\n\n'
for i,(_,title,sub,foot) in enumerate(scenes):
 vtt+=f'00:{i*5:02d}.000 --> 00:{(i+1)*5:02d}.000\n{title}\n{sub}\n{foot}\n\n'
(out/'captions.vtt').write_text(vtt)
print('Rendered 30 seconds, 1280 × 720, 24 fps')
