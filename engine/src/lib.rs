#![no_std]

use core::cell::UnsafeCell;
use core::panic::PanicInfo;

pub const MAX: usize = 120_000;

const CLOUD_END_S: f32 = 0.3;
const DELAY_MAX_S: f32 = 0.2;
const RAMP_S: f32 = 0.3;
const SETTLED_K_S: f32 = CLOUD_END_S + DELAY_MAX_S + RAMP_S;
const EYE_BLEND_PX: f32 = 4.0;

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

struct SyncCell<T>(UnsafeCell<T>);
unsafe impl<T> Sync for SyncCell<T> {}

#[repr(C, align(16))]
struct EngineBuffers {
    pos_x: [f32; MAX],
    pos_y: [f32; MAX],
    vel_x: [f32; MAX],
    vel_y: [f32; MAX],
    tgt_x: [f32; MAX],
    tgt_y: [f32; MAX],
    cloud_x: [f32; MAX],
    cloud_y: [f32; MAX],
    delay: [f32; MAX],
    out: [f32; MAX * 4], // [x, y, speed, distToTarget] * MAX
    group: [u8; MAX],
}

struct EngineMeta {
    n: usize,
    init_n: usize,
    since: f32,
    rng: u32,
}

static BUFFERS: SyncCell<EngineBuffers> = SyncCell(UnsafeCell::new(EngineBuffers {
    pos_x: [0.0; MAX],
    pos_y: [0.0; MAX],
    vel_x: [0.0; MAX],
    vel_y: [0.0; MAX],
    tgt_x: [0.0; MAX],
    tgt_y: [0.0; MAX],
    cloud_x: [0.0; MAX],
    cloud_y: [0.0; MAX],
    delay: [0.0; MAX],
    out: [0.0; MAX * 4],
    group: [0; MAX],
}));

static META: SyncCell<EngineMeta> = SyncCell(UnsafeCell::new(EngineMeta {
    n: 0,
    init_n: 0,
    since: 10.0,
    rng: 2463534242,
}));

#[inline(always)]
unsafe fn buffers() -> &'static mut EngineBuffers {
    &mut *BUFFERS.0.get()
}

#[inline(always)]
unsafe fn meta() -> &'static mut EngineMeta {
    &mut *META.0.get()
}

const GAUSSIAN_U_MIN: f32 = 1.0 / 16_777_216.0;

#[inline(always)]
fn rnd(rng: &mut u32) -> f32 {
    let mut s = *rng;
    s ^= s << 13;
    s ^= s >> 17;
    s ^= s << 5;
    *rng = s;
    (s >> 8) as f32 * (1.0 / 16777216.0)
}

#[no_mangle]
pub extern "C" fn unit_to_gaussian_u(unit: f32) -> f32 {
    let flipped = 1.0 - unit;
    if !(flipped >= GAUSSIAN_U_MIN) {
        GAUSSIAN_U_MIN
    } else if flipped > 1.0 {
        1.0
    } else {
        flipped
    }
}

#[inline(always)]
fn sqrtf(x: f32) -> f32 {
    if x <= 0.0 {
        return 0.0;
    }
    #[cfg(all(target_arch = "wasm32", target_feature = "simd128"))]
    {
        use core::arch::wasm32::*;
        f32x4_extract_lane::<0>(f32x4_sqrt(f32x4_splat(x)))
    }
    #[cfg(not(all(target_arch = "wasm32", target_feature = "simd128")))]
    {
        // IEEE-754 bit approximation + 3 Newton-Raphson steps
        let mut y = f32::from_bits((x.to_bits() >> 1) + 0x1fbd_1df5);
        y = 0.5 * (y + x / y);
        y = 0.5 * (y + x / y);
        y = 0.5 * (y + x / y);
        y
    }
}

