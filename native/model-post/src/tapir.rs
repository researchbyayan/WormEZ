//! Built-in motion hints: TAPIR (tapnet, PyTorch "panning" checkpoint) exported to ONNX, run with
//! ONNX Runtime. Same contract as the old Python helper: 2-120 consecutive 256x256 JPEG crops and 2-5
//! seed points (x, y) on the first frame; returns per-point positions and visibility for every frame.
//! The export samples query features on frame 0 in 2D, which is exact because seeds are always at t=0.
use base64::Engine;
use ndarray::{Array3, Array5};
use serde::Deserialize;

pub const CROP: usize = 256;
pub const MAX_FRAMES: usize = 120;

#[derive(Deserialize, Debug)]
pub struct Request { pub frames: Vec<String>, pub seeds: Vec<[f64; 2]>, pub model: String }

pub fn track(req: &Request) -> Result<serde_json::Value, String> {
    let t = req.frames.len();
    if !(2..=MAX_FRAMES).contains(&t) { return Err("A TAPIR interval must contain 2–120 consecutive frames".into()); }
    if !(2..=5).contains(&req.seeds.len()) { return Err("Two to five seed points on the larva are required".into()); }
    if req.seeds.iter().any(|s| !(s[0].is_finite() && s[1].is_finite()) || s[0] < 0.0 || s[1] < 0.0 || s[0] >= CROP as f64 || s[1] >= CROP as f64) {
        return Err("Seed coordinates must be inside the 256-pixel crop".into());
    }
    let mut video = Array5::<f32>::zeros((1, t, CROP, CROP, 3));
    for (i, enc) in req.frames.iter().enumerate() {
        if enc.len() > 250_000 { return Err("Invalid encoded frame".into()); }
        let bytes = base64::engine::general_purpose::STANDARD.decode(enc).map_err(|_| "Invalid encoded frame".to_string())?;
        let img = image::load_from_memory(&bytes).map_err(|_| "Invalid encoded frame".to_string())?.to_rgb8();
        if img.width() as usize != CROP || img.height() as usize != CROP { return Err("Each frame must be a 256×256 JPEG".into()); }
        for (x, y, p) in img.enumerate_pixels() {
            for c in 0..3 { video[[0, i, y as usize, x as usize, c]] = p[c] as f32 / 255.0 * 2.0 - 1.0; }
        }
    }
    let n = req.seeds.len();
    let mut query = Array3::<f32>::zeros((1, n, 3)); // t, y, x
    for (k, s) in req.seeds.iter().enumerate() { query[[0, k, 1]] = s[1] as f32; query[[0, k, 2]] = s[0] as f32; }
    let out = crate::onnx::run(&req.model, &[("video", video.into_dyn()), ("query", query.into_dyn())], &["tracks", "visibility"])?;
    let (tracks, vis) = (&out[0], &out[1]); // [1,N,T,2], [1,N,T]
    let positions: Vec<Vec<[f32; 2]>> = (0..n).map(|k| (0..t).map(|f| [tracks[[0, k, f, 0]], tracks[[0, k, f, 1]]]).collect()).collect();
    let visible: Vec<Vec<bool>> = (0..n).map(|k| (0..t).map(|f| vis[[0, k, f]] > 0.5).collect()).collect();
    Ok(serde_json::json!({ "positions": positions, "visible": visible }))
}
