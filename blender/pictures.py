# makes web-sized pictures from the originals. usage: pictures.py <folder with the original pictures>
# cover any face that shouldn't be public in the original first
# art/  = people's doodles and photos      torn/ = laidoodle's own paper, signs and tags
import os, sys; from PIL import Image
Image.MAX_IMAGE_PIXELS=None; R=os.path.dirname(os.path.abspath(__file__))+'/../'; T=sys.argv[1]+'/'
for d in ('art','art/big','torn'): os.makedirs(R+d,exist_ok=True)
def save(im,path,most,q=82):
    im=im.copy(); im.thumbnail((most,most),Image.LANCZOS); im.save(R+path+'.webp',quality=q,method=6)
for n in (1,2):                                                    # the long papers, each cut into 4 side by side
    im=Image.open(T+f'paper-{n}.png').convert('RGB'); w=im.width/4
    for i in range(4):
        t=im.crop((round(i*w),0,round((i+1)*w),im.height)); t.save(R+f'art/big/paper-{n}-{i}.webp',quality=80,method=6); t.resize((t.width//2,t.height//2),Image.LANCZOS).save(R+f'art/paper-{n}-{i}.webp',quality=80,method=6)
for a in 'big-eye2 rainbow-house firework2 ink-eye garden teak-table hopscotch brown-house2 purple-flower sleepy-eyes sunflower'.split(): save(Image.open(T+a+'.png').convert('RGB'),'art/'+a,700)
for a in 'm1 m15 m2 m3 mv1'.split(): im=Image.open(T+a+'.png').convert('RGB'); save(im,'art/'+a,900); save(im,'art/big/'+a,1600)
for a in 't-blue t-blue2 t-pink t-pink2 t-scrap t-scrap2 t-tang t-long t-mark laidoodle-wordmark c-m1 c-m15 c-m2 c-m3 c-mv1 yours'.split():
    im=Image.open(T+a+'.png'); save(im if a!='yours' else im.convert('RGB'),'torn/'+a,900 if a in('t-long','laidoodle-wordmark') else 640)
for d in ('art','art/big','torn'): print(d,sum(os.path.getsize(R+d+'/'+f) for f in os.listdir(R+d) if f.endswith('webp'))//1024,'KB')
