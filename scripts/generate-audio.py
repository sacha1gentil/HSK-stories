#!/usr/bin/env python3
"""
Génère les fichiers MP3 et les horodatages mot-à-mot (word_timings)
pour les histoires HSK 2 à l'aide d'edge-tts (voix neurale Microsoft).

Usage:
  python scripts/generate-audio.py
  python scripts/generate-audio.py --story 1 --force
  python scripts/generate-audio.py --voice zh-CN-YunxiNeural --rate -10%
"""

import argparse
import asyncio
import json
import os
import socket
import sys
import unicodedata
from pathlib import Path

import aiohttp
import edge_tts

DEFAULT_VOICE = "zh-CN-XiaoxiaoNeural"
DEFAULT_RATE = "-10%"


def is_spoken_char(ch: str) -> bool:
    """Retourne True pour les caractères prononcés (sinogrammes, lettres, chiffres)."""
    if not ch or ch.isspace():
        return False
    cat = unicodedata.category(ch)
    # Exclure ponctuation (P*), symboles (S*), séparateurs (Z*), contrôle (C*)
    return cat[0] not in ("P", "S", "Z", "C")


def mp3_duration_seconds(data: bytes) -> float:
    """Calcule la durée exacte d'un flux MP3 en parcourant les en-têtes de trames MPEG."""
    bitrates_v1_l3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
    bitrates_v2_l3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
    samplerates = {
        3: [44100, 48000, 32000],  # MPEG 1
        2: [22050, 24000, 16000],  # MPEG 2
        0: [11025, 12000, 8000],   # MPEG 2.5
    }

    pos = 0
    n = len(data)
    # Ignorer éventuel tag ID3v2
    if n >= 10 and data[:3] == b"ID3":
        size = (
            ((data[6] & 0x7F) << 21)
            | ((data[7] & 0x7F) << 14)
            | ((data[8] & 0x7F) << 7)
            | (data[9] & 0x7F)
        )
        pos = 10 + size

    total_sec = 0.0
    while pos + 4 <= n:
        if data[pos] == 0xFF and (data[pos + 1] & 0xE0) == 0xE0:
            b1 = data[pos + 1]
            b2 = data[pos + 2]
            ver_id = (b1 >> 3) & 0x03
            layer = (b1 >> 1) & 0x03
            br_idx = (b2 >> 4) & 0x0F
            sr_idx = (b2 >> 2) & 0x03
            padding = (b2 >> 1) & 0x01

            if ver_id != 1 and layer == 1 and 0 < br_idx < 15 and sr_idx < 3:
                sr = samplerates[ver_id][sr_idx]
                if ver_id == 3:
                    br = bitrates_v1_l3[br_idx] * 1000
                    samples_per_frame = 1152
                    frame_len = (144 * br) // sr + padding
                else:
                    br = bitrates_v2_l3[br_idx] * 1000
                    samples_per_frame = 576
                    frame_len = (72 * br) // sr + padding

                if frame_len > 0 and pos + frame_len <= n:
                    total_sec += samples_per_frame / sr
                    pos += frame_len
                    continue
        pos += 1
    return total_sec