#[inline(always)]
fn lnf(x: f32) -> f32 {
    if x <= 0.0 {
        return -87.0;
    }
    let bits = x.to_bits();
    let mut exp = ((bits >> 23) & 0xff) as i32 - 127;
    let mut mant = f32::from_bits((bits & 0x007f_ffff) | 0x3f80_0000);
    if mant > core::f32::consts::SQRT_2 {
        mant *= 0.5;
        exp += 1;
    }
    let u = (mant - 1.0) / (mant + 1.0);
    let u2 = u * u;
    let poly = 1.0
        + u2 * (1.0 / 3.0 + u2 * (1.0 / 5.0 + u2 * (1.0 / 7.0 + u2 * (1.0 / 9.0))));
    exp as f32 * core::f32::consts::LN_2 + 2.0 * u * poly
}

#[inline(always)]
fn expf(x: f32) -> f32 {
    if x <= -87.0 {
        return 0.0;
    }
    if x >= 88.0 {
        return f32::MAX;
    }
    let fx = x * core::f32::consts::LOG2_E;
    let k = if fx >= 0.0 {
        (fx + 0.5) as i32
    } else {
        (fx - 0.5) as i32
    };
    let r = x - (k as f32) * core::f32::consts::LN_2;
    let r2 = r * r;
    let p = 1.0
        + r
        + r2 * (0.5 + r * (1.0 / 6.0 + r * (1.0 / 24.0 + r * (1.0 / 120.0 + r * (1.0 / 720.0)))));
    let scale = f32::from_bits(((k + 127) as u32) << 23);
    p * scale
}

#[inline(always)]
fn powf_damp(damp: f32, dt60: f32) -> f32 {
    if damp <= 0.0 {
        0.0
    } else if damp >= 1.0 {
        1.0
    } else {
        expf(lnf(damp) * dt60)
    }
}

#[inline(always)]
fn sincosf(x: f32) -> (f32, f32) {
    const TWO_OVER_PI: f32 = core::f32::consts::FRAC_2_PI;
    const PI_HALF: f32 = core::f32::consts::FRAC_PI_2;
    let qf = x * TWO_OVER_PI;
    let q = if qf >= 0.0 {
        (qf + 0.5) as i32
    } else {
        (qf - 0.5) as i32
    };
    let r = x - (q as f32) * PI_HALF;
    let r2 = r * r;
    let s = r * (1.0 - r2 * (1.0 / 6.0 - r2 * (1.0 / 120.0 - r2 * (1.0 / 5040.0))));
    let c = 1.0 - r2 * (0.5 - r2 * (1.0 / 24.0 - r2 * (1.0 / 720.0 - r2 * (1.0 / 40320.0))));
    match q & 3 {
        0 => (s, c),
        1 => (c, -s),
        2 => (-s, -c),
        _ => (-c, s),
    }
}

#[no_mangle]
pub extern "C" fn max_n() -> u32 {
    MAX as u32
}

#[no_mangle]
pub extern "C" fn count() -> u32 {
    unsafe { meta().n as u32 }
}

#[no_mangle]
pub extern "C" fn pos_ptr() -> *const f32 {
    unsafe { buffers().out.as_ptr() }
}

#[no_mangle]
pub extern "C" fn tgt_x_ptr() -> *mut f32 {
    unsafe { buffers().tgt_x.as_mut_ptr() }
}

#[no_mangle]
pub extern "C" fn tgt_y_ptr() -> *mut f32 {
    unsafe { buffers().tgt_y.as_mut_ptr() }
}

#[no_mangle]
pub extern "C" fn group_ptr() -> *mut u8 {
    unsafe { buffers().group.as_mut_ptr() }
}

#[no_mangle]
pub extern "C" fn set_count(n: u32) {
    let b = unsafe { buffers() };
    let m = unsafe { meta() };
    let clamped = (n as usize).min(MAX);
    if clamped > m.init_n {
        for i in m.init_n..clamped {
            b.pos_x[i] = b.tgt_x[i];
            b.pos_y[i] = b.tgt_y[i];
            b.vel_x[i] = 0.0;
            b.vel_y[i] = 0.0;
            b.delay[i] = 0.0;
        }
        m.init_n = clamped;
    }
    m.n = clamped;
    for i in 0..clamped {
        let dx = b.pos_x[i] - b.tgt_x[i];
        let dy = b.pos_y[i] - b.tgt_y[i];
        let spd = sqrtf(b.vel_x[i] * b.vel_x[i] + b.vel_y[i] * b.vel_y[i]);
        let dist = sqrtf(dx * dx + dy * dy);
        let base = i * 4;
        b.out[base] = b.pos_x[i];
        b.out[base + 1] = b.pos_y[i];
        b.out[base + 2] = spd;
        b.out[base + 3] = dist;
    }
}

