//! JSON-lines filter used by the Electron main process: one request per stdin line -> one reply per stdout line.
//! `{"op":"rank", ...}` ranks larva detections; `{"op":"dish", ...}` fits the Petri dish rim to a segmentation mask;
//! `{"op":"larva", image, model}` runs the built-in larva finder (ONNX, pure Rust) and ranks the result.
//! Requests without `op` are treated as `rank` (the original larva-rank protocol).
use std::io::{BufRead, Write};
use serde_json::{json, Value};

fn handle(line: &str) -> Value {
    let v: Value = match serde_json::from_str(line) { Ok(v) => v, Err(e) => return json!({ "error": e.to_string() }) };
    let op = v.get("op").and_then(Value::as_str).unwrap_or("rank").to_string();
    match op.as_str() {
        "rank" => match serde_json::from_value::<model_post::rank::Request>(v) {
            Ok(r) => serde_json::to_value(model_post::rank::rank(&r)).unwrap(),
            Err(e) => json!({ "error": e.to_string() }),
        },
        "dish" => match serde_json::from_value::<model_post::dish::Request>(v) {
            Ok(r) => match model_post::dish::fit(&r) { Ok(res) => serde_json::to_value(res).unwrap(), Err(e) => json!({ "error": e }) },
            Err(e) => json!({ "error": e.to_string() }),
        },
        "larva" => match serde_json::from_value::<model_post::larva::Request>(v) {
            Ok(r) => model_post::larva::detect(&r).unwrap_or_else(|e| json!({ "error": e })),
            Err(e) => json!({ "error": e.to_string() }),
        },
        "dish_detect" => match serde_json::from_value::<model_post::dish_model::Request>(v) {
            Ok(r) => model_post::dish_model::detect(&r).unwrap_or_else(|e| json!({ "error": e })),
            Err(e) => json!({ "error": e.to_string() }),
        },
        "tapir" => match serde_json::from_value::<model_post::tapir::Request>(v) {
            Ok(r) => model_post::tapir::track(&r).unwrap_or_else(|e| json!({ "error": e })),
            Err(e) => json!({ "error": e.to_string() }),
        },
        "warm" => match v.get("model").and_then(Value::as_str) {
            Some(m) => model_post::onnx::warm(m).map(|_| json!({ "loaded": true })).unwrap_or_else(|e| json!({ "error": e })),
            None => json!({ "error": "model path is required" }),
        },
        "larva_load" => match v.get("model").and_then(Value::as_str) {
            Some(m) => model_post::larva::warm(m).map(|_| json!({ "loaded": true })).unwrap_or_else(|e| json!({ "error": e })),
            None => json!({ "error": "model path is required" }),
        },
        "version" => json!({ "version": env!("CARGO_PKG_VERSION"), "ops": ["rank", "dish", "larva", "larva_load", "dish_detect", "tapir", "warm"] }),
        other => json!({ "error": format!("unknown op {other}") }),
    }
}

fn main() {
    std::panic::set_hook(Box::new(|_| {}));
    let stdin = std::io::stdin();
    let mut out = std::io::stdout().lock();
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() { continue; }
        let _ = writeln!(out, "{}", handle(&line));
        let _ = out.flush();
    }
}
