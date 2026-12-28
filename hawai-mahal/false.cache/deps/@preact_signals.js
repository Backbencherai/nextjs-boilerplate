import { Component as x$2, Fragment as $, createElement as k$2, isValidElement as r$1, options as n$1 } from "./preact.js";
import { useEffect as y$2, useLayoutEffect as d$1, useMemo as A$1, useRef as _$2 } from "./preact_hooks.js";
// node_modules/@preact/signals-core/dist/signals-core.module.js
var i = Symbol.for("preact-signals");
function t() {
	if (!(e > 1)) {
		var i, t = !1;
		(function() {
			var i = c;
			c = void 0;
			while (void 0 !== i) {
				var t = i.S;
				if (t.v === i.v) {
					for (var n = t.t; void 0 !== n; n = n.x) if (n.i === i.i) n.i = t.i;
				}
				i = i.o;
			}
		})();
		while (void 0 !== v) {
			var n = v;
			v = void 0;
			h++;
			while (void 0 !== n) {
				var r = n.u;
				n.u = void 0;
				n.f &= -3;
				if (!(8 & n.f) && w$1(n)) try {
					n.c();
				} catch (n) {
					if (!t) {
						i = n;
						t = !0;
					}
				}
				n = r;
			}
		}
		h = 0;
		e--;
		if (t) throw i;
	} else e--;
}
function n(i) {
	if (e > 0) return i();
	u = ++s;
	e++;
	try {
		return i();
	} finally {
		t();
	}
}
var r, o = void 0;
function f(i) {
	var t = o, n = r;
	o = void 0;
	r = void 0;
	try {
		return i();
	} finally {
		o = t;
		r = n;
	}
}
var v = void 0, e = 0, h = 0, s = 0, u = 0, c = void 0, a = 0;
function d(i) {
	if (void 0 !== o) {
		var t = i.n;
		if (void 0 === t || t.t !== o) {
			t = {
				i: 0,
				S: i,
				p: o.s,
				n: void 0,
				t: o,
				e: void 0,
				x: void 0,
				r: t
			};
			if (void 0 !== o.s) o.s.n = t;
			o.s = t;
			i.n = t;
			if (32 & o.f) i.S(t);
			return t;
		} else if (-1 === t.i) {
			t.i = 0;
			if (void 0 !== t.n) {
				t.n.p = t.p;
				if (void 0 !== t.p) t.p.n = t.n;
				t.p = o.s;
				t.n = void 0;
				o.s.n = t;
				o.s = t;
			}
			return t;
		}
	}
}
function l(i, t) {
	this.v = i;
	this.i = 0;
	this.n = void 0;
	this.t = void 0;
	this.l = 0;
	this.W = null == t ? void 0 : t.watched;
	this.Z = null == t ? void 0 : t.unwatched;
	this.name = null == t ? void 0 : t.name;
}
l.prototype.brand = i;
l.prototype.h = function() {
	return !0;
};
l.prototype.S = function(i) {
	var t = this, n = this.t;
	if (n !== i && void 0 === i.e) {
		i.x = n;
		this.t = i;
		if (void 0 !== n) n.e = i;
		else f(function() {
			var i;
			null == (i = t.W) || i.call(t);
		});
	}
};
l.prototype.U = function(i) {
	var t = this;
	if (void 0 !== this.t) {
		var n = i.e, r = i.x;
		if (void 0 !== n) {
			n.x = r;
			i.e = void 0;
		}
		if (void 0 !== r) {
			r.e = n;
			i.x = void 0;
		}
		if (i === this.t) {
			this.t = r;
			if (void 0 === r) f(function() {
				var i;
				null == (i = t.Z) || i.call(t);
			});
		}
	}
};
l.prototype.subscribe = function(i) {
	var t = this;
	return x(function() {
		var n = t.value;
		f(function() {
			return i(n);
		});
	}, { name: "sub" });
};
l.prototype.valueOf = function() {
	return this.value;
};
l.prototype.toString = function() {
	return this.value + "";
};
l.prototype.toJSON = function() {
	return this.value;
};
l.prototype.peek = function() {
	var i = this;
	return f(function() {
		return i.value;
	});
};
Object.defineProperty(l.prototype, "value", {
	get: function() {
		var i = d(this);
		if (void 0 !== i) i.i = this.i;
		return this.v;
	},
	set: function(i) {
		if (i !== this.v) {
			if (h > 100) throw new Error("Cycle detected");
			(function(i) {
				if (0 !== e && 0 === h) {
					if (i.l !== u) {
						i.l = u;
						c = {
							S: i,
							v: i.v,
							i: i.i,
							o: c
						};
					}
				}
			})(this);
			this.v = i;
			this.i++;
			a++;
			e++;
			try {
				for (var n = this.t; void 0 !== n; n = n.x) n.t.N();
			} finally {
				t();
			}
		}
	}
});
function y(i, t) {
	return new l(i, t);
}
function w$1(i) {
	for (var t = i.s; void 0 !== t; t = t.n) if (t.S.i !== t.i || !t.S.h() || t.S.i !== t.i) return !0;
	return !1;
}
function b$1(i) {
	for (var t = i.s; void 0 !== t; t = t.n) {
		var n = t.S.n;
		if (void 0 !== n) t.r = n;
		t.S.n = t;
		t.i = -1;
		if (void 0 === t.n) {
			i.s = t;
			break;
		}
	}
}
function _$1(i) {
	var t = i.s, n = void 0;
	while (void 0 !== t) {
		var r = t.p;
		if (-1 === t.i) {
			t.S.U(t);
			if (void 0 !== r) r.n = t.n;
			if (void 0 !== t.n) t.n.p = r;
		} else n = t;
		t.S.n = t.r;
		if (void 0 !== t.r) t.r = void 0;
		t = r;
	}
	i.s = n;
}
function j$1(i, t) {
	l.call(this, void 0, t);
	this.x = i;
	this.s = void 0;
	this.g = a - 1;
	this.f = 4;
}
j$1.prototype = new l();
j$1.prototype.h = function() {
	this.f &= -3;
	if (1 & this.f) return !1;
	if (32 == (36 & this.f)) return !0;
	this.f &= -5;
	if (this.g === a) return !0;
	this.g = a;
	this.f |= 1;
	if (this.i > 0 && !w$1(this)) {
		this.f &= -2;
		return !0;
	}
	var i = o;
	try {
		b$1(this);
		o = this;
		var t = this.x();
		if (16 & this.f || this.v !== t || 0 === this.i) {
			this.v = t;
			this.f &= -17;
			this.i++;
		}
	} catch (i) {
		this.v = i;
		this.f |= 16;
		this.i++;
	}
	o = i;
	_$1(this);
	this.f &= -2;
	return !0;
};
j$1.prototype.S = function(i) {
	if (void 0 === this.t) {
		this.f |= 36;
		for (var t = this.s; void 0 !== t; t = t.n) t.S.S(t);
	}
	l.prototype.S.call(this, i);
};
j$1.prototype.U = function(i) {
	if (void 0 !== this.t) {
		l.prototype.U.call(this, i);
		if (void 0 === this.t) {
			this.f &= -33;
			for (var t = this.s; void 0 !== t; t = t.n) t.S.U(t);
		}
	}
};
j$1.prototype.N = function() {
	if (!(2 & this.f)) {
		this.f |= 6;
		for (var i = this.t; void 0 !== i; i = i.x) i.t.N();
	}
};
Object.defineProperty(j$1.prototype, "value", { get: function() {
	if (1 & this.f) throw new Error("Cycle detected");
	var i = d(this);
	this.h();
	if (void 0 !== i) i.i = this.i;
	if (16 & this.f) throw this.v;
	return this.v;
} });
function p(i, t) {
	return new j$1(i, t);
}
function O(i) {
	var n = i.j;
	i.j = void 0;
	if ("function" == typeof n) {
		e++;
		var r = o;
		o = void 0;
		try {
			n();
		} catch (t) {
			i.x = void 0;
			i.f &= -2;
			i.f |= 8;
			m$1(i);
			throw t;
		} finally {
			o = r;
			t();
		}
	}
}
function m$1(i) {
	for (var t = i.s; void 0 !== t; t = t.n) t.S.U(t);
	i.s = void 0;
	O(i);
}
function g$1(i) {
	if (o !== this) throw new Error("Out-of-order effect");
	_$1(this);
	o = i;
	this.f &= -2;
	try {
		if (8 & this.f) m$1(this);
	} finally {
		t();
	}
}
function S$1(i, t) {
	this.x = i;
	this.j = void 0;
	this.s = void 0;
	this.u = void 0;
	this.f = 32;
	this.name = null == t ? void 0 : t.name;
	if (r) r.push(this);
}
S$1.prototype.c = function() {
	var i = this.S();
	try {
		if (8 & this.f) return;
		if (void 0 === this.x) return;
		var t = this.x();
		if ("function" == typeof t) this.j = t;
	} finally {
		i();
	}
};
S$1.prototype.S = function() {
	if (1 & this.f) throw new Error("Cycle detected");
	this.f |= 1;
	this.f &= -9;
	O(this);
	b$1(this);
	e++;
	var i = o;
	o = this;
	return g$1.bind(this, i);
};
S$1.prototype.N = function() {
	if (!(2 & this.f)) {
		this.f |= 2;
		this.u = v;
		v = this;
	}
};
S$1.prototype.d = function() {
	this.x = void 0;
	this.f |= 8;
	if (!(1 & this.f)) m$1(this);
};
S$1.prototype.dispose = function() {
	this.d();
};
function x(i, t) {
	var n = new S$1(i, t);
	try {
		n.c();
	} catch (i) {
		n.d();
		throw i;
	}
	var r = n.d.bind(n);
	r[Symbol.dispose] = r;
	return r;
}
function E(i) {
	return function() {
		var t = arguments, r = this;
		return n(function() {
			return f(function() {
				return i.apply(r, [].slice.call(t));
			});
		});
	};
}
function C$1() {
	var i = r;
	r = [];
	return function() {
		var t = r;
		if (r && i) i = i.concat(r);
		r = i;
		return t;
	};
}
var k$1 = function(i, t) {
	t.push(i);
	for (var n = "[object Object]" === Object.prototype.toString.call(i), r = Object.create(null), o = i; o && o !== Object.prototype; o = n && Object.getPrototypeOf(o)) {
		var f = Object.getOwnPropertyDescriptors(o);
		for (var v in f) if (!r[v]) {
			r[v] = !0;
			var e = f[v].value;
			if ("function" == typeof e) {
				if ("constructor" !== v) i[v] = E(e);
			} else if (o === i && "object" == typeof e && null !== e && !("brand" in e) && t.indexOf(e) < 0) k$1(e, t);
		}
	}
};
function P(i) {
	return function() {
		var t, o, f = C$1();
		try {
			o = i.apply(void 0, [].slice.call(arguments));
		} catch (i) {
			var v = r;
			r = void 0;
			if (v) try {
				n(function() {
					for (var i = 0; i < v.length; i++) try {
						v[i].dispose();
					} catch (i) {}
				});
			} catch (i) {}
			throw i;
		} finally {
			t = f();
		}
		k$1(o, []);
		o[Symbol.dispose] = E(function(i, n) {
			var r = t;
			if (i !== o) t = void 0;
			if (r) for (var f = 0; f < r.length; f++) {
				var v = r[f];
				if (i !== o) v.dispose();
				else if (n) {
					if (v.x && 8 & v.f) v.c();
				} else {
					v.f |= 8;
					if (!(1 & v.f)) m$1(v);
				}
			}
		});
		return o;
	};
}
function T(i, t) {
	var r = new l(void 0, t), o = new l(!1), f = new l(!1), v = new l(!1), e = new l(void 0), h = r;
	h.pending = o;
	h.settled = f;
	h.failed = v;
	h.error = e;
	h.settlement = void 0;
	var s, u = 0;
	function c() {
		h.settlement = void 0;
		s?.();
		s = void 0;
	}
	function a(i, t, v) {
		if (i === u) n(function() {
			if (t) e.value = v;
			else {
				e.value = void 0;
				r.value = v;
			}
			h.failed.value = t;
			f.value = !0;
			o.value = !1;
			c();
		});
	}
	h.dispose = x(function() {
		var t, n, r = this, f = ++u;
		try {
			n = null != (t = i()) && "function" == typeof t.then;
		} catch (i) {
			a(f, !0, i);
			return function() {
				if (f === u) u++;
			};
		}
		if (n) {
			h.settlement = new Promise(function(i) {
				s = i;
			});
			o.value = !0;
			Promise.resolve(t).then(function(i) {
				return a(f, !1, i);
			}, function(i) {
				return a(f, !0, i);
			});
		} else a(f, !1, t);
		return function i() {
			if (r.x && 8 & r.f) r.j = i;
			else if (f === u) {
				u++;
				o.value = !1;
				c();
			}
		};
	}, { name: null == t ? void 0 : t.name });
	return h;
}
// node_modules/@preact/signals/dist/signals.module.js
var m, y$1, _, b = "undefined" != typeof window && !!window.__PREACT_SIGNALS_DEVTOOLS__, g = [], w = [];
x(function() {
	m = this.N;
})();
function k(n, i) {
	n$1[n] = i.bind(null, n$1[n] || function() {});
}
function A(n) {
	if (_) {
		var i = _;
		_ = void 0;
		i();
	}
	_ = n && n.S();
}
function q(n) {
	var i = this, r = n.data, t = useSignal(r);
	t.name = "ReactiveDom";
	t.value = r;
	var e = A$1(function() {
		var n = i, r = i.__v;
		while (r = r.__) if (r.__c) {
			r.__c.__$f |= 4;
			break;
		}
		var f = p(function() {
			var n = t.value.value;
			return 0 === n ? 0 : !0 === n ? "" : n || "";
		}), e = p(function() {
			return !Array.isArray(f.value) && !r$1(f.value);
		}), u = x(function() {
			this.N = C;
			if (e.value) {
				var i = f.value;
				if (n.__v && n.__v.__e && 3 === n.__v.__e.nodeType) n.__v.__e.data = i;
			}
		}), a = i.__$u.d;
		i.__$u.d = function() {
			u();
			a.call(this);
		};
		return [e, f];
	}, []), u = e[0], a = e[1];
	return u.value ? a.peek() : a.value;
}
q.displayName = "ReactiveTextNode";
Object.defineProperties(l.prototype, {
	constructor: {
		configurable: !0,
		value: k$2($, null).constructor
	},
	type: {
		configurable: !0,
		value: q
	},
	props: {
		configurable: !0,
		get: function() {
			var n = this;
			return { data: { get value() {
				return n.value;
			} } };
		}
	},
	__b: {
		configurable: !0,
		value: 1
	}
});
k("__b", function(n, i) {
	A();
	y$1 = void 0;
	if ("string" == typeof i.type) {
		var r, t = i.props;
		for (var o in t) if ("children" !== o) {
			var f = t[o];
			if (f instanceof l) {
				if (!r) i.__np = r = {};
				r[o] = f;
				t[o] = f.peek();
			}
		}
	}
	n(i);
});
k("__r", function(n, r) {
	n(r);
	if (r.type !== $) {
		A();
		var t, o = r.__c;
		if (o) {
			o.__$f &= -2;
			if (void 0 === (t = o.__$u)) o.__$u = t = function(n, i) {
				var r;
				x(function() {
					r = this;
				}, { name: i });
				r.c = n;
				return r;
			}(function(n) {
				return function() {
					var i;
					if (b) null == (i = this.y) || i.call(this);
					n.__$f |= 1;
					n.setState({});
				};
			}(o), "function" == typeof r.type ? r.type.displayName || r.type.name : "");
		}
		y$1 = o;
		A(t);
	}
});
k("__e", function(n, i, r, t) {
	A();
	y$1 = void 0;
	n(i, r, t);
});
k("diffed", function(n, i) {
	A();
	y$1 = void 0;
	var r;
	if ("string" == typeof i.type && (r = i.__e)) {
		var t = i.__np, o = i.props, f = r.U;
		if (f) for (var e in f) {
			var u = f[e];
			if (!(void 0 === u || t && e in t)) {
				u.d();
				f[e] = void 0;
			}
		}
		if (t) {
			if (!f) {
				f = {};
				r.U = f;
			}
			for (var a in t) {
				var c = f[a], v = t[a];
				if (void 0 === c) {
					c = S(r, a, v, o);
					f[a] = c;
				} else c.o(v, o);
			}
		}
	}
	n(i);
});
function S(n, i, r, t) {
	var o = i in n && void 0 === n.ownerSVGElement, f = y(r);
	return {
		o: function(n, i) {
			f.value = n;
			t = i;
		},
		d: x(function() {
			this.N = C;
			var r = f.value.value;
			if (t[i] !== r) {
				t[i] = r;
				if (o) n[i] = r;
				else if (null != r && (!1 !== r || "-" === i[4])) n.setAttribute(i, r);
				else n.removeAttribute(i);
			}
		})
	};
}
k("unmount", function(n, i) {
	if ("string" == typeof i.type) {
		var r = i.__e;
		if (r) {
			var t = r.U;
			if (t) {
				r.U = void 0;
				for (var o in t) {
					var f = t[o];
					if (f) f.d();
				}
			}
		}
		var e = i.__np;
		if (e) {
			var u = i.props;
			for (var a in e) u[a] = e[a];
		}
		i.__np = void 0;
	} else {
		var c = i.__c;
		if (c) {
			c.__$f |= 8;
			var v = c.__$u;
			if (v) {
				c.__$u = void 0;
				v.d();
			}
			var s = c.__$m;
			if (s) {
				c.__$m = void 0;
				var l;
				while (l = s.pop()) if (l[Symbol.dispose]) l[Symbol.dispose]();
			}
		}
	}
	n(i);
});
k("__k", function(n) {
	return f(n);
});
k("__h", function(n, i, r, t) {
	if (t < 3) i.__$f |= 2;
	n(i, r, t);
});
x$2.prototype.shouldComponentUpdate = function(n, i) {
	if (this.__R) return !0;
	var r = this.__$u, t = r && void 0 !== r.s;
	for (var o in i) return !0;
	if (this.__f || "boolean" == typeof this.u && !0 === this.u) {
		var f = 2 & this.__$f;
		if (!(t || f || 4 & this.__$f)) return !0;
		if (1 & this.__$f) return !0;
	} else {
		if (!(t || 4 & this.__$f)) return !0;
		if (3 & this.__$f) return !0;
	}
	for (var e in n) if ("__source" !== e && n[e] !== this.props[e]) return !0;
	for (var u in this.props) if (!(u in n)) return !0;
	return !1;
};
function useSignal(n, i) {
	return A$1(function() {
		return y(n, i);
	}, []);
}
function useComputed(n, i) {
	var r = _$2(n);
	r.current = n;
	y$1.__$f |= 4;
	return A$1(function() {
		return p(function() {
			return r.current();
		}, i);
	}, []);
}
function T$1(n, i) {
	var r = _$2("function" == typeof n ? n : void 0);
	if ("function" == typeof n) r.current = n;
	var t = A$1(function() {
		return "function" == typeof n ? y(!1) : void 0;
	}, []), o = A$1(function() {
		return t ? T(function() {
			return t.value ? r.current() : new Promise(function() {});
		}, i) : void 0;
	}, []), a = o || n;
	d$1(function() {
		if (o && t) {
			t.value = !0;
			return function() {
				t.value = !1;
			};
		}
	}, [a]);
	if (!1 !== (null == i ? void 0 : i.throwOnError) && a.failed.value) {
		var c = a.error.value;
		throw void 0 === c ? /* @__PURE__ */ new Error("Async computed failed without an error") : c;
	}
	if (void 0 === o && null != i && i.suspend && !a.settled.value && a.settlement) throw a.settlement;
	return a;
}
var x$1 = "undefined" == typeof requestAnimationFrame ? setTimeout : function(n) {
	var i = function() {
		clearTimeout(r);
		cancelAnimationFrame(t);
		n();
	}, r = setTimeout(i, 35), t = requestAnimationFrame(i);
}, F = function(n) {
	queueMicrotask(function() {
		queueMicrotask(n);
	});
};
function M() {
	n(function() {
		var n;
		while (n = g.shift()) m.call(n);
	});
}
function R() {
	if (1 === g.push(this)) (n$1.requestAnimationFrame || x$1)(M);
}
function j() {
	n(function() {
		var n;
		while (n = w.shift()) m.call(n);
	});
}
function C() {
	if (1 === w.push(this)) (n$1.requestAnimationFrame || F)(j);
}
function useSignalEffect(n, i) {
	var r = _$2(n);
	r.current = n;
	var t = y$1;
	y$2(function() {
		return x(function() {
			this.N = R;
			if (!(t && 8 & t.__$f)) return r.current();
		}, i);
	}, []);
}
function D(n) {
	var i = y$1, r = A$1(function() {
		var r = f(function() {
			return n();
		});
		if (i) (i.__$m || (i.__$m = [])).push(r);
		return r;
	}, []), t = _$2(!1);
	d$1(function() {
		var n = r[Symbol.dispose];
		if (n) {
			if (t.current) {
				t.current = !1;
				n(r, 1);
			}
			return function() {
				if (!(i && 8 & i.__$f)) {
					t.current = !0;
					n(r, 0);
				}
			};
		}
	}, [r]);
	return r;
}
export { l as Signal, E as action, T as asyncComputed, n as batch, p as computed, P as createModel, x as effect, y as signal, f as untracked, T$1 as useAsyncComputed, useComputed, D as useModel, useSignal, useSignalEffect };
