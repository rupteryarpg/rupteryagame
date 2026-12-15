#!/usr/bin/env python3
"""Import the owner's private VFX archive into this project, without publishing it."""
import shutil
import sys
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

if len(sys.argv) != 2:
    raise SystemExit("Usage: python import-assets.py PATH_TO_Rupterya-VFX-Effects.zip")
root = Path(__file__).resolve().parent
prefix = PurePosixPath("src/web/assets/VFX Effects")
count = 0
with ZipFile(Path(sys.argv[1])) as z:
    for item in z.infolist():
        if item.is_dir():
            continue
        p = PurePosixPath(item.filename)
        if p.is_absolute() or ".." in p.parts or "\\" in item.filename:
            raise ValueError("Unsafe zip path")
        try:
            rel = p.relative_to(prefix)
        except ValueError:
            continue
        if not rel.parts or (rel.parts[0] != "originals" and rel.as_posix() != "manifest.json"):
            continue
        dest = root.joinpath(*rel.parts)
        if not dest.resolve().is_relative_to(root):
            raise ValueError("Unsafe destination")
        dest.parent.mkdir(parents=True, exist_ok=True)
        with z.open(item) as src, dest.open("wb") as out:
            shutil.copyfileobj(src, out)
        count += 1
if count != 483:
    raise SystemExit(f"Expected 482 original assets + manifest, found {count}. Check the archive.")
print(f"Imported {count} files into {root}")