def align_boundaries_to_words(words: list, boundaries: list) -> list:
    """Aligne séquentiellement les WordBoundary sur l'index des tokens `words`."""
    # Construire la séquence des caractères parlés avec leur index de token d'origine
    story_chars = []
    spoken_tok_indices = []
    seen_tok = set()
    for idx, item in enumerate(words):
        w_text = str(item.get("word", ""))
        has_spoken = False
        for ch in w_text:
            if is_spoken_char(ch):
                story_chars.append((ch, idx))
                has_spoken = True
        if has_spoken and idx not in seen_tok:
            seen_tok.add(idx)
            spoken_tok_indices.append(idx)

    if not story_chars or not boundaries:
        return []

    tok_ranges = {}
    cursor = 0
    n_story = len(story_chars)

    for ev in boundaries:
        b_text = "".join(ch for ch in str(ev.get("text", "")) if is_spoken_char(ch))
        if not b_text:
            continue

        start_s = ev["offset"] / 1e7
        end_s = (ev["offset"] + ev["duration"]) / 1e7
        if end_s < start_s:
            end_s = start_s

        # Recherche exacte à partir du curseur, avec rattrapage local si besoin
        match_pos = None
        if cursor + len(b_text) <= n_story:
            if "".join(story_chars[k][0] for k in range(cursor, cursor + len(b_text))) == b_text:
                match_pos = cursor

        if match_pos is None:
            limit = min(n_story - len(b_text) + 1, cursor + 24)
            for probe in range(max(0, cursor - 2), max(0, limit)):
                if "".join(story_chars[k][0] for k in range(probe, probe + len(b_text))) == b_text:
                    match_pos = probe
                    break

        if match_pos is not None:
            m = len(b_text)
            dur = end_s - start_s
            for j in range(m):
                tok_idx = story_chars[match_pos + j][1]
                c_start = start_s + (j / m) * dur
                c_end = start_s + ((j + 1) / m) * dur
                if tok_idx not in tok_ranges:
                    tok_ranges[tok_idx] = [c_start, c_end]
                else:
                    tok_ranges[tok_idx][0] = min(tok_ranges[tok_idx][0], c_start)
                    tok_ranges[tok_idx][1] = max(tok_ranges[tok_idx][1], c_end)
            cursor = match_pos + m
        elif cursor < n_story:
            # Secours si un chiffre/caractère a été normalisé différemment par le TTS
            tok_idx = story_chars[cursor][1]
            if tok_idx not in tok_ranges:
                tok_ranges[tok_idx] = [start_s, end_s]
            else:
                tok_ranges[tok_idx][1] = max(tok_ranges[tok_idx][1], end_s)
            while cursor < n_story and story_chars[cursor][1] == tok_idx:
                cursor += 1

    # Compléter d'éventuels tokens parlés manqués par interpolation entre voisins
    for pos_i, tok_idx in enumerate(spoken_tok_indices):
        if tok_idx in tok_ranges:
            continue
        prev_end = 0.0
        for p in range(pos_i - 1, -1, -1):
            pt = spoken_tok_indices[p]
            if pt in tok_ranges:
                prev_end = tok_ranges[pt][1]
                break
        next_start = prev_end + 0.25
        for n in range(pos_i + 1, len(spoken_tok_indices)):
            nt = spoken_tok_indices[n]
            if nt in tok_ranges:
                next_start = tok_ranges[nt][0]
                break
        mid = max(prev_end, next_start)
        tok_ranges[tok_idx] = [prev_end, mid]

    timings = []
    for tok_idx in sorted(tok_ranges.keys()):
        s, e = tok_ranges[tok_idx]
        timings.append([tok_idx, round(s, 3), round(max(s + 0.02, e), 3)])
    return timings


