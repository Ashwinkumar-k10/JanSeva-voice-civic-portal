"""Zero-key neural TTS adapter using edge-tts with in-memory LRU cache and background prewarm."""

from __future__ import annotations

import asyncio
from collections import OrderedDict

import edge_tts

VOICE_MAP: dict[str, str] = {
    "ta": "ta-IN-PallaviNeural",
    "tanglish": "ta-IN-PallaviNeural",
    "te": "te-IN-ShrutiNeural",
    "hi": "hi-IN-SwaraNeural",
    "en": "en-IN-NeerjaNeural",
}

_MAX_CACHE_ENTRIES = 256
_TTS_CACHE: OrderedDict[tuple[str, str], bytes] = OrderedDict()

# Common welcome lines to pre-warm cleanly in background on server start
_PREWARM_SAMPLES: list[tuple[str, str]] = [
    ("en", "Hello! Tap the microphone and tell me your problem—for example, a rejected subsidy or missing certificate."),
    ("ta", "வணக்கம்! மைக் பட்டனைத் தட்டி உங்கள் மானிய நிராகரிப்பு அல்லது சான்றிதழ் சிக்கலைக் கூறுங்கள்."),
    ("te", "నమస్కారం! మైక్ నొక్కి మీ సబ్సిడీ తిరస్కరణ లేదా అవసరమైన సర్టిఫికేట్ సమస్యను తెలుగులో చెప్పండి."),
    ("hi", "नमस्ते! माइक दबाएं और बताएं कि किस सरकारी योजना या दस्तावेज़ में समस्या आ रही है।"),
]


async def synthesize_speech_mp3(text: str, language: str) -> bytes:
    """Stream natural regional Indian neural MP3 audio for the selected language."""
    voice = VOICE_MAP.get(language, "en-IN-NeerjaNeural")
    clean_text = text.strip()[:1000]
    if not clean_text:
        return b""

    cache_key = (voice, clean_text)
    cached = _TTS_CACHE.get(cache_key)
    if cached is not None:
        _TTS_CACHE.move_to_end(cache_key)
        return cached

    communicate = edge_tts.Communicate(clean_text, voice)
    chunks: list[bytes] = []
    async for event in communicate.stream():
        if event.get("type") == "audio":
            data = event.get("data")
            if isinstance(data, (bytes, bytearray)):
                chunks.append(bytes(data))

    audio = b"".join(chunks)
    if audio:
        _TTS_CACHE[cache_key] = audio
        _TTS_CACHE.move_to_end(cache_key)
        while len(_TTS_CACHE) > _MAX_CACHE_ENTRIES:
            _TTS_CACHE.popitem(last=False)
    return audio


async def prewarm_common_phrases() -> None:
    """Best-effort async pre-warm of initial greetings so first voice clicks are near-instant."""
    for lang, phrase in _PREWARM_SAMPLES:
        try:
            await asyncio.wait_for(synthesize_speech_mp3(phrase, lang), timeout=6.0)
        except asyncio.CancelledError:
            raise
        except Exception:
            # Never block startup or crash in offline / CI environments
            continue
