"""把字型裁成遊戲用到的字。用法：python3 tools/font.py <chiron-goround-tc 的 files 資料夾>"""
import sys,glob,os
from fontTools import subset
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=set(chr(c) for c in range(32,127))|set('，。、：；！？「」（）／×→…％　·')
for f in glob.glob(R+'/src/**/*.ts*',recursive=True): T|={c for c in open(f).read() if ord(c)>127}
for w in(500,800):
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['*']; f=subset.load_font(f'{sys.argv[1]}/chiron-goround-tc-chinese-traditional-{w}-normal.woff2',o); s=subset.Subsetter(o); s.populate(text=''.join(T)); s.subset(f); p=f'{R}/src/ui/font/pf-{w}.woff2'; subset.save_font(f,p,o); print(p,os.path.getsize(p)//1024,'KB')
