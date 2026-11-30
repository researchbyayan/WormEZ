//! JSON-lines filter: one Request per stdin line -> one Response per stdout line.
use std::io::{BufRead, Write};
fn main() {
    let stdin = std::io::stdin();
    let mut out = std::io::stdout().lock();
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() { continue; }
        let reply = match serde_json::from_str::<larva_rank::Request>(&line) {
            Ok(req) => serde_json::to_string(&larva_rank::rank(&req)).unwrap(),
            Err(e) => serde_json::json!({ "error": e.to_string() }).to_string(),
        };
        let _ = writeln!(out, "{reply}");
        let _ = out.flush();
    }
}
