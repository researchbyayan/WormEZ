//! Post-processing for WormEZ's optional AI models. The Python worker only runs the neural networks;
//! everything that decides what the app shows (ranking detections, fitting the dish rim) lives here.
pub mod dish;
pub mod dish_model;
pub mod larva;
pub mod onnx;
pub mod rank;
pub mod tapir;
pub use rank::{rank, Request};
