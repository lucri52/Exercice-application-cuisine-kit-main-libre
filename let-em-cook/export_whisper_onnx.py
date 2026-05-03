from pathlib import Path
from transformers import AutoConfig
from optimum.exporters.onnx import main_export
from optimum.exporters.onnx.model_configs import WhisperOnnxConfig

MODEL_DIR = Path("./models/whisper-tiny-french-cased")
OUTPUT_DIR = Path("./assets/models/whisper-tiny-french-cased-onnx")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

config = AutoConfig.from_pretrained(MODEL_DIR)

onnx_config = WhisperOnnxConfig(
    config=config,
    task="automatic-speech-recognition",
)

encoder_config = onnx_config.with_behavior("encoder")
decoder_config = onnx_config.with_behavior("decoder", use_past=False)
decoder_with_past_config = onnx_config.with_behavior("decoder", use_past=True)

custom_onnx_configs = {
    "encoder_model": encoder_config,
    "decoder_model": decoder_config,
    "decoder_with_past_model": decoder_with_past_config,
}

main_export(
    model_name_or_path=str(MODEL_DIR),
    output=str(OUTPUT_DIR),
    task="automatic-speech-recognition",
    no_post_process=True,
    custom_onnx_configs=custom_onnx_configs,
)