// Particle engine: spring-to-target + pointer repulsion. Compiled to wasm32 with clang.
#define MAX 120000

static float pos[MAX * 4];   // x, y, z, speed
static float vel[MAX * 3];
static float tgt[MAX * 3];
static unsigned int seed = 2463534242u;

static float rnd(void) {
  seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5;
  return (seed >> 8) * (1.0f / 16777216.0f);
}

__attribute__((export_name("pos_ptr"))) float *pos_ptr(void) { return pos; }
__attribute__((export_name("tgt_ptr"))) float *tgt_ptr(void) { return tgt; }
__attribute__((export_name("max_n"))) int max_n(void) { return MAX; }

// Kick every particle with random velocity (used on section change).
__attribute__((export_name("scatter")))
void scatter(int n, float amt) {
  for (int i = 0; i < n; i++) {
    vel[i * 3]     += (rnd() - 0.5f) * amt;
    vel[i * 3 + 1] += (rnd() - 0.5f) * amt;
    vel[i * 3 + 2] += (rnd() - 0.5f) * amt;
  }
}

// Start particles in a loose cloud.
__attribute__((export_name("seed_cloud")))
void seed_cloud(int n, float spread) {
  for (int i = 0; i < n; i++) {
    pos[i * 4]     = (rnd() - 0.5f) * spread * 2.0f;
    pos[i * 4 + 1] = (rnd() - 0.5f) * spread;
    pos[i * 4 + 2] = (rnd() - 0.5f) * spread;
    pos[i * 4 + 3] = 0.0f;
    vel[i * 3] = vel[i * 3 + 1] = vel[i * 3 + 2] = 0.0f;
  }
}

__attribute__((export_name("step")))
void step(int n, float dt, float mx, float my, float radius, float force, float k, float damp) {
  float r2 = radius * radius;
  for (int i = 0; i < n; i++) {
    float *p = &pos[i * 4], *v = &vel[i * 3], *t = &tgt[i * 3];
    float ax = (t[0] - p[0]) * k;
    float ay = (t[1] - p[1]) * k;
    float az = (t[2] - p[2]) * k;
    float dx = p[0] - mx, dy = p[1] - my;
    float d2 = dx * dx + dy * dy;
    if (d2 < r2 && d2 > 1e-8f) {
      float d = __builtin_sqrtf(d2);
      float f = force * (1.0f - d / radius) / d;
      ax += dx * f; ay += dy * f; az += force * (1.0f - d / radius) * 0.6f;
    }
    v[0] = (v[0] + ax * dt) * damp;
    v[1] = (v[1] + ay * dt) * damp;
    v[2] = (v[2] + az * dt) * damp;
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    p[3] = __builtin_sqrtf(v[0] * v[0] + v[1] * v[1]);
  }
}

void *memset(void *d, int c, unsigned long n) {
  unsigned char *p = d; while (n--) *p++ = (unsigned char)c; return d;
}
