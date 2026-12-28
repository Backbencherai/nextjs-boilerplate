/* Air and clouds of Hawai Mahal. Sunlight goes through the real layers of the air (Rayleigh, haze, ozone, light that is
   scattered more than once) and into clouds that are heaps of thousands of balls, made ragged with cell noise.

   sky spheres.bin params.txt out.raw
     mode=pano    a picture all around, x = direction, y = height over the horizon; linear RGB
     mode=six     one cloud from the front, lit from six sides, one number each, and how much it covers
     mode=flash   the panorama lit by three points inside the clouds (R, G, B), for lightning
   gcc -O3 -march=native -ffast-math -fopenmp sky.c -lm -o sky */
#include <math.h>
#include <omp.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } v3;
typedef struct { float r, g, b; } rgb;
static inline v3 V(float x, float y, float z) { return (v3){x, y, z}; }
static inline v3 add(v3 a, v3 b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline v3 mul(v3 a, float k) { return V(a.x * k, a.y * k, a.z * k); }
static inline float dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mixf(float a, float b, float k) { return a + (b - a) * k; }
static inline float smooth(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static inline uint32_t h32(uint32_t x) { x ^= x >> 16; x *= 0x7feb352d; x ^= x >> 15; x *= 0x846ca68b; return x ^ (x >> 16); }
static inline float hf(int x, int y, int z, int k) { return (h32((uint32_t)x * 73856093u ^ (uint32_t)y * 19349663u ^ (uint32_t)z * 83492791u ^ (uint32_t)k * 2654435761u) >> 8) * (1.f / 16777216.f); }

/* ---- params */
static char keys[128][32], vals[128][160]; static int nk;
static void readp(const char *f) { FILE *p = fopen(f, "r"); char l[256]; while (fgets(l, 256, p)) { char *e = strchr(l, '='); if (!e) continue; *e = 0; strncpy(keys[nk], l, 31); strncpy(vals[nk], e + 1, 159); vals[nk][strcspn(vals[nk], "\n")] = 0; nk++; } fclose(p); }
static const char *str(const char *k, const char *d) { for (int i = 0; i < nk; i++) if (!strcmp(keys[i], k)) return vals[i]; return d; }
static float num(const char *k, float d) { const char *s = str(k, 0); return s ? (float)atof(s) : d; }
static v3 vec(const char *k, v3 d) { const char *s = str(k, 0); if (s) sscanf(s, "%f,%f,%f", &d.x, &d.y, &d.z); return d; }

/* ---- noise that repeats: heaps of round cells, three sizes in one */
#define N 128
static float *CELL, *SOFT;
static float worley(float x, float y, float z, int f, int seed) {
  int ix = floorf(x), iy = floorf(y), iz = floorf(z); float best = 9;
  for (int c = -1; c <= 1; c++) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
    int X = ((ix + a) % f + f) % f, Y = ((iy + b) % f + f) % f, Z = ((iz + c) % f + f) % f;
    float dx = ix + a + hf(X, Y, Z, seed) - x, dy = iy + b + hf(X, Y, Z, seed + 1) - y, dz = iz + c + hf(X, Y, Z, seed + 2) - z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
  return sqrtf(best);
}
static float grad(int x, int y, int z, int f, int seed, float dx, float dy, float dz) { x = (x % f + f) % f; y = (y % f + f) % f; z = (z % f + f) % f; float a = hf(x, y, z, seed) * 6.2831853f, u = hf(x, y, z, seed + 7) * 2 - 1, s = sqrtf(1 - u * u); return cosf(a) * s * dx + sinf(a) * s * dy + u * dz; }
static float perlin(float x, float y, float z, int f, int seed) {
  int ix = floorf(x), iy = floorf(y), iz = floorf(z); float a = x - ix, b = y - iy, c = z - iz, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), w = c * c * c * (c * (c * 6 - 15) + 10), g[8];
  for (int i = 0; i < 8; i++) g[i] = grad(ix + (i & 1), iy + ((i >> 1) & 1), iz + (i >> 2), f, seed, a - (i & 1), b - ((i >> 1) & 1), c - (i >> 2));
  return mixf(mixf(mixf(g[0], g[1], u), mixf(g[2], g[3], u), v), mixf(mixf(g[4], g[5], u), mixf(g[6], g[7], u), v), w);
}
static void noises(void) {
  CELL = malloc(sizeof(float) * N * N * N); SOFT = malloc(sizeof(float) * N * N * N);
#pragma omp parallel for schedule(dynamic)
  for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) {
    float x = (i + .5f) / N, y = (j + .5f) / N, z = (k + .5f) / N;
    float w = .60f * (1 - worley(x * 6, y * 6, z * 6, 6, 11)) + .27f * (1 - worley(x * 13, y * 13, z * 13, 13, 31)) + .13f * (1 - worley(x * 27, y * 27, z * 27, 27, 51));
    CELL[(k * N + j) * N + i] = w;
    SOFT[(k * N + j) * N + i] = perlin(x * 5, y * 5, z * 5, 5, 71) + .5f * perlin(x * 10, y * 10, z * 10, 10, 91) + .25f * perlin(x * 20, y * 20, z * 20, 20, 95);
  }
  double m = 0; for (int i = 0; i < N * N * N; i++) m += CELL[i]; m /= N * N * N; for (int i = 0; i < N * N * N; i++) CELL[i] -= m;
}
static inline float tex(const float *T, float x, float y, float z) {
  x = (x - floorf(x)) * N; y = (y - floorf(y)) * N; z = (z - floorf(z)) * N; int i = (int)x, j = (int)y, k = (int)z; float a = x - i, b = y - j, c = z - k; i &= N - 1; j &= N - 1; k &= N - 1;
  int i1 = (i + 1) & (N - 1), j1 = ((j + 1) & (N - 1)) * N, k1 = ((k + 1) & (N - 1)) * N * N; j *= N; k *= N * N;
#define T_(a, b, c) T[(c) + (b) + (a)]
  float p = mixf(T_(i, j, k), T_(i1, j, k), a), q = mixf(T_(i, j1, k), T_(i1, j1, k), a), r = mixf(T_(i, j, k1), T_(i1, j, k1), a), s = mixf(T_(i, j1, k1), T_(i1, j1, k1), a);
  return mixf(mixf(p, q, b), mixf(r, s, b), c);
}

