import sys, os
from PIL import Image
S, out = sys.argv[1], sys.argv[2]
for n in (sys.argv[3:] or ['leaf', 'rock', 'ice', 'blade', 'star', 'gem']):
    st = Image.new('RGBA', (16 * 128, 128), (0, 0, 0, 0))
    for f in range(16):
        st.paste(Image.open('%s/frames/%s-%02d.png' % (S, n, f)).resize((128, 128), Image.LANCZOS), (f * 128, 0))
    p = os.path.join(out, n + '.webp'); st.save(p, 'WEBP', quality=88, method=6, alpha_quality=95)
    print(n, os.path.getsize(p))