#[no_mangle]
pub extern "C" fn seed(n: u32, w: f32, h: f32) {
    let b = unsafe { buffers() };
    let m = unsafe { meta() };
    let clamped = (n as usize).min(MAX);
    let first_seed = m.init_n == 0;
    for i in 0..clamped {
        let x = rnd(&mut m.rng) * w;
        let y = rnd(&mut m.rng) * h;
        b.pos_x[i] = x;
        b.pos_y[i] = y;
        b.vel_x[i] = 0.0;
        b.vel_y[i] = 0.0;
        if first_seed || i >= m.init_n {
            b.tgt_x[i] = x;
            b.tgt_y[i] = y;
            b.group[i] = 255;
            b.delay[i] = 0.0;
        }
        let dx = x - b.tgt_x[i];
        let dy = y - b.tgt_y[i];
        let base = i * 4;
        b.out[base] = x;
        b.out[base + 1] = y;
        b.out[base + 2] = 0.0;
        b.out[base + 3] = sqrtf(dx * dx + dy * dy);
    }
    m.n = clamped;
    if clamped > m.init_n {
        m.init_n = clamped;
    }
}

#[no_mangle]
pub extern "C" fn snap() {
    let b = unsafe { buffers() };
    let m = unsafe { meta() };
    m.since = 10.0;
    let n = m.n;
    for i in 0..n {
        let tx = b.tgt_x[i];
        let ty = b.tgt_y[i];
        b.pos_x[i] = tx;
        b.pos_y[i] = ty;
        b.vel_x[i] = 0.0;
        b.vel_y[i] = 0.0;
        b.delay[i] = 0.0;
        let base = i * 4;
        b.out[base] = tx;
        b.out[base + 1] = ty;
        b.out[base + 2] = 0.0;
        b.out[base + 3] = 0.0;
    }
}

#[no_mangle]
pub extern "C" fn begin_transition(cloud_cx: f32, cloud_cy: f32) {
    let b = unsafe { buffers() };
    let m = unsafe { meta() };
    m.since = 0.0;
    let n = m.n;
    for i in 0..n {
        b.vel_x[i] += (rnd(&mut m.rng) - 0.5) * 70.0;
        b.vel_y[i] += (rnd(&mut m.rng) - 0.5) * 70.0;
        b.delay[i] = rnd(&mut m.rng) * DELAY_MAX_S;
        let a = rnd(&mut m.rng) * 6.2831853;
        let u = unit_to_gaussian_u(rnd(&mut m.rng));
        let r = sqrtf(-2.0 * lnf(u)) * 105.0;
        let (sa, ca) = sincosf(a);
        b.cloud_x[i] = cloud_cx + ca * r * 1.7;
        b.cloud_y[i] = cloud_cy + sa * r * 0.85;
    }
}