async def synthesize_story(
    story_path: Path,
    audio_dir: Path,
    project_root: Path,
    voice: str,
    rate: str,
    force: bool,
) -> dict:
    with story_path.open("r", encoding="utf-8") as f:
        story = json.load(f)

    story_id = int(story["id"])
    rel_audio = f"audio/story_{story_id:02d}.mp3"
    mp3_path = project_root / rel_audio

    existing_audio = story.get("audio")
    if (
        not force
        and mp3_path.exists()
        and mp3_path.stat().st_size > 10000
        and isinstance(existing_audio, dict)
        and existing_audio.get("voice") == voice
        and existing_audio.get("rate") == rate
        and len(existing_audio.get("word_timings", [])) > 0
    ):
        return {
            "id": story_id,
            "skipped": True,
            "file": rel_audio,
            "duration_sec": existing_audio.get("duration_sec", 0),
            "timings_count": len(existing_audio.get("word_timings", [])),
        }

    words = story.get("words", [])
    text = "".join(str(w.get("word", "")) for w in words)

    connector = aiohttp.TCPConnector(family=socket.AF_INET)
    communicate = edge_tts.Communicate(
        text,
        voice,
        rate=rate,
        boundary="WordBoundary",
        connector=connector,
    )

    audio_chunks = []
    boundaries = []
    async for chunk in communicate.stream():
        ctype = chunk.get("type")
        if ctype == "audio":
            audio_chunks.append(chunk["data"])
        elif ctype in ("WordBoundary", "SentenceBoundary"):
            boundaries.append(chunk)

    mp3_bytes = b"".join(audio_chunks)
    if len(mp3_bytes) < 1000:
        raise RuntimeError(f"Audio trop court pour story_{story_id:02d} ({len(mp3_bytes)} octets)")
    if not boundaries:
        raise RuntimeError(f"Aucun événement WordBoundary reçu pour story_{story_id:02d}")

    audio_dir.mkdir(parents=True, exist_ok=True)
    mp3_path.write_bytes(mp3_bytes)

    word_timings = align_boundaries_to_words(words, boundaries)
    duration_sec = mp3_duration_seconds(mp3_bytes)
    if duration_sec <= 0 and word_timings:
        duration_sec = word_timings[-1][2] + 0.3

    story["audio"] = {
        "file": rel_audio,
        "voice": voice,
        "rate": rate,
        "duration_sec": round(duration_sec, 2),
        "word_timings": word_timings,
    }

    with story_path.open("w", encoding="utf-8", newline="\n") as f:
        json.dump(story, f, ensure_ascii=False, indent=2)
        f.write("\n")

    spoken_total = sum(
        1 for w in words if any(is_spoken_char(ch) for ch in str(w.get("word", "")))
    )
    return {
        "id": story_id,
        "skipped": False,
        "file": rel_audio,
        "size_kb": round(len(mp3_bytes) / 1024, 1),
        "duration_sec": round(duration_sec, 2),
        "boundaries": len(boundaries),
        "timings_count": len(word_timings),
        "spoken_tokens": spoken_total,
    }


async def async_main(args: argparse.Namespace) -> int:
    script_dir = Path(__file__).resolve().parent
    project_root = script_dir.parent
    stories_dir = project_root / "stories"
    audio_dir = project_root / "audio"

    files = sorted(
        p for p in stories_dir.glob("*.json") if not p.name.startswith("_")
    )
    if args.story is not None:
        target_name = f"story_{args.story:02d}.json"
        files = [p for p in files if p.name == target_name or p.stem == str(args.story)]

    if not files:
        print("Aucun fichier d'histoire trouvé.", file=sys.stderr)
        return 1

    for path in files:
        info = await synthesize_story(
            path,
            audio_dir,
            project_root,
            voice=args.voice,
            rate=args.rate,
            force=args.force,
        )
        if info.get("skipped"):
            print(
                f"[SKIP] story_{info['id']:02d} -> {info['file']} "
                f"({info['duration_sec']}s, {info['timings_count']} mots)"
            )
        else:
            print(
                f"[OK]   story_{info['id']:02d} -> {info['file']} "
                f"({info['size_kb']} KB, {info['duration_sec']}s, "
                f"timings={info['timings_count']}/{info['spoken_tokens']}, "
                f"boundaries={info['boundaries']})"
            )
    return 0


def main() -> int:
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

    parser = argparse.ArgumentParser(
        description="Génère les audios MP3 et timings mot-à-mot des histoires HSK 2."
    )
    parser.add_argument("--story", type=int, help="ID d'une seule histoire (ex: 1)")
    parser.add_argument("--voice", default=DEFAULT_VOICE, help=f"Voix edge-tts (défaut: {DEFAULT_VOICE})")
    parser.add_argument("--rate", default=DEFAULT_RATE, help=f"Vitesse edge-tts (défaut: {DEFAULT_RATE})")
    parser.add_argument("--force", action="store_true", help="Régénérer même si le fichier audio existe déjà")
    args = parser.parse_args()

    return asyncio.run(async_main(args))


if __name__ == "__main__":
    raise SystemExit(main())