/* ---- the clouds: how deep inside a point is (in metres), below zero outside */
static int GX, GY, GZ; static v3 lo; static float vox; static float *S;
#define AT(i, j, k) (((size_t)(k) * GY + (j)) * GX + (i))
static inline float grid(const float *G, int gx, int gy, int gz, float q, v3 p, float out) {
  float x = (p.x - lo.x) * q - .5f, y = (p.y - lo.y) * q - .5f, z = (p.z - lo.z) * q - .5f;
  if (x < 0 || y < 0 || z < 0 || x >= gx - 1.001f || y >= gy - 1.001f || z >= gz - 1.001f) { if (out > 1e8f) { x = clampf(x, 0, gx - 1.01f); y = clampf(y, 0, gy - 1.01f); z = clampf(z, 0, gz - 1.01f); } else return out; }
  int i = (int)x, j = (int)y, k = (int)z; float a = x - i, b = y - j, c = z - k; size_t o = ((size_t)k * gy + j) * gx + i, dy = gx, dz = (size_t)gx * gy;
  return mixf(mixf(mixf(G[o], G[o + 1], a), mixf(G[o + dy], G[o + dy + 1], a), b), mixf(mixf(G[o + dz], G[o + dz + 1], a), mixf(G[o + dz + dy], G[o + dz + dy + 1], a), b), c);
}
static void edt1(float *f, int n, float *d, int *v, float *z) {
  int k = 0; v[0] = 0; z[0] = -1e20f; z[1] = 1e20f;
  for (int q = 1; q < n; q++) { float s; do { s = ((f[q] + (float)q * q) - (f[v[k]] + (float)v[k] * v[k])) / (2.f * (q - v[k])); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20f; }
  k = 0; for (int q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (float)(q - v[k]) * (q - v[k]) + f[v[k]]; }
}
static void heap(const char *file) {
  FILE *f = fopen(file, "rb"); fseek(f, 0, SEEK_END); long n = ftell(f) / 16; rewind(f); float *b = malloc(n * 16); if (fread(b, 16, n, f) != (size_t)n) exit(2); fclose(f);
  size_t tot = (size_t)GX * GY * GZ; S = malloc(tot * 4);
#pragma omp parallel for
  for (size_t i = 0; i < tot; i++) S[i] = -1e9f;
#pragma omp parallel
  { int T = omp_get_num_threads(), t = omp_get_thread_num(), k0 = (int)((long)GZ * t / T), k1 = (int)((long)GZ * (t + 1) / T);
    for (long s = 0; s < n; s++) {
      float cx = (b[s * 4] - lo.x) / vox - .5f, cy = (b[s * 4 + 1] - lo.y) / vox - .5f, cz = (b[s * 4 + 2] - lo.z) / vox - .5f, r = b[s * 4 + 3] / vox;
      int za = fmaxf(k0, ceilf(cz - r)), zb = fminf(k1 - 1, floorf(cz + r)); if (za > zb) continue;
      int xa = fmaxf(0, ceilf(cx - r)), xb = fminf(GX - 1, floorf(cx + r)), ya = fmaxf(0, ceilf(cy - r)), yb = fminf(GY - 1, floorf(cy + r));
      for (int k = za; k <= zb; k++) for (int j = ya; j <= yb; j++) { float d2 = (k - cz) * (k - cz) + (j - cy) * (j - cy); if (d2 > r * r) continue; float *q = S + AT(0, j, k); for (int i = xa; i <= xb; i++) { float e = d2 + (i - cx) * (i - cx); if (e < r * r) { float v = (r - sqrtf(e)) * vox; if (v > q[i]) q[i] = v; } } }
    } }
  /* outside: the way to the next cloud */
  float *D = malloc(tot * 4);
#pragma omp parallel for
  for (size_t i = 0; i < tot; i++) D[i] = S[i] > 0 ? 0 : 1e12f;
  int M = GX > GY ? GX : GY; if (GZ > M) M = GZ;
#pragma omp parallel
  { float *f1 = malloc(M * 4), *d1 = malloc(M * 4), *z1 = malloc((M + 1) * 4); int *v1 = malloc(M * 4);
#pragma omp for
    for (int k = 0; k < GZ; k++) for (int j = 0; j < GY; j++) { float *q = D + AT(0, j, k); memcpy(f1, q, GX * 4); edt1(f1, GX, d1, v1, z1); memcpy(q, d1, GX * 4); }
#pragma omp for
    for (int k = 0; k < GZ; k++) for (int i = 0; i < GX; i++) { for (int j = 0; j < GY; j++) f1[j] = D[AT(i, j, k)]; edt1(f1, GY, d1, v1, z1); for (int j = 0; j < GY; j++) D[AT(i, j, k)] = d1[j]; }
#pragma omp for
    for (int j = 0; j < GY; j++) for (int i = 0; i < GX; i++) { for (int k = 0; k < GZ; k++) f1[k] = D[AT(i, j, k)]; edt1(f1, GZ, d1, v1, z1); for (int k = 0; k < GZ; k++) D[AT(i, j, k)] = d1[k]; }
    free(f1); free(d1); free(z1); free(v1); }
#pragma omp parallel for
  for (size_t i = 0; i < tot; i++) if (S[i] <= 0) S[i] = -sqrtf(fminf(D[i], 1e10f)) * vox;
  free(D); free(b); fprintf(stderr, "%ld balls, %d x %d x %d\n", n, GX, GY, GZ);
}
static float sig, soft_, a1, a2, a3, l1, l2, l3, warp, base_, floorS;
static inline float inside(v3 p) { return grid(S, GX, GY, GZ, 1 / vox, p, -400); }
static inline float rough(v3 p) { float s = inside(p); if (base_ > -1e8f) s = fminf(s, (p.y - base_) * floorS); return clampf((s + a1 * .12f) / (soft_ * 2), 0, 1) * sig; }
static inline float fine(v3 p, float s, float far) {
  if (warp > 0) { float w = warp * clampf(1 - s / 200, 0, 1); p.x += w * tex(SOFT, p.x / l2, p.y / l2, p.z / l2); p.y += w * tex(SOFT, p.y / l2 + .37f, p.z / l2, p.x / l2); p.z += w * tex(SOFT, p.z / l2, p.x / l2 + .71f, p.y / l2); }
  if (base_ > -1e8f) s = fminf(s, (p.y - base_) * floorS + 30 * tex(SOFT, p.x / l1, .2f, p.z / l1));
  s += a1 * tex(CELL, p.x / l1, p.y / l1, p.z / l1); if (s < -a2) return 0;
  s += a2 * tex(CELL, (p.x * .8f + p.z * .6f) / l2, p.y / l2, (p.z * .8f - p.x * .6f) / l2); if (far < 9000 && s > -a3 && a3 > 0) s += a3 * tex(CELL, (p.x * .6f - p.y * .8f) / l3, (p.y * .6f + p.x * .8f) / l3, p.z / l3);
  return clampf(s / soft_, 0, 1) * sig;
}

/* ---- light that is left on the way out of the clouds, for a direction, on a coarser grid */
typedef struct { float *g; int x, y, z; float q; } Vol;
static Vol depth(v3 d, int sub, float len, int steps) {
  Vol v = {0, GX / sub, GY / sub, GZ / sub, 1 / (vox * sub)}; v.g = malloc((size_t)v.x * v.y * v.z * 4);
#pragma omp parallel for schedule(dynamic, 4)
  for (int k = 0; k < v.z; k++) for (int j = 0; j < v.y; j++) for (int i = 0; i < v.x; i++) {
    v3 p = V(lo.x + (i + .5f) * vox * sub, lo.y + (j + .5f) * vox * sub, lo.z + (k + .5f) * vox * sub); float o = 0, t = 0, e = vox * .9f;
    if (inside(p) > -vox * sub * 2.5f) for (int s = 0; s < steps && t < len; s++) { float h = e; v3 q = add(p, mul(d, t + h * .5f)); if (q.y > lo.y + GY * vox) break; float in = inside(q); if (in < -2 * vox) h = fmaxf(h, -in * .8f); else o += rough(q) * h; t += h; e *= 1.05f; }
    v.g[((size_t)k * v.y + j) * v.x + i] = o; }
  return v;
}
static Vol soften(Vol v, int n, int times) {
  Vol o = v; size_t tot = (size_t)v.x * v.y * v.z; float *a = malloc(tot * 4), *b = malloc(tot * 4); for (size_t i = 0; i < tot; i++) a[i] = sqrtf(v.g[i]); int dim[3] = {v.x, v.y, v.z}; size_t str[3] = {1, v.x, (size_t)v.x * v.y};
  for (int t = 0; t < times; t++) for (int c = 0; c < 3; c++) { int L = dim[c]; size_t st = str[c];
#pragma omp parallel for schedule(static)
      for (size_t l = 0; l < tot / L; l++) { size_t o0 = c == 0 ? l * L : c == 1 ? (l / v.x) * (size_t)v.x * v.y + l % v.x : l; double run = 0; for (int i = -n; i <= n; i++) run += a[o0 + st * (i < 0 ? 0 : i > L - 1 ? L - 1 : i)]; for (int i = 0; i < L; i++) { b[o0 + st * i] = run / (2 * n + 1); int q = i + n + 1, r = i - n; run += a[o0 + st * (q > L - 1 ? L - 1 : q)] - a[o0 + st * (r < 0 ? 0 : r)]; } }
      float *z = a; a = b; b = z; }
#pragma omp parallel for
  for (size_t i = 0; i < tot; i++) a[i] *= a[i];
  free(b); o.g = a; return o;
}
static inline float look(const Vol *v, v3 p) { return grid(v->g, v->x, v->y, v->z, v->q, p, 1e9f); }

/* ---- air */
static const float RG = 6360e3f, RT = 6460e3f; static rgb *TL, *ML; static float haze = 1;
#define TW 256
#define TH 64
#define MW 32
typedef struct { rgb ray, ext; float mie; } Air;
static inline Air air(float h) { h *= 1e-3f; float r = expf(-h / 8), m = expf(-h / 1.2f) * haze, o = fmaxf(0, 1 - fabsf(h - 25) / 15); Air a; a.ray = (rgb){5.802e-6f * r, 13.558e-6f * r, 33.1e-6f * r}; a.mie = 3.996e-6f * m; float ab = 4.4e-6f * m; a.ext = (rgb){a.ray.r + a.mie + ab + .65e-6f * o, a.ray.g + a.mie + ab + 1.881e-6f * o, a.ray.b + a.mie + ab + .085e-6f * o}; return a; }
static inline float hit(float r, float mu, float R) { float d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + (R > r ? sqrtf(d) : -sqrtf(d)); }
static void transLUT(void) {
  TL = malloc(sizeof(rgb) * TW * TH);
#pragma omp parallel for
  for (int j = 0; j < TH; j++) for (int i = 0; i < TW; i++) { float r = RG + (RT - RG) * powf((j + .5f) / TH, 2), mu = -.25f + 1.25f * (i + .5f) / TW, L = hit(r, mu, RT); double a = 0, b = 0, c = 0; int n = 200; for (int s = 0; s < n; s++) { float t = L * (s + .5f) / n, h = sqrtf(r * r + t * t + 2 * r * t * mu) - RG; Air q = air(fmaxf(h, 0)); a += q.ext.r; b += q.ext.g; c += q.ext.b; } float e = L / n; TL[j * TW + i] = (rgb){exp(-a * e), exp(-b * e), exp(-c * e)}; }
}
static inline rgb trans(float r, float mu) {
  float d = -sqrtf(fmaxf(0, 1 - (RG / r) * (RG / r))), sh = smooth(-.012f, .012f, mu - d), x = clampf((mu + .25f) / 1.25f * TW - .5f, 0, TW - 1.001f), y = clampf(sqrtf(clampf((r - RG) / (RT - RG), 0, 1)) * TH - .5f, 0, TH - 1.001f); int i = x, j = y; float a = x - i, b = y - j; rgb *p = TL + j * TW + i;
#define L_(c) (mixf(mixf(p[0].c, p[1].c, a), mixf(p[TW].c, p[TW + 1].c, a), b) * sh)
  return (rgb){L_(r), L_(g), L_(b)};
}
static float ground = .3f;
static void multiLUT(void) {
  ML = malloc(sizeof(rgb) * MW * MW);
#pragma omp parallel for schedule(dynamic)
  for (int j = 0; j < MW; j++) for (int i = 0; i < MW; i++) {
    float mus = -1 + 2 * (i + .5f) / MW, r = RG + 50 + (RT - RG - 100) * (j + .5f) / MW; double L[3] = {0}, F[3] = {0}; int D = 64;
    for (int q = 0; q < D; q++) { float u = 1 - 2 * (q + .5f) / D, ph = q * 2.399963f, s = sqrtf(1 - u * u); v3 d = V(cosf(ph) * s, u, sinf(ph) * s), sun = V(sqrtf(1 - mus * mus), mus, 0); float tg = hit(r, u, RG), len = tg > 0 ? tg : hit(r, u, RT); double T[3] = {1, 1, 1}; int n = 24;
      for (int k = 0; k < n; k++) { float t = len * (k + .5f) / n, dt = len / n; v3 p = V(d.x * t, r + d.y * t, d.z * t); float R = sqrtf(dot(p, p)); Air a = air(fmaxf(R - RG, 0)); rgb ts = trans(R, dot(p, sun) / R); float sc[3] = {a.ray.r + a.mie, a.ray.g + a.mie, a.ray.b + a.mie}, ex[3] = {a.ext.r, a.ext.g, a.ext.b}, tt[3] = {ts.r, ts.g, ts.b};
        for (int c = 0; c < 3; c++) { double e = exp(-ex[c] * dt), in = (1 - e) / fmaxf(ex[c], 1e-12f); L[c] += T[c] * sc[c] * tt[c] * in / (4 * M_PI); F[c] += T[c] * sc[c] * in; T[c] *= e; } }
      if (tg > 0) { v3 p = V(d.x * tg, r + d.y * tg, d.z * tg); float m = dot(p, sun) / RG; rgb ts = trans(RG + 1, m); float tt[3] = {ts.r, ts.g, ts.b}; for (int c = 0; c < 3; c++) L[c] += T[c] * tt[c] * fmaxf(m, 0) * ground / M_PI; } }
    rgb *o = ML + j * MW + i; float *f = &o->r; for (int c = 0; c < 3; c++) f[c] = (L[c] / D) / (1 - F[c] / D); }
}
static inline rgb multi(float r, float mu) { float x = clampf((mu * .5f + .5f) * MW - .5f, 0, MW - 1.001f), y = clampf((r - RG) / (RT - RG) * MW - .5f, 0, MW - 1.001f); int i = x, j = y; float a = x - i, b = y - j; rgb *p = ML + j * MW + i;
#define M_(c) mixf(mixf(p[0].c, p[1].c, a), mixf(p[MW].c, p[MW + 1].c, a), b)
  return (rgb){M_(r), M_(g), M_(b)}; }
static inline float hg(float c, float g) { float d = 1 + g * g - 2 * g * c; return (1 - g * g) / (12.566371f * d * sqrtf(d)); }

/* the air between the eye and every distance, in a table: a picture 1/16 of the size, 64 distances */
#define AZ 64
static float *AIR; static int AW, AH; static inline float far_(int i) { return 60000 * powf((float)i / (AZ - 1), 2.2f); }
static v3 sun; static float gm = .8f;
static void ray(v3 o, v3 d, float *out /* AZ * 6 */, rgb *sky) {
  float r0 = RG + o.y, cs = dot(d, sun), pr = 3 / (16 * M_PI) * (1 + cs * cs), pm = .75f * hg(cs, gm) + .25f * hg(cs, .55f), tg = hit(r0, d.y, RG), end = tg > 0 ? tg : hit(r0, d.y, RT); double L[3] = {0}, T[3] = {1, 1, 1}; float t = 0;
  for (int k = 0; k < AZ + 60; k++) {
    float to = k < AZ - 1 ? far_(k + 1) : 60000 + (end - 60000) * powf((k - AZ + 2) / 61.f, 2); if (k < AZ && out) { float *q = out + k * 6; for (int c = 0; c < 3; c++) q[c] = L[c], q[c + 3] = T[c]; }
    if (end <= t && k >= AZ - 1) break; float dt = fmaxf(0, fminf(to, end) - t), m = t + dt * .5f; if (dt > 0) { v3 p = V(d.x * m, r0 + d.y * m, d.z * m); float R = sqrtf(dot(p, p)), mu = dot(p, sun) / R; Air a = air(fmaxf(R - RG, 0)); rgb ts = trans(R, mu), ms = multi(R, mu); float ry[3] = {a.ray.r, a.ray.g, a.ray.b}, ex[3] = {a.ext.r, a.ext.g, a.ext.b}, tt[3] = {ts.r, ts.g, ts.b}, mm[3] = {ms.r, ms.g, ms.b};
      for (int c = 0; c < 3; c++) { double e = exp(-ex[c] * dt), in = (1 - e) / fmaxf(ex[c], 1e-12f); L[c] += T[c] * in * ((ry[c] * pr + a.mie * pm) * tt[c] + (ry[c] + a.mie) * mm[c]); T[c] *= e; } }
    t += dt; }
  if (tg > 0 && sky) { v3 p = V(d.x * tg, r0 + d.y * tg, d.z * tg); float m = dot(p, sun) / RG; rgb ts = trans(RG + 1, m); float tt[3] = {ts.r, ts.g, ts.b}, al[3] = {.05f, .09f, .13f}; for (int c = 0; c < 3; c++) L[c] += T[c] * al[c] / M_PI * (tt[c] * fmaxf(m, 0) + .25f); }
  if (sky) *sky = (rgb){L[0], L[1], L[2]};
}

int main(int ac, char **av) {
  readp(av[2]); const char *mode = str("mode", "pano"); double t0 = omp_get_wtime(); int six = !strcmp(mode, "six"), flash = !strcmp(mode, "flash");
  lo = vec("lo", V(-30000, 0, -30000)); vox = num("vox", 60); v3 sz = vec("size", V(60000, 3000, 60000)); GX = sz.x / vox; GY = sz.y / vox; GZ = sz.z / vox;
  sig = num("sigma", .05f); soft_ = num("soft", 18); a1 = num("a1", 130); a2 = num("a2", 45); a3 = num("a3", 0); l1 = num("l1", 1500); l2 = num("l2", 420); l3 = num("l3", 120); warp = num("warp", 0); base_ = num("base", -1e9f); floorS = num("flat", 1);
  int W = num("w", 1024), H = num("h", 435); noises(); heap(av[1]); fprintf(stderr, "heap %.1fs\n", omp_get_wtime() - t0);
  float az = num("sunaz", 40) * M_PI / 180, el = num("sunel", 30) * M_PI / 180; sun = V(sinf(az) * cosf(el), sinf(el), -cosf(az) * cosf(el)); haze = num("haze", 1); gm = num("gm", .8f); ground = num("ground", .3f);
  int sub = num("sub", 2); float *out;

  if (six) {
    v3 D[6] = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}}; Vol v[6]; for (int i = 0; i < 6; i++) v[i] = depth(D[i], sub, 1e5f, 400); fprintf(stderr, "light %.1fs\n", omp_get_wtime() - t0);
    out = calloc((size_t)W * H * 8, 4); float st = num("step", vox * .5f);
#pragma omp parallel for schedule(dynamic, 2)
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      float X = lo.x + (x + .5f) / W * GX * vox, Y = lo.y + (H - y - .5f) / H * GY * vox, z = lo.z + GZ * vox - st * hf(x, y, 1, 5); double T = 1, L[6] = {0}, dz = 0;
      while (z > lo.z && T > .003) { v3 p = V(X, Y, z); float s = inside(p); if (s < -(a1 + a2 + a3) * .62f) { z -= fmaxf(st, (-s - (a1 + a2 + a3) * .62f) * .9f); continue; } float d = fine(p, s, 0); if (d > 0) { double e = exp(-d * st), w = T * (1 - e);
          for (int i = 0; i < 6; i++) { float o = 0, t = st * .5f, h = st; if (T > .06) for (int q = 0; q < 6; q++) { v3 c = add(p, mul(D[i], t + h * .5f)); o += fine(c, inside(c), 0) * h; t += h; h *= 1.55f; } o += look(&v[i], add(p, mul(D[i], t))); float g = D[i].z < 0 ? .5f : D[i].z > 0 ? -.12f : 0, a = 1, b = 1, l = 0; for (int n = 0; n < 6; n++) { l += a * expf(-o * b) * (1 + 1.8f * g); a *= .62f; b *= .42f; g *= .5f; } L[i] += w * l / 2.4f; }
          dz += w * z; T *= e; } z -= st; }
      float *q = out + ((size_t)y * W + x) * 8; for (int i = 0; i < 6; i++) q[i] = L[i]; q[6] = 1 - T; q[7] = dz; }
    FILE *f = fopen(av[3], "wb"); int hd[3] = {W, H, 8}; fwrite(hd, 4, 3, f); fwrite(out, 32, (size_t)W * H, f); fclose(f); fprintf(stderr, "done %.1fs\n", omp_get_wtime() - t0); return 0;
  }

  v3 eye = vec("eye", V(0, 2500, 0)); float y0 = num("yaw0", -100) * M_PI / 180, y1 = num("yaw1", 100) * M_PI / 180, e0 = num("el0", -40) * M_PI / 180, e1 = num("el1", 45) * M_PI / 180; transLUT(); multiLUT();
  rgb E = trans(RG + eye.y, sun.y); float lit = num("lit", 1); E.r *= lit; E.g *= lit; E.b *= lit;
  AW = W / 16 + 2; AH = H / 16 + 2; AIR = malloc((size_t)AW * AH * AZ * 24); rgb *SKY = malloc(sizeof(rgb) * AW * AH);