#[allow(dead_code)]
#[inline(always)]
fn step_scalar_range(
    b: &mut EngineBuffers,
    since: f32,
    start: usize,
    end: usize,
    dt: f32,
    k: f32,
    damp_dt: f32,
    r2: f32,
    inv_r: f32,
    f: f32,
    inner_r: f32,
    pull: f32,
    swirl: f32,
    px: f32,
    py: f32,
    pointer_on: bool,
) {
    let in_cloud = since < CLOUD_END_S;
    let settled_k = since >= SETTLED_K_S;
    let k_cloud = k * 0.22;
    let k_spare = k * 0.3;
    let f_inner = f * 0.6;
    let f_pull = f * pull;
    let f_swirl = f * swirl;

    for i in start..end {
        let tx = b.tgt_x[i];
        let ty = b.tgt_y[i];
        let (gx, gy, k_eff) = if b.group[i] == 255 {
            (tx, ty, k_spare)
        } else if in_cloud {
            (b.cloud_x[i], b.cloud_y[i], k_cloud)
        } else if settled_k {
            (tx, ty, k)
        } else {
            let mut a = (since - CLOUD_END_S - b.delay[i]) * (1.0 / RAMP_S);
            if a < 0.0 {
                a = 0.0;
            } else if a > 1.0 {
                a = 1.0;
            }
            (tx, ty, k * a * a)
        };

        let mut x = b.pos_x[i];
        let mut y = b.pos_y[i];
        let mut ax = (gx - x) * k_eff;
        let mut ay = (gy - y) * k_eff;

        if pointer_on {
            let dx = x - px;
            let dy = y - py;
            let d2 = dx * dx + dy * dy;
            if d2 < r2 && d2 > 0.01 {
                let d = sqrtf(d2);
                let inv_d = 1.0 / d;
                let nx = dx * inv_d;
                let ny = dy * inv_d;
                let q = 1.0 - d * inv_r;
                // Blend across the eye boundary so small rounding differences do not flip the force.
                let eye = ((inner_r + EYE_BLEND_PX * 0.5 - d) / EYE_BLEND_PX).clamp(0.0, 1.0);
                let pull_f = -f_pull * q;
                let radial_f = pull_f + eye * (f_inner - pull_f);
                let swirl_f = f_swirl * q;
                ax += nx * radial_f - ny * swirl_f;
                ay += ny * radial_f + nx * swirl_f;
            }
        }

        let vx = (b.vel_x[i] + ax * dt) * damp_dt;
        let vy = (b.vel_y[i] + ay * dt) * damp_dt;
        x += vx * dt;
        y += vy * dt;

        b.vel_x[i] = vx;
        b.vel_y[i] = vy;
        b.pos_x[i] = x;
        b.pos_y[i] = y;

        let spd = sqrtf(vx * vx + vy * vy);
        let dx_t = x - tx;
        let dy_t = y - ty;
        let dist = sqrtf(dx_t * dx_t + dy_t * dy_t);
        let base = i * 4;
        b.out[base] = x;
        b.out[base + 1] = y;
        b.out[base + 2] = spd;
        b.out[base + 3] = dist;
    }
}

