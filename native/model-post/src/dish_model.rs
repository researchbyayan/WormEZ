//! Built-in Petri dish finder: DeepLabV3+ (MobileNetV2) exported to ONNX, run with ONNX Runtime.
//! Preprocessing mirrors tapir-helper/petri_detector.py + models/petri-config.json: stretch to 416x416
//! (bicubic, as PIL), grayscale (ITU-R 601 luma, as PIL "L"), RGB in [0,1], ImageNet normalisation.
//! The mask (argmax == dish class 1) goes straight into the Rust rim fit (dish.rs).
use base64::Engine;
use image::imageops::FilterType;
use ndarray::Array4;
use serde::Deserialize;

pub const SIZE: u32 = 416;
const DISH_CLASS: usize = 1;
const MEAN: [f32; 3] = [0.485, 0.456, 0.406];
const STD: [f32; 3] = [0.229, 0.224, 0.225];

#[derive(Deserialize, Debug)]
pub struct Request { pub image: String, pub model: String }

/// PIL's "L" conversion: (R*299 + G*587 + B*114 + 500) / 1000, in integers.
pub fn luma(r: u8, g: u8, b: u8) -> u8 { ((r as u32 * 299 + g as u32 * 587 + b as u32 * 114 + 500) / 1000) as u8 }

pub fn detect(req: &Request) -> Result<serde_json::Value, String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(req.image.trim()).map_err(|e| format!("Bad image data: {e}"))?;
    if bytes.len() > 8 * 1024 * 1024 { return Err("Calibration image is too large".into()); }
    let img = image::load_from_memory(&bytes).map_err(|e| format!("Could not read the image: {e}"))?;
    let (w, h) = (img.width(), img.height());
    if (w as u64) * (h as u64) > 20_000_000 { return Err("Calibration image dimensions are too large".into()); }
    let small = image::imageops::resize(&img.to_rgb8(), SIZE, SIZE, FilterType::CatmullRom);
    let n = SIZE as usize;
    let mut arr = Array4::<f32>::zeros((1, 3, n, n));
    for (x, y, p) in small.enumerate_pixels() {
        let v = luma(p[0], p[1], p[2]) as f32 / 255.0;
        for c in 0..3 { arr[[0, c, y as usize, x as usize]] = (v - MEAN[c]) / STD[c]; }
    }
    let out = crate::onnx::run(&req.model, &[("images", arr.into_dyn())], &["logits"])?;
    let logits = &out[0]; // [1, 3, 416, 416]
    let classes = logits.shape()[1];
    let mut mask = vec![0u8; n * n];
    for y in 0..n { for x in 0..n {
        let mut best = 0;
        for c in 1..classes { if logits[[0, c, y, x]] > logits[[0, best, y, x]] { best = c; } }
        mask[y * n + x] = (best == DISH_CLASS) as u8;
    }}
    let fit = crate::dish::fit(&crate::dish::Request {
        mask: base64::engine::general_purpose::STANDARD.encode(&mask), mask_width: n, mask_height: n, width: w as f64, height: h as f64,
    })?;
    serde_json::to_value(fit).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    #[test]
    fn luma_matches_pil() {
        assert_eq!(super::luma(255, 255, 255), 255);
        assert_eq!(super::luma(255, 0, 0), 76);
        assert_eq!(super::luma(0, 255, 0), 150);
        assert_eq!(super::luma(0, 0, 255), 29);
    }
}
