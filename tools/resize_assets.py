"""Action Description: Skapa ett Pillow-baserat verktyg som skalar om alla PNG-bakgrunder i assets/backgrounds till exakt 284x160 med Image.NEAREST och hoppar over filer som inte ar giltiga bilder."""

from __future__ import annotations

import argparse
from pathlib import Path
import shutil

from PIL import Image, UnidentifiedImageError


TARGET_SIZE = (284, 160)
DEFAULT_DIRECTORY = Path("assets/backgrounds")
BACKUP_MARKER = ".backup"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Skala om PNG-bakgrunder till 284x160 med nearest-neighbor for krispig 8-bitarsestetik."
    )
    parser.add_argument(
        "directory",
        nargs="?",
        type=Path,
        default=DEFAULT_DIRECTORY,
        help="Mappen som ska skannas. Standard: assets/backgrounds",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Visa vilka filer som skulle andras utan att skriva till disk.",
    )
    parser.add_argument(
        "--no-backup",
        action="store_true",
        help="Skapa inte .backup.png innan originalet skrivs over.",
    )
    return parser.parse_args()


def iter_png_files(directory: Path) -> list[Path]:
    return sorted(
        path
        for path in directory.rglob("*.png")
        if path.is_file() and BACKUP_MARKER not in path.stem
    )


def backup_image(path: Path) -> None:
    backup_path = path.with_name(f"{path.stem}.backup{path.suffix}")
    if backup_path.exists():
        return
    shutil.copy2(path, backup_path)


def resize_image(path: Path, dry_run: bool, create_backup: bool) -> str:
    try:
        with Image.open(path) as image:
            if image.size == TARGET_SIZE:
                return "redan korrekt storlek"

            if dry_run:
                return "skulle uppdateras"

            if create_backup:
                backup_image(path)

            resized = image.resize(TARGET_SIZE, Image.NEAREST)
            resized.save(path, format="PNG")
            return "uppdaterad"
    except UnidentifiedImageError:
        return "hoppad over: ogiltig bildfil"
    except OSError as error:
        return f"hoppad over: {error}"


def main() -> int:
    args = parse_args()
    directory = args.directory

    if not directory.exists():
        print(f"Hittade inte mappen: {directory}")
        return 1

    png_files = iter_png_files(directory)
    if not png_files:
        print(f"Inga PNG-filer hittades under {directory}")
        return 0

    create_backup = not args.no_backup
    changed_files = 0

    for path in png_files:
        result = resize_image(path, dry_run=args.dry_run, create_backup=create_backup)
        print(f"{result}: {path}")
        if result in {"uppdaterad", "skulle uppdateras"}:
            changed_files += 1

    if args.dry_run:
        print(f"Dry run klart. {changed_files} av {len(png_files)} PNG-filer skulle skalas om till {TARGET_SIZE[0]}x{TARGET_SIZE[1]}.")
    else:
        print(f"Klart. {changed_files} av {len(png_files)} PNG-filer ar nu {TARGET_SIZE[0]}x{TARGET_SIZE[1]}.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())