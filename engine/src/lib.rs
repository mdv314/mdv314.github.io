//! Starry-night star engine (DESIGN.md §6.3–6.5), compiled to wasm32-unknown-unknown.
//!
//! Every star has a sky home (normalised 0..1, scrolled with parallax and wrapped to the
//! viewport) and, unless it is a free sky star, a target inside one section (CSS px,
//! relative to that section's top). Each frame JS writes the per-section screen offset
//! (`sectionTop - scrollY`) and visibility `v`, then calls `step`. The engine blends each
//! star between home and target by its personal commit threshold `s`, springs it there,
//! applies the pointer magnet and writes back position, velocity and assembly amount `e`.
//!
//! `src/sky/physics.ts` is the line-for-line JavaScript twin used as a fallback; keep
//! them in sync (the parity test checks it).
#![no_std]

use core::panic::PanicInfo;
use core::ptr::addr_of_mut;

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

pub const MAX: usize = 100_000;
pub const MAX_SEC: usize = 64;

static mut HOME_X: [f32; MAX] = [0.0; MAX];
static mut HOME_Y: [f32; MAX] = [0.0; MAX];
static mut SEED_S: [f32; MAX] = [0.0; MAX];
static mut SEC: [i32; MAX] = [0; MAX];
static mut TX: [f32; MAX] = [0.0; MAX];
static mut TY: [f32; MAX] = [0.0; MAX];
static mut POS_X: [f32; MAX] = [0.0; MAX];
static mut POS_Y: [f32; MAX] = [0.0; MAX];
static mut VEL_X: [f32; MAX] = [0.0; MAX];
static mut VEL_Y: [f32; MAX] = [0.0; MAX];
static mut EASE: [f32; MAX] = [0.0; MAX];
static mut SEC_OFF: [f32; MAX_SEC] = [0.0; MAX_SEC];
static mut SEC_VIS: [f32; MAX_SEC] = [0.0; MAX_SEC];

macro_rules! ptr_export {
    ($name:ident, $buf:ident, $t:ty) => {
        #[no_mangle]
        pub extern "C" fn $name() -> *mut $t {
            addr_of_mut!($buf) as *mut $t
        }
    };
}

ptr_export!(home_x_ptr, HOME_X, f32);
ptr_export!(home_y_ptr, HOME_Y, f32);
ptr_export!(seed_s_ptr, SEED_S, f32);
ptr_export!(sec_ptr, SEC, i32);
ptr_export!(tx_ptr, TX, f32);
ptr_export!(ty_ptr, TY, f32);
ptr_export!(pos_x_ptr, POS_X, f32);
ptr_export!(pos_y_ptr, POS_Y, f32);
ptr_export!(vel_x_ptr, VEL_X, f32);
ptr_export!(vel_y_ptr, VEL_Y, f32);
ptr_export!(ease_ptr, EASE, f32);
ptr_export!(sec_off_ptr, SEC_OFF, f32);
ptr_export!(sec_vis_ptr, SEC_VIS, f32);

#[no_mangle]
pub extern "C" fn max_n() -> i32 {
    MAX as i32
}

#[no_mangle]
pub extern "C" fn max_sec() -> i32 {
    MAX_SEC as i32
}

#[inline(always)]
fn sqrt(v: f32) -> f32 {
    #[cfg(target_arch = "wasm32")]
    {
        use core::arch::wasm32::{f32x4_extract_lane, f32x4_splat, f32x4_sqrt};
        f32x4_extract_lane::<0>(f32x4_sqrt(f32x4_splat(v)))
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        // Newton iterations; only used for a native `cargo check`.
        if v <= 0.0 {
            return 0.0;
        }
        let mut x = v;
        for _ in 0..20 {
            x = 0.5 * (x + v / x);
        }
        x
    }
}

#[inline(always)]
fn clamp01(v: f32) -> f32 {
    if v < 0.0 {
        0.0
    } else if v > 1.0 {
        1.0
    } else {
        v
    }
}

/// Wrap `v` into [0, h).
#[inline(always)]
fn wrap(v: f32, h: f32) -> f32 {
    let q = (v / h) as i32 as f32;
    let mut r = v - q * h;
    if r < 0.0 {
        r += h;
    }
    r
}

