//! Port of `geometry()` from lib/anatomy.js: rasterize the outline, Zhang-Suen thinning, longest
//! skeleton path, endpoint extension, 21-point resampled midline. Same integer steps and visit order
//! as the JS so results match (floating point to ~1e-9). No allocation-per-pixel, no recursion.
use std::collections::HashMap;
pub mod detect;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct P { pub x: f64, pub y: f64 }

#[inline] fn dist(a: P, b: P) -> f64 { (a.x - b.x).hypot(a.y - b.y) }

pub fn inside(p: P, poly: &[P]) -> bool {
    let mut hit = false; let n = poly.len(); if n == 0 { return false; }
    let mut j = n - 1;
    for i in 0..n {
        let (a, b) = (poly[i], poly[j]);
        if (a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x { hit = !hit; }
        j = i;
    }
    hit
}

/// Returns (21-point midline, length) or None, exactly where the JS returns null.
pub fn geometry(outline: &[P]) -> Option<(Vec<P>, f64)> {
    if outline.len() < 6 || outline.iter().any(|p| !p.x.is_finite() || !p.y.is_finite()) { return None; }
    let (mut min_x, mut min_y, mut max_x, mut max_y) = (f64::INFINITY, f64::INFINITY, f64::NEG_INFINITY, f64::NEG_INFINITY);
    for p in outline { min_x = min_x.min(p.x); min_y = min_y.min(p.y); max_x = max_x.max(p.x); max_y = max_y.max(p.y); }
    let (dx, dy) = (max_x - min_x, max_y - min_y);
    let m = dx.max(dy);
    let scale = if m < 48.0 { 0.5 } else { (m / 96.0).max(1.0) };
    let w = (dx / scale).ceil() as i64 + 5; let h = (dy / scale).ceil() as i64 + 5;
    if w <= 2 || h <= 2 || w * h > 50_000_000 { return None; }
    let (wu, hu) = (w as usize, h as usize);
    let to_point = |i: usize| P { x: min_x + ((i % wu) as f64 - 2.0) * scale, y: min_y + ((i / wu) as f64 - 2.0) * scale };
    let mut px = vec![0u8; wu * hu];
    for y in 1..hu - 1 { for x in 1..wu - 1 { let i = y * wu + x; px[i] = inside(to_point(i), outline) as u8; } }
    let offs: [isize; 8] = [-w as isize, -w as isize + 1, 1, w as isize + 1, w as isize, w as isize - 1, -1, -w as isize - 1];
    let at = |px: &Vec<u8>, i: usize, o: isize| px[(i as isize + o) as usize];
    let mut remove: Vec<usize> = Vec::new();
    for _ in 0..100 {
        let mut changed = 0;
        for phase in 0..2 {
            remove.clear();
            for y in 1..hu - 1 { for x in 1..wu - 1 {
                let i = y * wu + x; if px[i] == 0 { continue; }
                let mut n = [0u8; 8]; let mut sum = 0;
                for k in 0..8 { n[k] = at(&px, i, offs[k]); sum += n[k] as i32; }
                if sum < 2 || sum > 6 { continue; }
                let mut tr = 0; for j in 0..8 { if n[j] == 0 && n[(j + 1) % 8] != 0 { tr += 1; } }
                if tr != 1 { continue; }
                let skip = if phase == 0 { n[0] * n[2] * n[4] != 0 || n[2] * n[4] * n[6] != 0 } else { n[0] * n[2] * n[6] != 0 || n[0] * n[4] * n[6] != 0 };
                if skip { continue; }
                remove.push(i);
            }}
            for &i in &remove { px[i] = 0; } changed += remove.len();
        }
        if changed == 0 { break; }
    }
    let nodes: Vec<usize> = (0..px.len()).filter(|&i| px[i] != 0).collect();
    if nodes.len() < 5 { return None; }
    let adjacent = |i: usize| -> Vec<isize> {
        let mut v = Vec::with_capacity(8);
        for k in 0..8 {
            let o = offs[k];
            if at(&px, i, o) == 0 { continue; }
            // JS: offsets[k-1] at k=0 is undefined -> pixels[NaN] undefined -> falsy; only odd k reach this.
            if k % 2 == 0 || (at(&px, i, offs[k - 1]) == 0 && at(&px, i, offs[(k + 1) % 8]) == 0) { v.push(o); }
        }
        v
    };
    let ends: Vec<usize> = nodes.iter().copied().filter(|&i| adjacent(i).len() == 1).collect();
    if ends.len() < 2 { return None; }
    let search = |start: usize| -> (usize, HashMap<usize, isize>) {
        let mut queue = vec![start]; let mut parents: HashMap<usize, isize> = HashMap::new(); parents.insert(start, -1);
        let mut far = start; let mut k = 0;
        while k < queue.len() { let i = queue[k]; far = i; for o in adjacent(i) { let j = (i as isize + o) as usize; if !parents.contains_key(&j) { parents.insert(j, i as isize); queue.push(j); } } k += 1; }
        (far, parents)
    };
    let start = search(ends[0]).0; let (far, parents) = search(start);
    let mut path: Vec<P> = Vec::new(); let mut i = far as isize;
    while i != -1 { path.push(to_point(i as usize)); i = parents[&(i as usize)]; }
    if (path.len() as f64) / (nodes.len() as f64) < 0.75 { return None; }
    for reverse in [false, true] {
        if reverse { path.reverse(); }
        let a = path[0]; let b = path[5.min(path.len() - 1)]; let d = dist(a, b);
        if d != 0.0 {
            let mut p = a;
            for k in 1..30 { let kf = k as f64; let q = P { x: a.x + (a.x - b.x) / d * kf * scale, y: a.y + (a.y - b.y) / d * kf * scale }; if !inside(q, outline) { break; } p = q; }
            path[0] = p;
        }
        if reverse { path.reverse(); }
    }
    let mut lengths = vec![0.0]; for i in 1..path.len() { let l = lengths[i - 1] + dist(path[i - 1], path[i]); lengths.push(l); }
    let length = *lengths.last().unwrap(); if length < 5.0 { return None; }
    let mut line = Vec::with_capacity(21);
    for j in 0..=20 {
        let target = length * j as f64 / 20.0; let mut i = 1;
        while i < lengths.len() - 1 && lengths[i] < target { i += 1; }
        let den = lengths[i] - lengths[i - 1]; let t = (target - lengths[i - 1]) / if den != 0.0 { den } else { 1.0 };
        line.push(P { x: path[i - 1].x + (path[i].x - path[i - 1].x) * t, y: path[i - 1].y + (path[i].y - path[i - 1].y) * t });
    }
    Some((line, length))
}

// ---- WebAssembly ABI: caller writes outline as [x0,y0,x1,y1,...] f64 into the input buffer. ----
static mut INPUT: Vec<f64> = Vec::new();
static mut OUTPUT: [f64; 43] = [0.0; 43];

#[no_mangle] pub extern "C" fn input_ptr(points: usize) -> *mut f64 {
    unsafe { let buf = &mut *std::ptr::addr_of_mut!(INPUT); buf.clear(); buf.resize(points * 2, 0.0); buf.as_mut_ptr() }
}
#[no_mangle] pub extern "C" fn output_ptr() -> *const f64 { unsafe { std::ptr::addr_of!(OUTPUT) as *const f64 } }
/// Returns 1 and fills OUTPUT with 21 (x,y) pairs then length, or 0 when the JS would return null.
#[no_mangle] pub extern "C" fn geometry_run(points: usize) -> i32 {
    unsafe {
        let buf = &*std::ptr::addr_of!(INPUT);
        if buf.len() < points * 2 { return 0; }
        let outline: Vec<P> = (0..points).map(|i| P { x: buf[2 * i], y: buf[2 * i + 1] }).collect();
        match geometry(&outline) {
            Some((line, length)) => { let out = &mut *std::ptr::addr_of_mut!(OUTPUT); for (k, p) in line.iter().enumerate() { out[2 * k] = p.x; out[2 * k + 1] = p.y; } out[42] = length; 1 }
            None => 0,
        }
    }
}

