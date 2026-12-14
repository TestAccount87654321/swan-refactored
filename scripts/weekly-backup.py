#!/usr/bin/env python3
"""Weekly backup of the Swan BOM database (all four tables, including
the job sheets the app's own backup omits). Run by a cron every 7 days;
also safe to run by hand.

The backup is written to the user's files area
(~/workspace/your_files/) so it can be sent to her phone, and only the
single newest backup is kept there — older ones are deleted, so no
archive is stored. The cron sends the new file to her in chat. Prints
a one-line summary with the file path and row counts. Exit 0 on
success, 1 on failure.
"""
import json
import os
import subprocess
import sys
import tempfile
from datetime import date

PROJECT_REF = "gbztkfkcuolssmhwfzxu"
APPLY_SQL = os.path.expanduser(
    "~/workspace/custom-connectors/custom.supabase/bin/apply_sql.py"
)
OUT_DIR = os.path.expanduser("~/workspace/your_files")

EXPORT_SQL = """
SELECT json_build_object(
  'exported_on', now(),
  'items', (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM items) t),
  'bom_lines', (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM bom_lines) t),
  'job_steps', (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM job_steps) t),
  'job_step_lines', (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM job_step_lines) t)
) AS backup;
"""


def main() -> int:
    os.makedirs(OUT_DIR, exist_ok=True)
    sql_path = os.path.join(tempfile.gettempdir(), ".swan-bom-export.sql")
    with open(sql_path, "w", encoding="utf-8") as f:
        f.write(EXPORT_SQL)
    try:
        result = subprocess.run(
            ["python3", APPLY_SQL, PROJECT_REF, sql_path],
            capture_output=True,
            text=True,
            timeout=120,
        )
    finally:
        try:
            os.remove(sql_path)
        except OSError:
            pass
    if result.returncode != 0:
        print(f"Backup failed: apply_sql exited {result.returncode}: "
              f"{result.stderr.strip()[:500]}", file=sys.stderr)
        return 1
    try:
        rows = json.loads(result.stdout)
        backup = rows[0]["backup"]
    except (ValueError, KeyError, IndexError, TypeError) as e:
        print(f"Backup failed: could not parse export ({e}): "
              f"{result.stdout[:300]}", file=sys.stderr)
        return 1
    today = date.today().isoformat()
    path = os.path.join(OUT_DIR, f"swan-bom-backup-{today}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(backup, f, indent=2)
    # Keep only the newest backup here; delete older ones.
    files = sorted(
        fn for fn in os.listdir(OUT_DIR)
        if fn.startswith("swan-bom-backup-") and fn.endswith(".json")
    )
    for fn in files[:-1]:
        try:
            os.remove(os.path.join(OUT_DIR, fn))
        except OSError:
            pass
    counts = {k: len(v) for k, v in backup.items() if isinstance(v, list)}
    print(f"Backup saved: {path} "
          f"({counts.get('items', 0)} items, "
          f"{counts.get('bom_lines', 0)} formula lines, "
          f"{counts.get('job_steps', 0)} job steps, "
          f"{counts.get('job_step_lines', 0)} job sheet lines)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
