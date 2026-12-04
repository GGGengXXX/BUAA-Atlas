"""Draw original landmark studies at native pixel resolution.

Visual references: Beihang admissions campus gallery (zs.buaa.edu.cn/xxzl/xyfc.htm),
Main Building renovation (zwb.buaa.edu.cn/info/1244/3656.htm), alumni library fund
(xyh.buaa.edu.cn/info/1194/3319.htm), Beijing Municipal Cultural Heritage museum.
"""
from math import sin, pi
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "dist" / "art"
FONT = Path("C:/Windows/Fonts/msyhbd.ttc")
W, H = 400, 180
PINE = ["#334e4c", "#46715b", "#63865f", "#87aa69", "#adc479"]
CANOPY = ["#385e55", "#548362", "#75a565", "#95bd70", "#bfd880"]


class Scene:
    def __init__(self, seed, sky=("#7bb8cb", "#c2e5da")):
        self.rng = Random(seed)
        self.img = Image.new("RGB", (W, H), sky[0])
        self.d = ImageDraw.Draw(self.img)
        def rgb(c):
            return [int(c[k:k + 2], 16) for k in (1, 3, 5)]
        top, bottom = rgb(sky[0]), rgb(sky[1])
        for y in range(0, 139, 4):
            mix = y / 138
            c = tuple(int(v * (1-mix) + w * mix) for v,w in zip(top,bottom))
            self.rect(0,y,W,y+3,c)
        self.cloud(45, 29, .8)
        self.cloud(326, 19, .72)
        self.cloud(382, 48, .45)
        self.cloud(129, 47, .35)
        self.rect(0,124,W,179,"#a3b281")

    def rect(self, x,y,right,bottom,c):
        self.d.rectangle((int(x),int(y),int(right),int(bottom)), fill=c)

    def poly(self, coords, c):
        self.d.polygon([(int(x),int(y)) for x,y in coords],fill=c)

    def line(self, coords, c, width=1):
        self.d.line([(int(x),int(y)) for x,y in coords], fill=c,width=width)

    def text(self, x,y,words,size,c):
        # Pixel thresholding keeps the lettering crisp when magnified.
        if not FONT.exists():
            return
        font=ImageFont.truetype(str(FONT),size)
        mask=Image.new("L",self.img.size)
        ImageDraw.Draw(mask).text((x,y),words,font=font,fill=255,anchor="mt")
        self.img.paste(c,mask=mask.point(lambda a: 255 if a>70 else 0))

    def cloud(self,x,y,s):
        contour=[(-39,3),(-32,3),(-32,0),(-24,0),(-24,-4),(-19,-4),(-19,-8),(-15,-8),(-15,-11),(-1,-11),(-1,-8),(5,-8),(5,-4),(13,-4),(13,-6),(23,-6),(23,-2),(29,-2),(29,1),(34,1),(34,4),(45,4),(45,6),(-39,6)]
        for dy,color in [(2,"#bddbd1"),(0,"#f8f5de")]:
            self.poly([(x+dx*s,y+sy*s+dy) for dx,sy in contour],color)
        self.line([(x-29*s,y+5*s),(x+22*s,y+5*s)],"#e4eddb")

    def leaves(self,x,y,r,palette):
        # Foliage is built of interlocking angular clusters facing the light.
        shape=[(-1,-.22),(-.84,-.5),(-.62,-.57),(-.48,-.85),(-.2,-.87),(-.02,-1),(.3,-.92),(.47,-.68),(.68,-.68),(.8,-.39),(1,-.2),(.95,.1),(.8,.26),(.83,.5),(.51,.59),(.35,.82),(.03,.9),(-.24,.78),(-.47,.8),(-.64,.55),(-.87,.45),(-.82,.22),(-1,.11)]
        self.poly([(x+a*r,y+b*r) for a,b in shape],palette[0])
        self.poly([(x-1+a*r*.91,y-2+b*r*.85) for a,b in shape],palette[1])
        self.poly([(x-r*.14+a*r*.67,y-r*.19+b*r*.64) for a,b in shape],palette[2])
        self.poly([(x-r*.32+a*r*.42,y-r*.33+b*r*.29) for a,b in shape],palette[3])
        for _ in range(max(5,int(r))):
            dx,dy=self.rng.uniform(-.7,.62),self.rng.uniform(-.7,.55)
            if dx*dx+dy*dy < .58:
                color=palette[4 if dx+dy<-.47 else self.rng.choice([1,2,3])]
                xx,yy=x+dx*r,y+dy*r
                self.rect(xx,yy,xx+self.rng.randint(1,max(2,int(r*.13))),yy+1,color)

    def tree(self,x,ground,h,palette=CANOPY):
        self.poly([(x-h*.055,ground),(x-h*.033,ground-h*.56),(x+h*.035,ground-h*.53),(x+h*.06,ground)],"#6b6450")
        self.line([(x,ground-2),(x-1,ground-h*.5),(x-h*.17,ground-h*.62)],"#9a8966",2)
        for ox,oy,r in [(-.16,-.57,.20),(.16,-.57,.2),(.19,-.70,.17),(-.18,-.72,.19),(0,-.8,.21),(-.02,-.63,.2)]:
            self.leaves(x+h*ox,ground+h*oy,h*r,palette)

    def pine(self,x,y,h):
        self.rect(x-2,y-h*.6,x+2,y,"#655e4c")
        for j in range(5):
            f=(5-j)/5
            yy=y-h*.1-j*h*.145
            r=h*(.18*f+.036)
            self.poly([(x,yy-h*.31),(x+r*.72,yy-h*.13),(x+r*.61,yy-h*.125),(x+r,yy-h*.02),(x+r*.46,yy-h*.04),(x+r*.51,yy),(x,yy-h*.025),(x-r*.85,yy+h*.012),(x-r*.5,yy-h*.07),(x-r,yy-h*.055)],PINE[j%2])
            self.poly([(x,yy-h*.3),(x-r*.8,yy-h*.06),(x-r*.25,yy-h*.11),(x-r*.5,yy-h*.05),(x+r*.04,yy-h*.12)],PINE[2])
            self.line([(x-r*.58,yy-h*.115),(x-r*.21,yy-h*.16)],PINE[3])

    def plaza(self,y=135):
        self.rect(0,y,W,H,"#d6ccaf")
        for dy in [1,4,9,17,29,44]:
            self.line([(0,y+dy),(W,y+dy)],"#b8b39c")
        for x in range(-300,720,58):
            self.line([(200+(x-200)*.15,y),(x,H)],"#bdbba5")

    def lawn(self,x,y,side):
        self.poly([(x,y),(x+53*side,y),(x+110*side,179),(x,179)],"#8caf69")
        for i in range(100):
            dy=self.rng.randrange(0,179-y)
            xx=x+side*self.rng.randrange(0,int(50+dy*1.1))
            self.line([(xx,y+dy),(xx+2,y+dy)],self.rng.choice(["#aed078","#709765","#9dc178"]))

    def save(self,name):
        self.img.save(OUT/(name+".png"),optimize=True)


