from PIL import Image, ImageDraw
from pathlib import Path
import sys

out=Path(sys.argv[1])
base=Image.new("RGBA",(512,512))
mask=Image.new("L",base.size)
ImageDraw.Draw(mask).rounded_rectangle((0,0,511,511),radius=151,fill=255)
pixels=base.load()
for y in range(512):
 for x in range(512):
  t=min(1,(x+y)/830)
  pixels[x,y]=(int(250-45*t),int(239-55*t),int(255-9*t),255)
d=ImageDraw.Draw(base)
d.ellipse((114,308,399,374),fill="#7564ca")
d.ellipse((118,287,395,359),fill="#fff0ab")
d.ellipse((126,280,380,337),fill="#b9df80")
d.ellipse((145,272,364,319),fill="#a9d66d")
d.arc((124,327,389,385),12,173,fill="#a9e2fc",width=8)
d.arc((155,356,367,408),10,171,fill="#c6ecff",width=6)
d.ellipse((295,133,365,203),fill="#ffefad")
d.line([(254,310),(247,278),(251,234),(269,191)],fill="#966244",width=18,joint="curve")
d.line([(257,292),(253,265),(259,225)],fill="#c0915e",width=6,joint="curve")
for points in [[(267,196),(227,159),(187,159),(165,186),(218,185)],[(267,196),(287,154),(330,155),(349,172),(309,178)],[(266,194),(213,194),(181,220),(187,237),(220,215)],[(266,194),(318,182),(355,204),(353,228),(310,211)],[(266,194),(277,150),(269,122),(244,150),(246,174)]]:
 d.polygon(points,fill="#348b66")
d.ellipse((252,184,279,207),fill="#58a777")
base.putalpha(mask)
for n in (192,512):
 base.resize((n,n),Image.Resampling.LANCZOS).save(out/f"island-launch-{n}.png")
