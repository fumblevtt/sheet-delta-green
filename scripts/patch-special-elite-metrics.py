"""Rebalance Special Elite's vertical metrics so its line box is centred on the capitals."""
import sys
from fontTools.ttLib import TTFont
ASC, DESC, CAP, XH = 1900, 488, 1412, 986  # capitals centred: (ASC - DESC) / 2 == CAP / 2
for src, dst in zip(sys.argv[1::2], sys.argv[2::2]):
    f = TTFont(src)
    h, o = f['hhea'], f['OS/2']
    h.ascent, h.descent, h.lineGap = ASC, -DESC, 0
    o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap = ASC, -DESC, 0
    o.usWinAscent, o.usWinDescent = ASC, DESC
    o.fsSelection |= 1 << 7  # USE_TYPO_METRICS
    if o.version < 4: o.version = 4
    o.sCapHeight, o.sxHeight = CAP, XH
    f.flavor = 'woff2'
    f.save(dst)
