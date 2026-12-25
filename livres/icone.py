#!/usr/bin/env python3
"""Dessine l'icône de « Mes livres » : trois livres debout sur une étagère, fond violet nuit. Écrit les fichiers Android."""
import pathlib, sys
def rr(x, y, w, h, r):  # rectangle aux coins ronds
    return f'M{x+r},{y}h{w-2*r}a{r},{r} 0 0 1 {r},{r}v{h-2*r}a{r},{r} 0 0 1 -{r},{r}h-{w-2*r}a{r},{r} 0 0 1 -{r},-{r}v-{h-2*r}a{r},{r} 0 0 1 {r},-{r}z'
FOND = ('#7C3AED', '#1E1B4B')
# (tracé, couleur, inclinaison autour du point 82,76)
FORMES = [(rr(28, 34, 14, 42, 2), '#F59E0B', 0), (rr(28, 41, 14, 3, 0), '#FFF7ED', 0), (rr(28, 66, 14, 3, 0), '#FFF7ED', 0),
          (rr(44, 28, 15, 48, 2), '#EC4899', 0), (rr(47.5, 35, 8, 13, 1.5), '#FFF1F7', 0), (rr(44, 68, 15, 2.5, 0), '#FFF1F7', 0),
          (rr(68, 35, 14, 41, 2), '#22D3EE', -13), (rr(68, 42, 14, 3, 0), '#ECFEFF', -13), (rr(68, 47, 14, 3, 0), '#ECFEFF', -13),
          (rr(24, 77, 62, 4.5, 2.2), '#FDE68A', 0)]
def svg(rond=True):
    f = ''.join(f'<path d="{d}" fill="{c}" transform="rotate({a} 82 76)"/>' for d, c, a in FORMES)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
            f'<stop stop-color="{FOND[0]}"/><stop offset="1" stop-color="{FOND[1]}"/></linearGradient></defs>'
            f'<rect x="18" y="18" width="72" height="72" rx="{18 if rond else 0}" fill="url(#g)"/><g transform="translate(54 54) scale(.82) translate(-55 -55)">{f}</g></svg>')
TETE = '<vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">'
def vecteur(mono=False):
    v = [TETE, '<group android:pivotX="55" android:pivotY="55" android:scaleX="0.82" android:scaleY="0.82" android:translateX="-1" android:translateY="-1">']
    for d, c, a in FORMES:
        if mono and c in ('#FFF7ED', '#FFF1F7', '#ECFEFF'): continue
        v.append(f'<group android:pivotX="82" android:pivotY="76" android:rotation="{a}"><path android:pathData="{d}" android:fillColor="{"#FFFFFF" if mono else c}"/></group>')
    return '\n'.join(v + ['</group></vector>'])
if __name__ == '__main__':
    res = pathlib.Path(sys.argv[1])
    w = lambda n, t: (res / n).write_text(t, 'utf-8')
    w('drawable/meslivres_dessin.xml', vecteur()); w('drawable/meslivres_mono.xml', vecteur(True))
    w('drawable/meslivres_fond.xml', TETE + '<path android:pathData="M0,0h108v108h-108z"><aapt:attr name="android:fillColor"><gradient android:startX="18" android:startY="18" android:endX="90" android:endY="90" '
      f'android:startColor="{FOND[0]}" android:endColor="{FOND[1]}" android:type="linear"/></aapt:attr></path></vector>')
    w('mipmap-anydpi-v26/ic_launcher.xml', '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@drawable/meslivres_fond"/>\n'
      '  <foreground android:drawable="@drawable/meslivres_dessin"/>\n  <monochrome android:drawable="@drawable/meslivres_mono"/>\n</adaptive-icon>\n')
    w('drawable/splash_background.xml', '<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n  <item><color android:color="#FF222222"/></item>\n'
      '  <item android:gravity="center" android:width="160dp" android:height="160dp" android:drawable="@drawable/meslivres_dessin"/>\n</layer-list>\n')
