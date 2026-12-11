#!/usr/bin/env python3
"""Basic CSV quality checks for survey exports. Uses only the Python standard library."""

import csv
import sys
from pathlib import Path


def inspect_csv(path: Path) -> int:
    with path.open("r", encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if not reader.fieldnames:
            print("ERROR: CSV has no header row.")
            return 1

        headers = reader.fieldnames
        duplicates = sorted({name for name in headers if headers.count(name) > 1})
        if duplicates:
            print(f"WARNING: Duplicate column names: {', '.join(duplicates)}")

        rows = list(reader)
        print(f"Rows: {len(rows)}")
        print(f"Columns: {len(headers)}")

        for header in headers:
            blank_count = sum(
                1 for row in rows
                if row.get(header) is None or not str(row.get(header, "")).strip()
            )
            if blank_count:
                print(f"Blank values in '{header}': {blank_count}")

        return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python csv_quality_check.py path/to/export.csv")
        raise SystemExit(2)
    raise SystemExit(inspect_csv(Path(sys.argv[1])))