#define DIR(px, py) ({ float a_ = y0 + (y1 - y0) * (px) / W, e_ = e1 + (e0 - e1) * (py) / H; V(sinf(a_) * cosf(e_), sinf(e_), -cosf(a_) * cosf(e_)); })
#pragma omp parallel for schedule(dynamic)
  for (int j = 0; j < AH; j++) for (int i = 0; i < AW; i++) ray(eye, DIR(i * 16.f, j * 16.f), AIR + ((size_t)j * AW + i) * AZ * 6, SKY + j * AW + i);
  /* the light that comes from all of the sky, from above and from the side of the sun */
  double up[3] = {0}, wu = 0; for (int j = 0; j < 24; j++) for (int i = 0; i < 48; i++) { float u = (j + .5f) / 24, ph = (i + .5f) / 48 * 6.2831853f, s = sqrtf(1 - u * u); rgb c; ray(eye, V(cosf(ph) * s, u, sinf(ph) * s), 0, &c); up[0] += c.r; up[1] += c.g; up[2] += c.b; wu++; } for (int c = 0; c < 3; c++) up[c] /= wu;
  float amb = num("amb", 1), bounce = num("bounce", .5f); fprintf(stderr, "sun %.3f %.3f %.3f  sky %.4f %.4f %.4f  air %.1fs\n", E.r, E.g, E.b, up[0], up[1], up[2], omp_get_wtime() - t0);
  Vol vs = depth(sun, sub, num("reach", 9000), 200), vu = depth(V(0, 1, 0), sub, 4000, 80), vd = soften(vs, num("blur", 2), 2), vw = soften(vu, 2, 2); float ice = num("ice", 0), iceh = num("iceh", 9000), icex = num("icex", 11000), icez = num("icez", 52000), iceo = num("iceo", .5f), iced = num("iced", 0); rgb EI = trans(RG + iceh, sun.y); EI.r *= lit; EI.g *= lit; EI.b *= lit; fprintf(stderr, "light %.1fs\n", omp_get_wtime() - t0);
  v3 fp[3]; float fl[3] = {1, 1, 1}; if (flash) for (int i = 0; i < 3; i++) { char k[4] = {'f', '0' + i, 0}; fp[i] = vec(k, V(0, 0, 0)); }
  out = calloc((size_t)W * H * 4, 4); float reach = 1.03f * (a1 + a2 + a3) * .6f, top = lo.y + GY * vox, st0 = num("step", 14), str_ = num("grow", .006f), maxd = num("far", 45000), pw = num("powder", .0f); int spp = num("spp", 1);
#pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    float ax = (x + .5f) / 16, ay = (y + .5f) / 16; int ai = ax, aj = ay; float fa = ax - ai, fb = ay - aj; rgb *k = SKY + aj * AW + ai; float *A0 = AIR + ((size_t)aj * AW + ai) * AZ * 6, *A1 = A0 + AZ * 6, *A2 = A0 + (size_t)AW * AZ * 6, *A3 = A2 + AZ * 6;
#define B_(p, q, r, s) mixf(mixf(p, q, fa), mixf(r, s, fa), fb)
    float sky[3] = {B_(k[0].r, k[1].r, k[AW].r, k[AW + 1].r), B_(k[0].g, k[1].g, k[AW].g, k[AW + 1].g), B_(k[0].b, k[1].b, k[AW].b, k[AW + 1].b)}; double sum[4] = {0};
    for (int s = 0; s < spp; s++) {
      v3 d = DIR(x + (spp > 1 ? hf(x, y, s, 1) : .5f), y + (spp > 1 ? hf(x, y, s, 2) : .5f)); float cs = dot(d, sun); double T = 1, L[3] = {0}; float t = st0 * hf(x, y, s, 3), end = maxd;
      if (eye.y > top) { if (d.y >= 0) end = 0; else t += (eye.y - top) / -d.y; } if (d.y > 0) end = fminf(end, (top - eye.y) / d.y); if (d.y < 0) end = fminf(end, (eye.y - lo.y) / -d.y);
      float ph[6]; { float g1 = .82f, g2 = -.25f; for (int n = 0; n < 6; n++) { ph[n] = .72f * hg(cs, g1) + .28f * hg(cs, g2); g1 *= .55f; g2 *= .55f; } }
      while (t < end && T > .004) {
        v3 p = add(eye, mul(d, t)); float in = inside(p); if (in < -reach) { t += fmaxf(st0 * .7f, (-in - reach) * .92f); continue; }
        float st = fmaxf(st0, t * str_), dn = fine(p, in, t);
        if (dn > 0) {
          double e = exp(-dn * st), w = T * (1 - e); float c[3];
          if (flash) for (int i = 0; i < 3; i++) { v3 q = add(fp[i], mul(p, -1)); float r = sqrtf(dot(q, q)), o = 0; for (int n = 0; n < 8; n++) { v3 u = add(p, mul(q, (n + .5f) / 8)); o += rough(u) * r / 8; } c[i] = (expf(-o * .10f) + .5f * expf(-o * .03f)) * 1e6f / (r * r + 9e4f); }
          else {
            float o = 0, h = st0 * .8f, u = 0; if (T > .05) for (int q = 0; q < 6; q++) { v3 n = add(p, mul(sun, u + h * .5f)); o += fine(n, inside(n), t) * h; u += h; h *= 1.6f; } v3 far = add(p, mul(sun, u)); float o2 = o + look(&vd, far); o += look(&vs, far); float l = 0, a = 1, b = 1; for (int n = 0; n < 6; n++) { l += a * ph[n] * expf(-(n < 2 ? o : n < 3 ? .5f * (o + o2) : o2) * b); a *= .60f; b *= .40f; } if (pw > 0) l *= 1 - pw * expf(-dn * 60) * expf(-o * 2);
            float uo = look(&vw, p), near = clampf(1 - in / 260, .55f, 1), vis = (.62f * expf(-uo * .10f) + .38f * expf(-uo * .015f)) * near, un = 1 - vis; l *= 6.2f; c[0] = E.r * l + amb * vis * up[0] * 1.15f + bounce * un * (E.r * .055f + up[0] * .30f); c[1] = E.g * l + amb * vis * up[1] * 1.15f + bounce * un * (E.g * .055f + up[1] * .30f); c[2] = E.b * l + amb * vis * up[2] * 1.15f + bounce * un * (E.b * .055f + up[2] * .30f); }
          float z = powf(clampf(t / 60000, 0, 1), 1 / 2.2f) * (AZ - 1); int i = z > AZ - 2 ? AZ - 2 : (int)z; float f = z - i;
          for (int q = 0; q < 3; q++) { int m = i * 6 + q; float in0 = flash ? 0 : mixf(B_(A0[m], A1[m], A2[m], A3[m]), B_(A0[m + 6], A1[m + 6], A2[m + 6], A3[m + 6]), f), tr = mixf(B_(A0[m + 3], A1[m + 3], A2[m + 3], A3[m + 3]), B_(A0[m + 9], A1[m + 9], A2[m + 9], A3[m + 9]), f); L[q] += w * (c[q] * tr + in0); }
          T *= e; }
        t += st; }
      if (T < .004) T = 0; float I = 0, sk[3] = {sky[0], sky[1], sky[2]};
      if (ice > 0 && d.y > .002f && !flash) {
        float r = RG + eye.y, ti = hit(r, d.y, RG + iceh); v3 p = add(eye, mul(d, ti)); float u = p.x * cosf(iceo) + p.z * sinf(iceo), v = -p.x * sinf(iceo) + p.z * cosf(iceo), w = tex(SOFT, u / 61000, .3f, v / 83000); u += 1500 * w; v += 4000 * w;
        float big = tex(SOFT, u / 47000 + .2f, .9f, v / 71000), n = .50f * tex(SOFT, u / icex, .1f, v / icez) + .27f * tex(SOFT, u / icex * 2.3f, .4f, v / icez * 1.7f + .3f) + .15f * tex(SOFT, u / icex * 5.1f, .8f, v / icez * 3.4f) + .08f * tex(SOFT, u / icex * 11, .2f, v / icez * 7);
        I = ice * smooth(-.25f, 1.15f, n * 1.2f + big * .9f + iced); I = (1 - expf(-I * 1.1f)) * smooth(.002f, .10f, d.y); float f = expf(-ti / 220000), pc = .50f * hg(cs, .70f) + .50f * hg(cs, .05f), e3[3] = {EI.r, EI.g, EI.b};
        for (int q = 0; q < 3; q++) { float col = e3[q] * pc * 5.2f + up[q] * .9f; col = mixf(sky[q], col, f); sk[q] = mixf(sky[q], col, I); } }
      for (int q = 0; q < 3; q++) sum[q] += L[q] + (flash ? 0 : T * sk[q]); sum[3] += 1 - T; }
    float *q = out + ((size_t)y * W + x) * 4; for (int i = 0; i < 4; i++) q[i] = sum[i] / spp; }
  FILE *f = fopen(av[3], "wb"); int hd[3] = {W, H, 4}; fwrite(hd, 4, 3, f); fwrite(out, 16, (size_t)W * H, f); fclose(f); fprintf(stderr, "done %.1fs\n", omp_get_wtime() - t0); return 0;
}
