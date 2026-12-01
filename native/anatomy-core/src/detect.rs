//! Port of `segmentCandidates()` from lib/tracking.js (OpenCV.js): RGBA->gray, Otsu, threshold,
//! 3x3 elliptical opening, external contours (Suzuki border following, CHAIN_APPROX_SIMPLE),
//! contour area / moments / minimum-area rectangle, colour and contrast filters.
//! Reproduces OpenCV's integer steps exactly; rectangle sizes match to float precision.

pub struct Image { pub w: usize, pub h: usize, pub rgba: Vec<u8>, pub gray: Vec<u8>, otsu: std::cell::Cell<Option<f64>> }

impl Image {
    pub fn new(w: usize, h: usize, rgba: Vec<u8>) -> Image {
        let mut gray = vec![0u8; w * h];
        for i in 0..w * h {
            let (r, g, b) = (rgba[4 * i] as u32, rgba[4 * i + 1] as u32, rgba[4 * i + 2] as u32);
            gray[i] = ((r * 4899 + g * 9617 + b * 1868 + (1 << 13)) >> 14) as u8; // cv::COLOR_RGBA2GRAY
        }
        Image { w, h, rgba, gray, otsu: std::cell::Cell::new(None) }
    }
}

/// cv::threshold(..., THRESH_OTSU) value for an 8-bit image (OpenCV's getThreshVal_Otsu_8u).
pub fn otsu(gray: &[u8]) -> f64 {
    let mut hist = [0u64; 256];
    for &v in gray { hist[v as usize] += 1; }
    let scale = 1.0 / gray.len() as f64;
    let mut mu = 0.0; for i in 0..256 { mu += i as f64 * hist[i] as f64; } mu *= scale;
    let (mut mu1, mut q1, mut max_sigma, mut max_val) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    let eps = f32::EPSILON as f64;
    for i in 0..256 {
        let p_i = hist[i] as f64 * scale;
        mu1 *= q1; q1 += p_i; let q2 = 1.0 - q1;
        if q1.min(q2) < eps || q1.max(q2) > 1.0 - eps { continue; }
        mu1 = (mu1 + i as f64 * p_i) / q1;
        let mu2 = (mu - q1 * mu1) / q2;
        let sigma = q1 * q2 * (mu1 - mu2) * (mu1 - mu2);
        if sigma > max_sigma { max_sigma = sigma; max_val = i as f64; }
    }
    max_val
}

/// Binary mask (0/1) after threshold and a 3x3 elliptical (cross) opening, padded by one zero pixel.
pub fn mask(img: &Image, threshold: f64, dark: bool) -> Vec<u8> {
    let (w, h) = (img.w, img.h); let t = threshold.floor() as i32;
    // Thresholded image with a 1-pixel frame: 1 for erosion (outside counts as foreground).
    let (pw, ph) = (w + 2, h + 2);
    let mut m = vec![1u8; pw * ph];
    for y in 0..h { let row = &img.gray[y * w..y * w + w]; let o = (y + 1) * pw + 1; for x in 0..w { m[o + x] = ((row[x] as i32 > t) != dark) as u8; } }
    // Erode with the 3x3 cross; the frame becomes 0 (outside counts as background for dilation).
    let mut e = vec![0u8; pw * ph];
    for y in 1..ph - 1 { let o = y * pw; for x in 1..pw - 1 { let i = o + x; e[i] = m[i] & m[i - 1] & m[i + 1] & m[i - pw] & m[i + pw]; } }
    // Dilate into a zero-framed grid for contour tracing.
    let mut p = vec![0u8; pw * ph];
    for y in 1..ph - 1 { let o = y * pw; for x in 1..pw - 1 { let i = o + x; p[i] = e[i] | e[i - 1] | e[i + 1] | e[i - pw] | e[i + pw]; } }
    p
}