#[cfg(all(target_arch = "wasm32", target_feature = "simd128"))]
#[inline(always)]
unsafe fn step_simd(
    b: &mut EngineBuffers,
    since: f32,
    simd_end: usize,
    dt: f32,
    k: f32,
    damp_dt: f32,
    r2: f32,
    inv_r: f32,
    f: f32,
    inner_r: f32,
    pull: f32,
    swirl: f32,
    px: f32,
    py: f32,
    pointer_on: bool,
) {
    use core::arch::wasm32::*;

    let in_cloud = since < CLOUD_END_S;
    let settled_k = since >= SETTLED_K_S;

    let v_dt = f32x4_splat(dt);
    let v_damp_dt = f32x4_splat(damp_dt);
    let v_k = f32x4_splat(k);
    let v_k_cloud = f32x4_splat(k * 0.22);
    let v_k_spare = f32x4_splat(k * 0.3);
    let v_since_sub = f32x4_splat(since - CLOUD_END_S);
    let v_inv_ramp = f32x4_splat(1.0 / RAMP_S);
    let v_zero = f32x4_splat(0.0);
    let v_one = f32x4_splat(1.0);
    let v_255 = i32x4_splat(255);

    let v_px = f32x4_splat(px);
    let v_py = f32x4_splat(py);
    let v_r2 = f32x4_splat(r2);
    let v_inv_r = f32x4_splat(inv_r);
    let v_eps = f32x4_splat(0.01);
    let v_safe_d = f32x4_splat(0.1);
    let v_eye_outer = f32x4_splat(inner_r + EYE_BLEND_PX * 0.5);
    let v_inv_eye_blend = f32x4_splat(1.0 / EYE_BLEND_PX);
    let v_f_inner = f32x4_splat(f * 0.6);
    let v_neg_f_pull = f32x4_splat(-f * pull);
    let v_f_swirl = f32x4_splat(f * swirl);

    let px_ptr = b.pos_x.as_mut_ptr();
    let py_ptr = b.pos_y.as_mut_ptr();
    let vx_ptr = b.vel_x.as_mut_ptr();
    let vy_ptr = b.vel_y.as_mut_ptr();
    let tx_ptr = b.tgt_x.as_ptr();
    let ty_ptr = b.tgt_y.as_ptr();
    let cx_ptr = b.cloud_x.as_ptr();
    let cy_ptr = b.cloud_y.as_ptr();
    let delay_ptr = b.delay.as_ptr();
    let grp_ptr = b.group.as_ptr();
    let out_ptr = b.out.as_mut_ptr();

    let mut i = 0usize;
    while i < simd_end {
        let tx = v128_load(tx_ptr.add(i) as *const v128);
        let ty = v128_load(ty_ptr.add(i) as *const v128);

        let g_raw = v128_load32_zero(grp_ptr.add(i) as *const u32);
        let g16 = u16x8_extend_low_u8x16(g_raw);
        let g32 = u32x4_extend_low_u16x8(g16);
        let is_spare = i32x4_eq(g32, v_255);

        let (gx, gy, k_eff) = if in_cloud {
            let cx = v128_load(cx_ptr.add(i) as *const v128);
            let cy = v128_load(cy_ptr.add(i) as *const v128);
            (
                v128_bitselect(tx, cx, is_spare),
                v128_bitselect(ty, cy, is_spare),
                v128_bitselect(v_k_spare, v_k_cloud, is_spare),
            )
        } else if settled_k {
            (tx, ty, v128_bitselect(v_k_spare, v_k, is_spare))
        } else {
            let dly = v128_load(delay_ptr.add(i) as *const v128);
            let raw = f32x4_mul(f32x4_sub(v_since_sub, dly), v_inv_ramp);
            let a = f32x4_pmax(f32x4_pmin(raw, v_one), v_zero);
            let k_norm = f32x4_mul(v_k, f32x4_mul(a, a));
            (tx, ty, v128_bitselect(v_k_spare, k_norm, is_spare))
        };

        let mut x = v128_load(px_ptr.add(i) as *const v128);
        let mut y = v128_load(py_ptr.add(i) as *const v128);
        let mut ax = f32x4_mul(f32x4_sub(gx, x), k_eff);
        let mut ay = f32x4_mul(f32x4_sub(gy, y), k_eff);

        if pointer_on {
            let dx = f32x4_sub(x, v_px);
            let dy = f32x4_sub(y, v_py);
            let d2 = f32x4_add(f32x4_mul(dx, dx), f32x4_mul(dy, dy));
            let active = v128_and(f32x4_lt(d2, v_r2), f32x4_gt(d2, v_eps));
            if v128_any_true(active) {
                let d = f32x4_sqrt(d2);
                let safe_d = f32x4_pmax(d, v_safe_d);
                let inv_d = f32x4_div(v_one, safe_d);
                let nx = f32x4_mul(dx, inv_d);
                let ny = f32x4_mul(dy, inv_d);
                let q = f32x4_sub(v_one, f32x4_mul(d, v_inv_r));
                let eye_raw = f32x4_mul(f32x4_sub(v_eye_outer, d), v_inv_eye_blend);
                let eye = f32x4_pmax(f32x4_pmin(eye_raw, v_one), v_zero);
                let pull_f = f32x4_mul(v_neg_f_pull, q);
                let radial_f = f32x4_add(pull_f, f32x4_mul(eye, f32x4_sub(v_f_inner, pull_f)));
                let swirl_f = f32x4_mul(v_f_swirl, q);
                let mag_ax = f32x4_sub(f32x4_mul(nx, radial_f), f32x4_mul(ny, swirl_f));
                let mag_ay = f32x4_add(f32x4_mul(ny, radial_f), f32x4_mul(nx, swirl_f));
                ax = f32x4_add(ax, v128_and(mag_ax, active));
                ay = f32x4_add(ay, v128_and(mag_ay, active));
            }
        }

        let mut vx = v128_load(vx_ptr.add(i) as *const v128);
        let mut vy = v128_load(vy_ptr.add(i) as *const v128);
        vx = f32x4_mul(f32x4_add(vx, f32x4_mul(ax, v_dt)), v_damp_dt);
        vy = f32x4_mul(f32x4_add(vy, f32x4_mul(ay, v_dt)), v_damp_dt);
        x = f32x4_add(x, f32x4_mul(vx, v_dt));
        y = f32x4_add(y, f32x4_mul(vy, v_dt));

        v128_store(vx_ptr.add(i) as *mut v128, vx);
        v128_store(vy_ptr.add(i) as *mut v128, vy);
        v128_store(px_ptr.add(i) as *mut v128, x);
        v128_store(py_ptr.add(i) as *mut v128, y);

        let spd = f32x4_sqrt(f32x4_add(f32x4_mul(vx, vx), f32x4_mul(vy, vy)));
        let dx_t = f32x4_sub(x, tx);
        let dy_t = f32x4_sub(y, ty);
        let dist = f32x4_sqrt(f32x4_add(f32x4_mul(dx_t, dx_t), f32x4_mul(dy_t, dy_t)));

        let t0 = i32x4_shuffle::<0, 1, 4, 5>(x, y);
        let t1 = i32x4_shuffle::<2, 3, 6, 7>(x, y);
        let t2 = i32x4_shuffle::<0, 1, 4, 5>(spd, dist);
        let t3 = i32x4_shuffle::<2, 3, 6, 7>(spd, dist);

        let o0 = i32x4_shuffle::<0, 2, 4, 6>(t0, t2);
        let o1 = i32x4_shuffle::<1, 3, 5, 7>(t0, t2);
        let o2 = i32x4_shuffle::<0, 2, 4, 6>(t1, t3);
        let o3 = i32x4_shuffle::<1, 3, 5, 7>(t1, t3);

        let o_ptr = out_ptr.add(i * 4);
        v128_store(o_ptr as *mut v128, o0);
        v128_store(o_ptr.add(4) as *mut v128, o1);
        v128_store(o_ptr.add(8) as *mut v128, o2);
        v128_store(o_ptr.add(12) as *mut v128, o3);

        i += 4;
    }
}