/// Advance `n` stars by `dt` seconds.
///
/// * `w`, `h` – viewport size (CSS px); `par` – sky parallax offset (`scrollY * 0.04`).
/// * `px`, `py`, `mag` – pointer position and whether the magnet is on (0/1).
/// * `r`, `f` – magnet radius and force. `k_asm`, `k_idle` – spring stiffness.
/// * `damp` – velocity damping for this step (`0.88^(dt*60)`).
/// * `dsy` – page scroll since the last step; `par_rate` – sky parallax rate. Stars are
///   carried with the scroll in proportion to how assembled they were, so text stars move
///   rigidly with the DOM text instead of springing after it.
#[no_mangle]
pub extern "C" fn step(
    n: i32,
    dt: f32,
    w: f32,
    h: f32,
    par: f32,
    px: f32,
    py: f32,
    mag: i32,
    r: f32,
    f: f32,
    k_asm: f32,
    k_idle: f32,
    damp: f32,
    dsy: f32,
    par_rate: f32,
) {
    let n = if n < 0 { 0 } else if n as usize > MAX { MAX } else { n as usize };
    let r2 = r * r;
    unsafe {
        let home_x = &*addr_of_mut!(HOME_X);
        let home_y = &*addr_of_mut!(HOME_Y);
        let seed_s = &*addr_of_mut!(SEED_S);
        let sec = &*addr_of_mut!(SEC);
        let tx = &*addr_of_mut!(TX);
        let ty = &*addr_of_mut!(TY);
        let sec_off = &*addr_of_mut!(SEC_OFF);
        let sec_vis = &*addr_of_mut!(SEC_VIS);
        let pos_x = &mut *addr_of_mut!(POS_X);
        let pos_y = &mut *addr_of_mut!(POS_Y);
        let vel_x = &mut *addr_of_mut!(VEL_X);
        let vel_y = &mut *addr_of_mut!(VEL_Y);
        let ease = &mut *addr_of_mut!(EASE);

        for i in 0..n {
            let mut hx = home_x[i] * w;
            let mut hy = wrap(home_y[i] * h - par, h);
            let mut k = k_idle;
            let mut e = 0.0f32;
            let si = sec[i];
            if si >= 0 && (si as usize) < MAX_SEC {
                let si = si as usize;
                let t = clamp01((sec_vis[si] - seed_s[i] * 0.85) / 0.15);
                e = t * t * (3.0 - 2.0 * t);
                if e > 0.0 {
                    let gx = tx[i];
                    let gy = ty[i] + sec_off[si];
                    hx += (gx - hx) * e;
                    hy += (gy - hy) * e;
                    k = k_asm;
                }
            }
            let x = pos_x[i];
            let pe = ease[i];
            let mut y = pos_y[i] - dsy * (pe + (1.0 - pe) * par_rate);
            // A resting star whose home wrapped past the viewport edge follows it round
            // instead of flying across the screen.
            if e == 0.0 {
                let gap = hy - y;
                if gap > h * 0.5 {
                    y += h;
                } else if gap < -h * 0.5 {
                    y -= h;
                }
            }
            let mut ax = (hx - x) * k;
            let mut ay = (hy - y) * k;
            if mag != 0 {
                let dx = x - px;
                let dy = y - py;
                let d2 = dx * dx + dy * dy;
                if d2 < r2 && d2 > 0.01 {
                    let d = sqrt(d2);
                    let q = 1.0 - d / r;
                    let ux = dx / d;
                    let uy = dy / d;
                    if d < 16.0 {
                        ax += ux * f * 0.6;
                        ay += uy * f * 0.6;
                    } else {
                        ax -= ux * f * 0.5 * q;
                        ay -= uy * f * 0.5 * q;
                    }
                    ax += -uy * f * 0.34 * q;
                    ay += ux * f * 0.34 * q;
                }
            }
            let vx = (vel_x[i] + ax * dt) * damp;
            let vy = (vel_y[i] + ay * dt) * damp;
            vel_x[i] = vx;
            vel_y[i] = vy;
            pos_x[i] = x + vx * dt;
            pos_y[i] = y + vy * dt;
            ease[i] = e;
        }
    }
}