/// External contours of a padded 0/1 grid, in OpenCV's order, point order and CHAIN_APPROX_SIMPLE form.
/// Suzuki-Abe raster scan as in OpenCV (RETR_EXTERNAL): traced border pixels are marked 2 (entry) or
/// 3 (right edge); a new outer border starts only when the last marked pixel on the row is not an entry.
pub fn external_contours(src: &[u8], pw: usize, ph: usize) -> Vec<Vec<(i32, i32)>> {
    let mut p = src.to_vec();
    let d: [isize; 8] = { let w = pw as isize; [1, -w + 1, -w, -w - 1, -1, w - 1, w, w + 1] };
    let mut out = Vec::new();
    for y in 1..ph - 1 {
        let row = y * pw; let mut lnbd = row; let mut prev = p[row];
        for x in 1..pw - 1 {
            let i = row + x; let cur = p[i];
            if cur == prev { continue; }
            let mut is_hole = false; let mut skip = false;
            if !(prev == 0 && cur == 1) {
                if cur != 0 || prev < 1 { skip = true; } else { if prev == 3 { lnbd = i - 1; } is_hole = true; }
            }
            if !skip && (is_hole || p[lnbd] == 2) { skip = true; }
            if !skip {
                let i0 = i as isize; let mut s: usize = 4; let mut pts = Vec::new();
                let pt = |k: isize| (((k as usize) % pw) as i32 - 1, ((k as usize) / pw) as i32 - 1);
                loop { s = (s + 7) & 7; if p[(i0 + d[s]) as usize] != 0 || s == 4 { break; } }
                if s == 4 && p[(i0 + d[4]) as usize] == 0 { p[i] = 3; pts.push(pt(i0)); }
                else {
                    let i1 = i0 + d[s]; let mut i3 = i0; let mut prev_s = s ^ 4;
                    loop {
                        let s_end = s; let mut t = s; let mut i4;
                        loop { t += 1; i4 = i3 + d[t & 7]; if p[i4 as usize] != 0 { break; } }
                        s = t & 7;
                        if s.wrapping_sub(1) < s_end { p[i3 as usize] = 3; } else if p[i3 as usize] == 1 { p[i3 as usize] = 2; }
                        if s != prev_s { pts.push(pt(i3)); }
                        prev_s = s;
                        if i4 == i0 && i3 == i1 { break; }
                        i3 = i4; s = (s + 4) & 7;
                    }
                }
                out.push(pts);
            }
            prev = p[i]; if prev >= 2 { lnbd = i; }
        }
    }
    out.reverse(); // cv::findContours lists contours in reverse scan order
    out
}

pub fn contour_area(c: &[(i32, i32)]) -> f64 {
    if c.len() < 3 { return 0.0; }
    let mut a = 0.0f64; let mut prev = c[c.len() - 1];
    for &q in c { a += prev.0 as f64 * q.1 as f64 - q.0 as f64 * prev.1 as f64; prev = q; }
    (a * 0.5).abs()
}

/// (m00, m10, m01) exactly as cv::moments on an integer contour.
pub fn moments(c: &[(i32, i32)]) -> (f64, f64, f64) {
    if c.is_empty() { return (0.0, 0.0, 0.0); }
    let (mut a00, mut a10, mut a01) = (0.0f64, 0.0f64, 0.0f64);
    let mut p = c[c.len() - 1];
    for &q in c {
        let (xi_1, yi_1, xi, yi) = (p.0 as f64, p.1 as f64, q.0 as f64, q.1 as f64);
        let dxy = xi_1 * yi - xi * yi_1;
        a00 += dxy; a10 += dxy * (xi_1 + xi); a01 += dxy * (yi_1 + yi); p = q;
    }
    if a00.abs() > f32::EPSILON as f64 {
        let (h, s) = if a00 > 0.0 { (0.5, 1.0 / 6.0) } else { (-0.5, -1.0 / 6.0) };
        (a00 * h, a10 * s, a01 * s)
    } else { (0.0, 0.0, 0.0) }
}

