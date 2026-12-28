"""the same five skies once more from what was already rendered, only saved more finely"""
import sys, final; final.go = lambda *a, **k: None; q = float(sys.argv[1]); was = final.out
final.out = lambda name, im, _q=80, k=.35: was(name, im, int(q), k)
for n in sys.argv[2:]: dict(day=final.day, sunset=final.sunset, sunrise=final.sunrise, night=final.night, storm=final.storm_)[n]()
