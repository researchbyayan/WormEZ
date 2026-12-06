//! Built-in larva finder: RF-DETR Small exported to ONNX, run in pure Rust (tract). No Python.
//! Pre/post-processing mirrors rfdetr 1.5.2 `predict`: RGB in [0,1], ImageNet normalisation,
//! bilinear (antialiased) resize to 512x512, sigmoid over logits, top-300 over queries x classes,
//! cxcywh -> xyxy scaled to source pixels, keep scores above the threshold.
use std::sync::{Mutex, OnceLock};
use base64::Engine;
use image::{imageops::FilterType, DynamicImage};
use serde::Deserialize;
use tract_onnx::prelude::*;

use crate::rank::{self, Context, Det};

pub const RES: u32 = 512;
const MEAN: [f32; 3] = [0.485, 0.456, 0.406];
const STD: [f32; 3] = [0.229, 0.224, 0.225];
const NUM_SELECT: usize = 300;

type Model = std::sync::Arc<TypedRunnableModel>;
static MODEL: OnceLock<Mutex<Option<(String, Model)>>> = OnceLock::new();

#[derive(Deserialize, Debug)]
pub struct Request {
    pub image: String,
    pub model: String,
    #[serde(default = "default_threshold")] pub threshold: f32,
    #[serde(default)] pub context: Context,
}
fn default_threshold() -> f32 { 0.3 }

fn load(path: &str) -> Result<Model, String> {
    let threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4).clamp(1, 8);
    tract_linalg::multithread::set_default_executor(
        tract_linalg::multithread::Executor::multithread(threads));
    tract_onnx::onnx().model_for_path(path)
        .and_then(|m| m.with_input_fact(0, f32::fact([1, 3, RES as usize, RES as usize]).into()))
        .and_then(|m| m.into_optimized()).and_then(|m| m.into_runnable())
        .map_err(|e| format!("Could not load the larva model: {e}"))
}

/// Runs `f` with the model at `path`, loading it once and keeping it for later calls.
fn with_model<T>(path: &str, f: impl FnOnce(&Model) -> Result<T, String>) -> Result<T, String> {
    let cell = MODEL.get_or_init(|| Mutex::new(None));
    let mut guard = cell.lock().map_err(|_| "Larva model lock poisoned".to_string())?;
    if guard.as_ref().map(|(p, _)| p != path).unwrap_or(true) { *guard = Some((path.to_string(), load(path)?)); }
    f(&guard.as_ref().unwrap().1)
}

/// Loads the model ahead of the first Find Larva click (the app calls this in the background at start-up).
pub fn warm(path: &str) -> Result<(), String> { with_model(path, |_| Ok(())) }

/// Normalised NCHW tensor for an RGB image.
pub fn preprocess(img: &DynamicImage) -> Tensor {
    let small = image::imageops::resize(&img.to_rgb32f(), RES, RES, FilterType::Triangle);
    let n = RES as usize;
    let mut arr = tract_ndarray::Array4::<f32>::zeros((1, 3, n, n));
    for (x, y, p) in small.enumerate_pixels() {
        for c in 0..3 { arr[[0, c, y as usize, x as usize]] = (p[c] - MEAN[c]) / STD[c]; }
    }
    arr.into()
}

/// boxes: [Q*4] cxcywh relative; logits: [Q*C]. Returns detections in source pixels, best first.
pub fn postprocess(boxes: &[f32], logits: &[f32], classes: usize, w: f64, h: f64, threshold: f32) -> Vec<Det> {
    let mut scored: Vec<(f32, usize)> = logits.iter().enumerate().map(|(i, l)| (1.0 / (1.0 + (-l).exp()), i)).collect();
    scored.sort_by(|a, b| b.0.total_cmp(&a.0));
    scored.truncate(NUM_SELECT);
    scored.into_iter().filter(|(s, _)| *s > threshold).map(|(s, i)| {
        let q = i / classes;
        let b = &boxes[q * 4..q * 4 + 4];
        let (cx, cy, bw, bh) = (b[0] as f64 * w, b[1] as f64 * h, b[2] as f64 * w, b[3] as f64 * h);
        Det { x: cx, y: cy, width: bw, height: bh, confidence: (s as f64 * 1e4).round() / 1e4 }
    }).collect()
}

pub fn detect(req: &Request) -> Result<serde_json::Value, String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(req.image.trim()).map_err(|e| format!("Bad image data: {e}"))?;
    let img = image::load_from_memory(&bytes).map_err(|e| format!("Could not read the image: {e}"))?;
    let (w, h) = (img.width() as f64, img.height() as f64);
    let input = preprocess(&img);
    let out = with_model(&req.model, |m| m.run(tvec!(input.into())).map_err(|e| format!("Larva model failed: {e}")))?;
    let (bt, lt) = (out[0].to_plain_array_view::<f32>().map_err(|e| e.to_string())?, out[1].to_plain_array_view::<f32>().map_err(|e| e.to_string())?);
    let classes = *lt.shape().last().unwrap_or(&1);
    let dets = postprocess(bt.as_slice().unwrap_or(&[]), lt.as_slice().unwrap_or(&[]), classes, w, h, req.threshold);
    let ranked = rank::rank(&rank::Request { detections: dets.clone(), width: w, height: h, context: req.context.clone() });
    Ok(serde_json::json!({
        "detections": dets, "width": w, "height": h,
        "best": ranked.best, "ambiguous": ranked.ambiguous, "considered": dets.len(),
        "candidates": ranked.ranked.into_iter().take(5).collect::<Vec<_>>(), "ranker": "rust", "backend": "RF-DETR Small, built in (Rust)"
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn postprocess_scales_and_filters() {
        // two queries, one class: logits 2.0 (p=.88) and -3 (p=.05)
        let boxes = [0.5, 0.5, 0.1, 0.2, 0.1, 0.1, 0.1, 0.1];
        let d = postprocess(&boxes, &[2.0, -3.0], 1, 1000.0, 500.0, 0.3);
        assert_eq!(d.len(), 1);
        assert!((d[0].x - 500.0).abs() < 1e-3 && (d[0].height - 100.0).abs() < 1e-3);
        assert!((d[0].confidence - 0.8808).abs() < 1e-4);
    }
}