/// (long side, short side) of the minimum-area enclosing rectangle (cv::minAreaRect).
pub fn min_area_rect(c: &[(i32, i32)]) -> (f64, f64) {
    let mut pts: Vec<(i64, i64)> = c.iter().map(|&(x, y)| (x as i64, y as i64)).collect();
    pts.sort(); pts.dedup();
    if pts.len() == 1 { return (0.0, 0.0); }
    if pts.len() == 2 { let (a, b) = (pts[0], pts[1]); let l = (((b.0 - a.0).pow(2) + (b.1 - a.1).pow(2)) as f64).sqrt(); return (l, 0.0); }
    // Monotone-chain convex hull.
    let cross = |o: (i64, i64), a: (i64, i64), b: (i64, i64)| (a.0 - o.0) * (b.1 - o.1) - (a.1 - o.1) * (b.0 - o.0);
    let mut hull: Vec<(i64, i64)> = Vec::new();
    for pass in 0..2 { let start = hull.len();
        let iter: Box<dyn Iterator<Item = &(i64, i64)>> = if pass == 0 { Box::new(pts.iter()) } else { Box::new(pts.iter().rev()) };
        for &q in iter { while hull.len() >= start + 2 && cross(hull[hull.len() - 2], hull[hull.len() - 1], q) <= 0 { hull.pop(); } hull.push(q); }
        hull.pop();
    }
    if hull.len() < 3 { let (a, b) = (pts[0], pts[pts.len() - 1]); let l = (((b.0 - a.0).pow(2) + (b.1 - a.1).pow(2)) as f64).sqrt(); return (l, 0.0); }
    let mut best = (f64::INFINITY, 0.0, 0.0);
    for i in 0..hull.len() {
        let (a, b) = (hull[i], hull[(i + 1) % hull.len()]);
        let (ex, ey) = ((b.0 - a.0) as f64, (b.1 - a.1) as f64); let n = (ex * ex + ey * ey).sqrt(); let (ux, uy) = (ex / n, ey / n);
        let (mut lo, mut hi, mut nlo, mut nhi) = (f64::INFINITY, f64::NEG_INFINITY, f64::INFINITY, f64::NEG_INFINITY);
        for &q in &hull { let (qx, qy) = ((q.0 - a.0) as f64, (q.1 - a.1) as f64); let u = qx * ux + qy * uy; let v = -qx * uy + qy * ux; lo = lo.min(u); hi = hi.max(u); nlo = nlo.min(v); nhi = nhi.max(v); }
        let (w, h) = (hi - lo, nhi - nlo); if w * h < best.0 { best = (w * h, w, h); }
    }
    (best.1.max(best.2), best.1.min(best.2))
}

pub struct Params { pub threshold: f64, pub dark: bool, pub use_otsu: bool, pub has_ref: bool,
    pub ref_contrast: f64, pub ref_length: f64, pub ref_area: f64, pub ref_colour: [f64; 3],
    pub crop: Option<[f64; 4]> }

pub struct Cand { pub x: f64, pub y: f64, pub area: f64, pub length: f64, pub width: f64, pub colour: [f64; 3], pub threshold: f64, pub contrast: f64, pub outline: Vec<(i32, i32)> }

/// Pixel stages of segmentCandidates: contours that pass the area, centroid and crop checks, with
/// their centroid and mean contour colour. Rectangle, contrast and reference checks finish in JS
/// (cv.minAreaRect breaks equal-area ties in its own scan order, so JS keeps calling it).
pub fn segment(img: &Image, prm: &Params) -> Vec<Cand> {
    let (w, h) = (img.w, img.h); if w == 0 || h == 0 { return vec![]; }
    let threshold = if prm.dark || prm.has_ref || !prm.use_otsu { prm.threshold } else { img.otsu.get().unwrap_or_else(|| { let v = otsu(&img.gray); img.otsu.set(Some(v)); v }).max(prm.threshold) };
    let p = mask(img, threshold, prm.dark);
    let image_area = (w * h) as f64; let mut out = Vec::new();
    for c in external_contours(&p, w + 2, h + 2) {
        let area = contour_area(&c);
        if area < 10.0 || area > image_area * 0.08 { continue; }
        let (m00, m10, m01) = moments(&c); if m00 == 0.0 { continue; }
        let (x, y) = (m10 / m00, m01 / m00);
        if let Some([cx, cy, cw, ch]) = prm.crop { if x < cx || y < cy || x > cx + cw || y > cy + ch { continue; } }
        let (mut r, mut g, mut b) = (0.0, 0.0, 0.0);
        for &(px, py) in &c { let o = (py as usize * w + px as usize) * 4; r += img.rgba[o] as f64; g += img.rgba[o + 1] as f64; b += img.rgba[o + 2] as f64; }
        let n = c.len() as f64;
        out.push(Cand { x, y, area, length: 0.0, width: 0.0, colour: [r / n, g / n, b / n], threshold, contrast: 0.0, outline: c });
    }
    out
}