def sash(s,x,y,w,h):
    s.rect(x-1,y-1,x+w,y+h+1,"#c6bb99")
    s.rect(x,y,x+w-1,y+h-1,"#435859")
    s.rect(x+1,y+1,x+w-2,y+h-2,"#7d9d9b")
    s.line([(x+1,y+h-3),(x+w-3,y+1)],"#9eafb0")
    s.line([(x+w//2,y),(x+w//2,y+h-1)],"#576a67")
    s.line([(x,y+2),(x+w-2,y+2)],"#566963")
    s.rect(x-1,y+h,x+w,y+h,"#f6e6c4")


def block(s,x,y,w,h,cols,rows):
    s.rect(x,y,x+w,y+h,"#ded2af")
    s.rect(x+w-3,y+1,x+w,y+h,"#b0a486")
    s.rect(x,y,x+w,y+3,"#b1a383")
    for k in range(rows):
        yy=y+6+k*(h-6)/rows
        for j in range(cols):
            xx=x+(j+.5)*w/cols
            ww=int(w/cols*.59)
            sash(s,int(xx-ww/2),int(yy),ww,max(5,int((h-6)/rows*.59)))
        s.rect(x+1,yy-3,x+w-3,yy-3,"#efe1be")
    s.poly([(x-4,y-4),(x+w+4,y-4),(x+w+1,y),(x-1,y)],"#58685e")
    s.line([(x-5,y-5),(x+w+5,y-5)],"#d8ddbf",2)
    s.line([(x-4,y-2),(x+w+3,y-2)],"#93886f")


def main():
    s=Scene(53)
    s.plaza(139)
    for x in range(-10,425,20):
        s.tree(x,132,s.rng.randrange(32,54),PINE)
    block(s,9,66,382,70,34,4)
    block(s,109,45,182,91,11,6)
    # Eight rooftop red characters with visible iron sign supports.
    for x in range(128,273,19):
        s.line([(x,39),(x,32),(x+3,39)],"#8a9184")
    for j,c in enumerate("北京航空航天大学"):
        s.text(133+j*19,26,c,13,"#a14c41")
    s.rect(149,107,250,137,"#b4a789")
    s.rect(154,113,245,136,"#4d5c56")
    for x in (155,175,194,213,235):
        s.rect(x,111,x+5,136,"#e4d3ad")
        s.rect(x+5,111,x+6,136,"#bbae91")
    s.rect(146,105,253,110,"#d6c7a4")
    s.rect(144,103,255,105,"#59695d")
    s.line([(144,102),(255,102)],"#ede0bd")
    s.rect(184,108,216,113,"#a4503f")
    s.text(200,108,"为人民服务",5,"#ebc48a")
    for j in range(5):
        s.rect(146-j*2,137+j*2,253+j*2,137+j*2,"#9d9f8d")
        s.rect(145-j*2,138+j*2,254+j*2,138+j*2,"#d9cfb4")
    for x,h in [(46,70),(87,60),(300,60),(346,79)]:
        s.pine(x,139,h)
    s.lawn(0,145,1)
    s.lawn(399,145,-1)
    for x in [0,25,54,71,325,352,384,403]:
        s.leaves(x,143,13,CANOPY)
    for x,y,h in [(-8,173,116),(411,170,117),(16,150,76),(378,150,70)]:
        s.tree(x,y,h)
    s.save("main")


def library(save=True):
    s=Scene(83,("#74afd1","#d4e6dc"))
    s.plaza(138)
    for x in range(2,410,19):
        s.tree(x,140,s.rng.randrange(27,48))
    s.rect(48,62,352,137,"#a1a6a0")
    for x in range(53,344,12):
        for y in range(72,132,13):
            sash(s,x,y,7,7)
    s.rect(128,55,272,134,"#426e7d")
    for x in range(128,273,8):
        for y in range(55,129,10):
            s.rect(x+1,y+1,x+7,y+9,s.rng.choice(["#63949d","#76a9af","#729da6"]))
            if (x+y)%7<2:
                s.line([(x+1,y+7),(x+6,y+2)],"#90b6b6")
    # Curved stone bookends flank the glazed central bay.
    for x in [86,259]:
        s.d.ellipse((x,40,x+55,49),fill="#d5d2bf")
        s.rect(x,45,x+55,131,"#b8b9a9")
        for dx,w,c in [(0,4,"#909a92"),(5,5,"#a1aa9e"),(11,9,"#b0b5a8"),(20,17,"#c5c6b5"),(37,8,"#c2c1b1"),(46,7,"#b0b2a3"),(53,2,"#949f96")]:
            s.rect(x+dx,45,x+dx+w-1,131,c)
        for y in range(50,131,6):
            s.line([(x,y),(x+8,y+1),(x+23,y+3),(x+39,y+3),(x+53,y+1)],"#a1a89d")
        s.d.arc((x,40,x+55,49),0,180,fill="#85958f",width=2)
    s.poly([(137,112),(261,112),(270,117),(130,117)],"#eee9d4")
    s.rect(130,117,270,120,"#a8aa9a")
    for x in [139,159,241,258]:
        s.rect(x,121,x+3,136,"#d7d5c3")
    for j in range(4):
        s.rect(122-j*2,136+j*2,278+j*2,136+j*2,"#b1b5a8")
    s.poly([(160,156),(165,147),(178,144),(195,144),(201,141),(218,145),(225,157),(218,161),(165,161)],"#afa68a")
    s.poly([(164,155),(169,148),(194,145),(209,144),(217,148),(221,155),(203,156),(184,158)],"#cfbb99")
    s.text(194,147,"图书馆",9,"#a04e43")
    for x,y,h in [(33,150,84),(368,145,65),(1,160,75),(399,158,83)]:
        s.pine(x,y,h)
    if save:
        s.save("library")
    return s


def garden():
    s=Scene(87)
    for x in range(-15,430,15):
        s.tree(x,113,s.rng.randint(43,88),PINE)
    s.rect(0,111,399,179,"#7eb0a3")
    for k in range(225):
        x,y=s.rng.randrange(400),s.rng.randrange(111,179)
        s.line([(x,y),(x+s.rng.randrange(2,19),y)],s.rng.choice(["#aad0b3","#649f95","#95c1ac"]))
    for x in range(-10,130,14):
        s.leaves(x,113+s.rng.randrange(0,4),12,CANOPY)
    for shape in [
        [(-2,111),(118,111),(139,117),(152,124),(174,129),(182,136),(165,140),(129,132),(91,128),(51,122),(-2,123)],
        [(400,117),(382,120),(366,127),(347,132),(343,139),(361,143),(383,139),(400,140)],
    ]:
        s.poly(shape,"#8ba174")
        s.line(shape[2:7],"#b3b292",3)
    # The white arched stone footbridge of Lüyuan.
    x1,x2=168,360
    for x in range(x1,x2):
        t=(x-x1)/(x2-x1)
        y=132-34*sin(pi*t)
        v=143-30*sin(pi*t)
        s.line([(x,y),(x,v)],"#c2bd9e")
        s.line([(x,y),(x,y+2)],"#eeead1")
        s.line([(x,v-2),(x,v)],"#949e8e")
    for x in range(x1,x2,11):
        y=int(132-34*sin(pi*(x-x1)/(x2-x1)))
        s.rect(x,y-12,x+2,y+1,"#e6e1c7")
        s.rect(x-1,y-13,x+3,y-12,"#faf1d8")
        if x+11 <= x2:
            next_y=int(132-34*sin(pi*(x+11-x1)/(x2-x1)))
            s.line([(x,y-9),(x+11,next_y-9)],"#dcdbc2",2)
    for x,y,h in [(388,141,99),(406,155,145),(6,123,120),(44,119,84)]:
        s.tree(x,y,h)
    for x,y in [(35,149),(45,153),(76,158),(320,161),(345,158),(366,151)]:
        s.d.ellipse((x-5,y-1,x+5,y+2),fill="#769467")
        s.line([(x,y),(x+2,y-1)],"#adc489")
    s.save("garden")


def stadium():
    s=Scene(143,("#88aec6","#e1dcc6"))
    for x in range(-15,410,53):
        block(s,x,88+s.rng.randrange(-6,6),s.rng.randint(36,51),34,5,3)
    for x in range(0,416,16):
        s.tree(x,121,s.rng.randrange(27,48),PINE)
    for x in (43,347):
        s.line([(x,119),(x,42)],"#7d928c",2)
        s.line([(x-8,42),(x+8,42)],"#526e6e",3)
        for dx in range(-7,9,4):
            s.rect(x+dx,39,x+dx+2,41,"#eee9ce")
    s.rect(0,122,399,179,"#82ab78")
    for j in range(7):
        s.rect(50+j*3,107+j*2,304-j*3,108+j*2,["#5b8c9b","#8eb5b9"][j%2])
    s.poly([(49,91),(298,91),(311,97),(40,97)],"#d0d7c5")
    s.line([(40,98),(311,98)],"#718984",2)
    for x in range(53,310,41):
        s.line([(x,98),(x,108)],"#849992",2)
    for dy in range(8):
        d=dy*6
        s.d.ellipse((-89-d,119-d*.07,466+d,163+d*.8),outline="#638da3",width=6)
        s.d.arc((-89-d,119-d*.07,466+d,163+d*.8),0,180,fill="#b8d0cb",width=1)
    s.d.ellipse((34,124,352,151),outline="#d2d8b3")
    s.d.ellipse((177,131,214,139),outline="#d2d8b3")
    s.line([(196,125),(195,150)],"#d2d8b3")
    for x in (51,334):
        s.line([(x,135),(x,127),(x+10,127),(x+10,135)],"#f1edcf",2)
    s.save("stadium")


def structure_of_glass(s, x,y,w,h):
    s.rect(x,y,x+w,y+h,"#556d75")
    for row in range(y+2,y+h-4,9):
        for col in range(x+2,x+w-4,8):
            s.rect(col,row,col+5,row+5,s.rng.choice(["#709099","#83a2a8","#6d8996"]))
            s.line([(col,row+5),(col+4,row+2)],"#8da6a6")


def new_main():
    s=Scene(225)
    s.plaza(132)
    block(s,134,87,136,47,13,4)
    for x in range(82,330,16):
        s.tree(x,133,s.rng.randrange(17,26))
    # North-facing study of the monumental through-portal and its soffit.
    for x in [-6,270]:
        structure_of_glass(s,x,26,138,108)
    structure_of_glass(s,-5,12,410,31)
    s.poly([(78,49),(137,68),(137,132),(86,156)],"#c6bfa7")
    s.poly([(322,49),(269,68),(269,132),(315,156)],"#b5ae99")
    s.poly([(78,49),(322,49),(269,69),(137,69)],"#d5d1bb")
    for j in range(1,5):
        k=j/5
        s.line([(78+59*k,49+20*k),(322-53*k,49+20*k)],"#aca995",2)
    for x in range(89,322,15):
        s.line([(x,50),(138+(x-79)*.55,68)],"#b6b09d")
    for j in range(8):
        for i in range(6):
            t=i/6
            x=86+t*49
            y=56+17*t+j*(11-3*t)
            s.rect(x,y,x+3,y+4,"#707d75")
            s.rect(400-x-4,y,400-x-1,y+4,"#79847c")
    s.rect(65,40,75,154,"#d8d0b7")
    s.rect(325,40,334,154,"#cbc7b1")
    s.rect(65,40,334,48,"#e5dcc4")
    for x in (9,33,364,389):
        s.tree(x,153,s.rng.randint(38,52))
    s.save("new-main")


def museum():
    s=Scene(91)
    s.rect(0,0,399,179,"#6d99ad")
    s.poly([(0,0),(399,0),(399,24),(345,43),(59,43),(0,24)],"#7296a1")
    for x in range(-80,440,67):
        s.line([(x,0),(x+51,43)],"#934f43",5)
        s.line([(x+65,0),(x+51,43)],"#b76a53",4)
    s.rect(0,43,399,116,"#92b3c1")
    for j in range(7):
        s.cloud(20+j*61,67+(j%3)*8,.7)
    s.rect(0,117,399,179,"#b8bdb4")
    for y in (122,130,144,168):
        s.line([(0,y),(399,y)],"#9fa9a1")
    # A civilian twin-engine propeller aircraft in a gallery, as a study of an exhibit.
    s.poly([(42,108),(47,101),(78,99),(94,96),(235,93),(294,83),(305,77),(313,76),(305,95),(311,99),(286,103),(98,114),(62,113)],"#e0dbbf")
    s.poly([(48,108),(87,109),(288,98),(311,95),(296,105),(91,116),(60,114)],"#92a39b")
    s.poly([(83,100),(93,96),(108,96),(108,99)],"#4e727e")
    for x in range(119,236,9):
        y=98-(x-119)//32
        s.rect(x,y,x+4,y+2,"#506c73")
    s.poly([(155,103),(225,74),(246,75),(196,102)],"#c0c9b9")
    s.poly([(163,107),(267,129),(253,131),(125,110)],"#edf0d6")
    s.poly([(129,111),(251,133),(267,131),(253,130)],"#98a6a0")
    s.poly([(279,95),(318,85),(330,85),(302,98)],"#c5d1c5")
    for x,y in [(131,107),(201,117)]:
        s.d.ellipse((x-9,y-4,x+12,y+4),fill="#87978d")
        s.d.ellipse((x-10,y-3,x-6,y+3),fill="#516360")
        s.line([(x-8,y-11),(x-8,y+10)],"#596d6e",2)
    for x,y in [(75,120),(167,125)]:
        s.line([(x+5,y-12),(x,y)],"#5e706d",2)
        s.d.ellipse((x-4,y-3,x+4,y+3),fill="#475450")
    for x in [33,112,230,355]:
        s.rect(x,141,x+1,158,"#737e77")
    s.line([(33,143),(112,147),(112,144),(230,148),(230,144),(355,146)],"#89958c")
    s.save("museum")


def square():
    s=Scene(372)
    s.plaza(113)
    for x in range(-8,430,21):
        s.tree(x,118,s.rng.randint(33,54),PINE)
    # Lateral view of the lawn and paths at Qiushi Square.
    s.poly([(0,122),(78,121),(122,129),(157,148),(111,179),(0,179)],"#92ad76")
    s.poly([(400,122),(322,121),(278,129),(243,148),(289,179),(400,179)],"#92ad76")
    for x in (8,56,92,305,344,396):
        s.pine(x,131,s.rng.randint(35,58))
    s.poly([(158,146),(163,140),(173,137),(179,135),(202,135),(208,137),(227,135),(237,140),(239,148),(222,151),(169,151)],"#a59d83")
    s.poly([(163,145),(166,140),(176,139),(187,136),(205,138),(225,137),(233,142),(228,146),(176,147)],"#c9ba96")
    s.text(200,138,"求是",9,"#9d5142")
    for x,h in [(-8,99),(44,70),(360,70),(412,104)]:
        s.tree(x,156,h)
    s.save("square")


def gym():
    s=Scene(693)
    s.plaza(137)
    for x in range(5,410,14):
        s.tree(x,129,s.rng.randrange(24,46))
    s.rect(51,91,355,131,"#c8c9b9")
    structure_of_glass(s,63,95,282,37)
    for x in range(64,350,19):
        s.line([(x,132),(x+6,93)],"#cbd1c1",3)
    s.d.ellipse((12,53,388,104),fill="#819ba0")
    s.d.ellipse((13,43,387,98),fill="#c8d4cd")
    s.d.ellipse((32,47,369,90),fill="#e9e9d7")
    for j in range(1,17):
        x=19+22*j
        k=(x-200)/185
        y=71+24*(max(0,1-k*k)**.5)
        s.line([(196+145*k,57),(x,int(y))],"#c7d1ca")
    s.d.arc((12,42,388,98),5,175,fill="#b4c8c6",width=2)
    for x in [4,27,366,393]:
        s.tree(x,147,s.rng.randrange(39,64))
    s.save("gym")


def hall():
    s=Scene(201)
    s.plaza(136)
    for x in range(0,425,20):
        s.tree(x,127,s.rng.randrange(28,51),PINE)
    for x in [36,238]:
        block(s,x,86,125,47,9,3)
    s.rect(123,57,277,137,"#d9cfb2")
    s.poly([(116,55),(200,39),(284,55),(282,59),(118,59)],"#d8d1b7")
    s.line([(117,55),(200,40),(283,55)],"#808a7c",2)
    s.rect(119,59,281,62,"#b4ab93")
    for x in [143,182,221]:
        s.d.pieslice((x,76,x+35,109),180,360,fill="#65706b")
        s.rect(x,93,x+35,133,"#65706b")
        s.d.arc((x-1,75,x+36,110),180,360,fill="#b6ae96",width=2)
        for a in [5,16,27]:
            s.rect(x+a,98,x+a+1,131,"#acac96")
    s.text(201,62,"晨兴音乐厅",10,"#746956")
    for j in range(4):
        s.rect(121-j*3,136+j*2,279+j*3,136+j*2,"#a8aa97")
    for x in [28,65,336,382]:
        s.tree(x,148,s.rng.randint(44,59))
    s.save("hall")


def gate():
    s=Scene(309)
    s.plaza(118)
    block(s,149,81,101,38,10,4)
    for x in [7,61,106,135,266,296,342,388]:
        h=94 if x<64 or x>338 else 65
        s.tree(x,128,h)
    s.d.ellipse((51,130,348,173),fill="#688957")
    s.d.ellipse((54,127,345,161),fill="#beaa63")
    for i in range(450):
        x,y=s.rng.randint(54,345),s.rng.randint(128,160)
        if ((x-199)/146)**2+((y-145)/17)**2<1:
            s.rect(x,y,x+2,y+1,s.rng.choice(["#c2b25b","#f4d16c","#e8bc55","#869752"]))
    s.poly([(84,143),(91,119),(310,119),(318,143)],"#d5cdb4")
    s.poly([(88,139),(94,118),(309,118),(315,139)],"#eee6cc")
    s.text(201,122,"北京航空航天大学",14,"#45647a")
    s.save("gate")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True,parents=True)
    main()
    library()
    garden()
    stadium()
    new_main()
    museum()
    square()
    gym()
    hall()
    gate()
