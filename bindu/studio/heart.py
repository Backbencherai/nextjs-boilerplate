"""One small font with one letter in it: a heart. Otherwise some phones draw a red picture of a heart in the middle of a sentence."""
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

def heart():
    pen = TTGlyphPen(None); p = Cu2QuPen(pen, 1.0, reverse_direction=True); k, x0, y0 = 3.55, 375, 335
    t = lambda x, y: (x0 + x * k, y0 - y * k)
    p.moveTo(t(0, 84)); p.curveTo(t(-34, 54), t(-92, 14), t(-92, -34)); p.curveTo(t(-92, -66), t(-68, -86), t(-43, -86)); p.curveTo(t(-24, -86), t(-8, -76), t(0, -58)); p.curveTo(t(8, -76), t(24, -86), t(43, -86)); p.curveTo(t(68, -86), t(92, -66), t(92, -34)); p.curveTo(t(92, 14), t(34, 54), t(0, 84)); p.closePath()
    return pen.glyph()

b = FontBuilder(1000, isTTF=True); b.setupGlyphOrder([".notdef", "heart"]); b.setupCharacterMap({0x2665: "heart"})
b.setupGlyf({".notdef": TTGlyphPen(None).glyph(), "heart": heart()}); b.setupHorizontalMetrics({".notdef": (500, 0), "heart": (750, 48)}); b.setupHorizontalHeader(ascent=900, descent=-250)
b.setupNameTable({"familyName": "Pip", "styleName": "Regular"}); b.setupOS2(sTypoAscender=900, sTypoDescender=-250, usWinAscent=900, usWinDescent=250); b.setupPost()
b.font.flavor = "woff2"; b.save(sys.argv[1])