#[no_mangle]
pub extern "C" fn step(
    dt: f32,
    k: f32,
    damp: f32,
    r: f32,
    f: f32,
    inner_r: f32,
    pull: f32,
    swirl: f32,
    px: f32,
    py: f32,
    pointer_on: u32,
) {
    if dt <= 0.0 {
        return;
    }
    let b = unsafe { buffers() };
    let m = unsafe { meta() };
    if m.since < 100.0 {
        m.since += dt;
    }
    let since = m.since;
    let n = m.n;
    if n == 0 {
        return;
    }

    let damp_dt = powf_damp(damp, dt * 60.0);
    let r2 = r * r;
    let inv_r = if r > 0.0 { 1.0 / r } else { 0.0 };
    let ptr_on = pointer_on != 0 && r > 0.0;

    #[cfg(all(target_arch = "wasm32", target_feature = "simd128"))]
    {
        let simd_end = n & !3;
        unsafe {
            step_simd(
                b, since, simd_end, dt, k, damp_dt, r2, inv_r, f, inner_r, pull, swirl, px, py,
                ptr_on,
            );
        }
        if simd_end < n {
            step_scalar_range(
                b, since, simd_end, n, dt, k, damp_dt, r2, inv_r, f, inner_r, pull, swirl, px, py,
                ptr_on,
            );
        }
    }

    #[cfg(not(all(target_arch = "wasm32", target_feature = "simd128")))]
    {
        step_scalar_range(
            b, since, 0, n, dt, k, damp_dt, r2, inv_r, f, inner_r, pull, swirl, px, py, ptr_on,
        );
    }
}
