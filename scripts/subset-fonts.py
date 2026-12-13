import argparse
import os
from collections import Counter
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

HANGUL_START = 0xAC00
HANGUL_END = 0xD7A3
CHUNK_SIZE = 256
COMMON_RANGES = (
    (0x0020, 0x007E),
    (0x00A0, 0x00FF),
    (0x1100, 0x11FF),
    (0x2000, 0x206F),
    (0x20A0, 0x20BF),
    (0x2190, 0x21FF),
    (0x3000, 0x303F),
    (0x3130, 0x318F),
    (0xFF01, 0xFF60),
)
FACES = (
    ("NanumSquareRoundR.ttf", "NanumSquareRound", 400, "nanum-square-round-regular", None),
    ("NanumSquareRoundB.ttf", "NanumSquareRound", 700, "nanum-square-round-bold", None),
    ("NanumMyeongjo.ttf", "AitiMyeongjo", 400, "aiti-myeongjo-regular", ("AitiMyeongjo", "Regular")),
    ("NanumMyeongjoBold.ttf", "AitiMyeongjo", 700, "aiti-myeongjo-bold", ("AitiMyeongjo", "Bold")),
)
RENAMED_NAME_IDS = (1, 2, 4, 6, 16, 17)
KEPT_NAME_IDS = [0, 1, 2, 4, 6, 13, 14, 16, 17]
TEXT_SUFFIXES = {".ts", ".tsx", ".md", ".css", ".html", ".json", ".txt"}
SKIPPED_DIRS = {"node_modules", "dist", ".git", "public"}


def corpus_frequencies(root):
    frequencies = Counter()
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [name for name in dirnames if name not in SKIPPED_DIRS]
        for filename in filenames:
            if Path(filename).suffix not in TEXT_SUFFIXES:
                continue
            text = Path(dirpath, filename).read_text(encoding="utf-8", errors="ignore")
            for character in text:
                code = ord(character)
                if HANGUL_START <= code <= HANGUL_END:
                    frequencies[code] += 1
    return frequencies


def ranked_syllables(frequencies):
    codes = list(range(HANGUL_START, HANGUL_END + 1))
    ranked = sorted(codes, key=lambda code: (-frequencies.get(code, 0), code))
    assert len(ranked) == HANGUL_END - HANGUL_START + 1
    assert len(set(ranked)) == len(ranked)
    return ranked


def coalesce(codepoints):
    ordered = sorted(codepoints)
    ranges = []
    start = ordered[0]
    end = ordered[0]
    for code in ordered[1:]:
        if code == end + 1:
            end = code
            continue
        ranges.append((start, end))
        start = code
        end = code
    ranges.append((start, end))
    return tuple(ranges)


def hangul_chunks(ranked):
    chunks = []
    for index in range(0, len(ranked), CHUNK_SIZE):
        codes = ranked[index : index + CHUNK_SIZE]
        chunks.append((len(chunks), codes, coalesce(codes)))
    return chunks


def rename(font, family, subfamily):
    name = font["name"]
    name.names = [record for record in name.names if record.nameID not in RENAMED_NAME_IDS]
    values = {
        1: family,
        2: subfamily,
        4: family + " " + subfamily,
        6: family + "-" + subfamily,
        16: family,
        17: subfamily,
    }
    for name_id, value in values.items():
        name.setName(value, name_id, 3, 1, 0x409)
        name.setName(value, name_id, 1, 0, 0)


def subset_font(source, codepoints, rename_to):
    font = TTFont(source)
    options = subset.Options(
        flavor="woff2",
        hinting=False,
        notdef_outline=False,
        recalc_timestamp=False,
        ignore_missing_unicodes=True,
        name_IDs=KEPT_NAME_IDS,
    )
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)
    if rename_to is not None:
        rename(font, rename_to[0], rename_to[1])
    return font


def range_codepoints(ranges):
    codepoints = []
    for start, end in ranges:
        codepoints.extend(range(start, end + 1))
    return codepoints


def unicode_range(ranges):
    parts = []
    for start, end in ranges:
        if start == end:
            parts.append("U+%04X" % start)
        else:
            parts.append("U+%04X-%04X" % (start, end))
    return ", ".join(parts)


def font_face_rule(family, weight, file_name, ranges):
    return (
        "@font-face{font-family:'"
        + family
        + "';font-style:normal;font-weight:"
        + str(weight)
        + ";font-display:swap;src:url('/fonts/"
        + file_name
        + "') format('woff2');unicode-range:"
        + unicode_range(ranges)
        + ";}"
    )


def build_face(source_dir, fonts_dir, ranked, source_name, family, weight, stem, rename_to):
    rules = []
    total_bytes = 0
    groups = [("common", range_codepoints(COMMON_RANGES), COMMON_RANGES)]
    for index, codes, ranges in hangul_chunks(ranked):
        groups.append(("%03d" % index, codes, ranges))
    for suffix, codepoints, ranges in groups:
        file_name = stem + "-" + suffix + ".woff2"
        font = subset_font(source_dir / source_name, codepoints, rename_to)
        font.save(fonts_dir / file_name)
        total_bytes += (fonts_dir / file_name).stat().st_size
        rules.append(font_face_rule(family, weight, file_name, ranges))
    print(stem, len(groups), total_bytes)
    return rules, total_bytes


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-dir", default="/usr/share/fonts/truetype/nanum")
    parser.add_argument("--fonts-dir", default="public/fonts")
    parser.add_argument("--css-path", default="src/ui/font-faces.css")
    parser.add_argument("--repo-root", default=str(Path(__file__).resolve().parent.parent))
    args = parser.parse_args()
    source_dir = Path(args.source_dir)
    fonts_dir = Path(args.fonts_dir)
    fonts_dir.mkdir(parents=True, exist_ok=True)
    for stale in fonts_dir.glob("*.woff2"):
        stale.unlink()
    ranked = ranked_syllables(corpus_frequencies(Path(args.repo_root)))
    print("ranked syllables", len(ranked))
    rules = []
    total_bytes = 0
    for face in FACES:
        face_rules, face_bytes = build_face(source_dir, fonts_dir, ranked, *face)
        rules.extend(face_rules)
        total_bytes += face_bytes
    css_path = Path(args.css_path)
    css_path.parent.mkdir(parents=True, exist_ok=True)
    css_path.write_text("\n".join(rules) + "\n", encoding="utf-8")
    print("files", len(rules), "bytes", total_bytes)


if __name__ == "__main__":
    main()