// ---- Detection ABI: write RGBA into rgba_ptr(w*h*4), call image_set(w,h) once per frame, then
// segment_run() per threshold with 12 params in params_ptr(); results are read from seg_out_ptr().
static mut RGBA: Vec<u8> = Vec::new();
static mut IMAGE: Option<detect::Image> = None;
static mut PARAMS: [f64; 12] = [0.0; 12];
static mut SEG_OUT: Vec<f64> = Vec::new();

#[no_mangle] pub extern "C" fn rgba_ptr(len: usize) -> *mut u8 { unsafe { let b = &mut *std::ptr::addr_of_mut!(RGBA); b.clear(); b.resize(len, 0); b.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn image_set(w: usize, h: usize) -> i32 {
    unsafe { let b = std::mem::take(&mut *std::ptr::addr_of_mut!(RGBA)); if b.len() < w * h * 4 { return 0; }
        *std::ptr::addr_of_mut!(IMAGE) = Some(detect::Image::new(w, h, b)); 1 }
}
#[no_mangle] pub extern "C" fn params_ptr() -> *mut f64 { unsafe { std::ptr::addr_of_mut!(PARAMS) as *mut f64 } }
#[no_mangle] pub extern "C" fn seg_out_ptr() -> *const f64 { unsafe { (*std::ptr::addr_of!(SEG_OUT)).as_ptr() } }
#[no_mangle] pub extern "C" fn seg_out_len() -> usize { unsafe { (*std::ptr::addr_of!(SEG_OUT)).len() } }
/// params: threshold, dark, use_otsu, has_ref, ref_contrast, ref_length, ref_area, ref_r, ref_g, ref_b, has_crop(0/1), unused.
/// crop (x,y,w,h) is passed through crop_set. Output per candidate: x,y,area,length,width,r,g,b,threshold,contrast,n,(px,py)*n.
static mut CROP: Option<[f64; 4]> = None;
#[no_mangle] pub extern "C" fn crop_set(on: i32, x: f64, y: f64, w: f64, h: f64) { unsafe { *std::ptr::addr_of_mut!(CROP) = if on != 0 { Some([x, y, w, h]) } else { None }; } }
#[no_mangle] pub extern "C" fn segment_run() -> i32 {
    unsafe {
        let Some(img) = (*std::ptr::addr_of!(IMAGE)).as_ref() else { return -1 };
        let q = *std::ptr::addr_of!(PARAMS);
        let prm = detect::Params { threshold: q[0], dark: q[1] != 0.0, use_otsu: q[2] != 0.0, has_ref: q[3] != 0.0, ref_contrast: q[4], ref_length: q[5], ref_area: q[6], ref_colour: [q[7], q[8], q[9]], crop: *std::ptr::addr_of!(CROP) };
        let cands = detect::segment(img, &prm);
        let out = &mut *std::ptr::addr_of_mut!(SEG_OUT); out.clear();
        for c in &cands { out.extend_from_slice(&[c.x, c.y, c.area, c.length, c.width, c.colour[0], c.colour[1], c.colour[2], c.threshold, c.contrast, c.outline.len() as f64]); for &(x, y) in &c.outline { out.push(x as f64); out.push(y as f64); } }
        cands.len() as i32
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn ellipse(cx: f64, cy: f64, a: f64, b: f64, n: usize) -> Vec<P> { (0..n).map(|i| { let t = i as f64 / n as f64 * std::f64::consts::TAU; P { x: cx + a * t.cos(), y: cy + b * t.sin() } }).collect() }
    #[test] fn too_small() { assert!(geometry(&ellipse(0., 0., 3., 1., 5)).is_none()); }
    #[test] fn ellipse_length() { let (line, len) = geometry(&ellipse(100., 50., 30., 6., 80)).unwrap(); assert_eq!(line.len(), 21); assert!((len - 60.).abs() < 6., "{len}"); }
    #[test] fn nan_rejected() { let mut e = ellipse(0., 0., 30., 6., 40); e[3].x = f64::NAN; assert!(geometry(&e).is_none()); }
    #[test] fn square_inside() { let s = [P{x:0.,y:0.},P{x:2.,y:0.},P{x:2.,y:2.},P{x:0.,y:2.}]; assert!(inside(P{x:1.,y:1.}, &s)); assert!(!inside(P{x:3.,y:1.}, &s)); }
}
