//! Ranks RF-DETR larva detections using frame context so Find Larva proposes the detection that is
//! both confident and physically plausible. Pure and deterministic; mirrored by `_rank_py` in
//! tapir-helper/larva_detector.py, and both are checked against the same cases in tests.
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize, Clone, Debug, PartialEq)]
pub struct Det { pub x: f64, pub y: f64, pub width: f64, pub height: f64, pub confidence: f64 }

/// A known larva position near the frame being searched (manual anchor or accepted track point).
#[derive(Deserialize, Clone, Debug)]
pub struct Known { pub x: f64, pub y: f64, pub dframe: f64 }

#[derive(Deserialize, Default, Clone, Debug)]
pub struct Context {
    #[serde(default)] pub known: Vec<Known>,
    #[serde(default)] pub larva_len: Option<f64>,
    #[serde(default)] pub fps: Option<f64>,
}

#[derive(Deserialize, Debug)]
pub struct Request { pub detections: Vec<Det>, pub width: f64, pub height: f64, #[serde(default)] pub context: Context }

#[derive(Serialize, Debug, PartialEq)]
pub struct Ranked { #[serde(flatten)] pub det: Det, pub score: f64, pub reason: String }

#[derive(Serialize, Debug, PartialEq)]
pub struct Response { pub best: Option<Ranked>, pub ranked: Vec<Ranked>, pub ambiguous: bool }

pub const MIN_CONFIDENCE: f64 = 0.4;
pub const MIN_SCORE: f64 = 0.45;

fn finite(v: f64) -> bool { v.is_finite() }

pub fn rank(req: &Request) -> Response {
    let (w, h) = (req.width, req.height);
    if !(finite(w) && finite(h)) || w <= 0.0 || h <= 0.0 {
        return Response { best: None, ranked: vec![], ambiguous: false };
    }
    let diag = (w * w + h * h).sqrt();
    let fps = req.context.fps.filter(|f| finite(*f) && *f > 0.0).unwrap_or(30.0);
    let body = req.context.larva_len.filter(|l| finite(*l) && *l > 0.0).unwrap_or(diag * 0.03);
    let mut out: Vec<Ranked> = Vec::new();
    for d in &req.detections {
        if ![d.x, d.y, d.width, d.height, d.confidence].iter().all(|v| finite(*v)) { continue; }
        if d.confidence < MIN_CONFIDENCE || d.width <= 0.0 || d.height <= 0.0 { continue; }
        if d.x < 0.0 || d.y < 0.0 || d.x > w || d.y > h { continue; }
        // Size: a larva box is a small fraction of the frame. Very large boxes are the dish/brush/glare.
        let frac = (d.width * d.height) / (w * h);
        let mut score = d.confidence;
        let mut reason = String::from("confidence");
        if frac > 0.06 { score *= 0.15; reason = "box too large".into(); }
        else if frac > 0.025 { score *= 0.6; reason = "large box".into(); }
        else if frac < 0.00002 { score *= 0.5; reason = "tiny box".into(); }
        let elong = d.width.max(d.height) / d.width.min(d.height);
        if elong > 6.0 { score *= 0.5; reason = "very elongated (tool?)".into(); }
        // Motion prior: larvae crawl at most ~2 body lengths/s; allow generous slack plus detector jitter.
        let mut best_fit: Option<f64> = None;
        for k in &req.context.known {
            if ![k.x, k.y, k.dframe].iter().all(|v| finite(*v)) { continue; }
            let secs = k.dframe.abs() / fps;
            let allowed = body * 1.5 + body * 2.5 * secs;
            let dist = ((d.x - k.x).powi(2) + (d.y - k.y).powi(2)).sqrt();
            let fit = if dist <= allowed { 1.0 } else { (-((dist - allowed) / allowed).powi(2)).exp().max(0.05) };
            // Nearer-in-time anchors are more informative.
            let weight = 1.0 / (1.0 + secs / 10.0);
            let f = 1.0 - weight * (1.0 - fit);
            best_fit = Some(best_fit.map_or(f, |b: f64| b.max(f)));
        }
        if let Some(f) = best_fit {
            score *= f;
            if f < 0.6 { reason = "far from nearby anchors".into(); }
            else if reason == "confidence" { reason = "matches nearby anchors".into(); }
        }
        out.push(Ranked { det: d.clone(), score, reason });
    }
    out.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal)
        .then(b.det.confidence.partial_cmp(&a.det.confidence).unwrap_or(std::cmp::Ordering::Equal)));
    let ambiguous = out.len() > 1 && out[1].score >= out[0].score * 0.85 && {
        let (a, b) = (&out[0].det, &out[1].det);
        ((a.x - b.x).powi(2) + (a.y - b.y).powi(2)).sqrt() > body
    };
    let best = out.first().filter(|r| r.score >= MIN_SCORE).map(|r| Ranked { det: r.det.clone(), score: r.score, reason: r.reason.clone() });
    Response { best, ranked: out, ambiguous }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn d(x: f64, y: f64, s: f64, c: f64) -> Det { Det { x, y, width: s, height: s, confidence: c } }
    fn req(dets: Vec<Det>, known: Vec<Known>) -> Request {
        Request { detections: dets, width: 1280.0, height: 720.0, context: Context { known, larva_len: Some(30.0), fps: Some(30.0) } }
    }
    #[test] fn empty() { assert!(rank(&req(vec![], vec![])).best.is_none()); }
    #[test] fn top_confidence_without_context() { let r = rank(&req(vec![d(100.,100.,30.,0.7), d(500.,300.,30.,0.9)], vec![])); assert_eq!(r.best.unwrap().det.x, 500.); }
    #[test] fn motion_prior_beats_brush() {
        let r = rank(&req(vec![d(600.,330.,30.,0.66), d(200.,200.,30.,0.6)], vec![Known { x: 205., y: 198., dframe: 10. }]));
        assert_eq!(r.best.unwrap().det.x, 200.);
    }
    #[test] fn rejects_huge_box() { let r = rank(&req(vec![Det { x: 640., y: 360., width: 600., height: 500., confidence: 0.95 }], vec![])); assert!(r.best.is_none()); }
    #[test] fn ignores_nan_and_low() { let r = rank(&req(vec![d(f64::NAN, 1., 30., 0.9), d(10.,10.,30.,0.2)], vec![])); assert!(r.ranked.is_empty()); }
    #[test] fn ambiguous_flag() { let r = rank(&req(vec![d(100.,100.,30.,0.9), d(900.,600.,30.,0.88)], vec![])); assert!(r.ambiguous); }
    #[test] fn bad_frame() { let mut q = req(vec![d(1.,1.,3.,0.9)], vec![]); q.width = 0.; assert!(rank(&q).best.is_none()); }
}
