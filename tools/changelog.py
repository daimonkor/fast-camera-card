#!/usr/bin/env python3
"""CHANGELOG.md of Fast Camera Card: a draft from commits -> the release notes a user reads.

  python3 tools/changelog.py show              # what would go into the draft (writes nothing)
  python3 tools/changelog.py draft             # "## Unreleased" section from commits since the last release
  python3 tools/changelog.py release 1.34.0    # "Unreleased" -> "## 1.34.0 — date", version set in the card,
                                               #   manifest.json and const.py
  python3 tools/changelog.py notes 1.34.0      # the section body (the GitHub release notes; used by release.yml)

The last release is the commit "release: X.Y.Z" (whoever releases makes it), else the newest tag vX.Y.Z.
Write commit subjects the way a user will read them:
  feat: Auto / HD / SD quality button            -> Added
  fix: A tap no longer snaps to a far event mark -> Fixed
  change: HA encodes only the watched quality    -> Changed   (also perf, remove)
  chore/refactor/docs/test/ci/build/style: …     -> not in the CHANGELOG (technical)
Untyped subjects ("v1.32.0: …") are sorted by their words. Separate several items with ";".
After "release": reread the items as a user (rewrite them plainly, add the one-line summary under the
heading) and commit: git commit -am "release: X.Y.Z". Then main -> release branch publishes it.
"""
from __future__ import annotations

import datetime as dt
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REL = "CHANGELOG.md"
CL = os.path.join(ROOT, REL)
CARD = os.path.join(ROOT, "fast-camera-card.js")
MANIFEST = os.path.join(ROOT, "custom_components/fast_camera/manifest.json")
CONST = os.path.join(ROOT, "custom_components/fast_camera/const.py")
UNRELEASED = "Unreleased"
GROUPS = ("Added", "Fixed", "Changed")
TYPE_GROUP = {"feat": "Added", "add": "Added", "fix": "Fixed", "change": "Changed",
              "perf": "Changed", "remove": "Changed"}
TECH = {"chore", "refactor", "docs", "doc", "test", "tests", "ci", "build", "style", "wip", "release"}
CONV_RE = re.compile(r"^(?P<type>[a-z]+)(?:\((?P<scope>[^)]*)\))?(?P<bang>!)?:\s*(?P<text>.+)$", re.I)
PREFIX_RE = re.compile(r"^v\d+\.\d+(?:\.\d+)?\s*:\s*", re.I)          # old style "v1.32.0: …"
FIX_WORDS = re.compile(r"\b(fix|fixed|don'?t|do not|no longer|never|repair|restore|guard|without)\w*", re.I)
ADD_WORDS = re.compile(r"\b(add|added|new|support|button|option)\w*", re.I)
SECTION_RE = re.compile(r"^## .*$", re.M)
# not user-facing: the changelog itself, tests, tooling
SKIP_PATHS = (f":(exclude){REL}", ":(exclude)tests", ":(exclude)tools", ":(exclude).githooks", ":(exclude).github")


def git(*args: str) -> str:
    return subprocess.run(["git", "-C", ROOT, *args], check=True, capture_output=True, text=True).stdout


def base_ref() -> str | None:
    rel = git("log", "-1", "--format=%H", "-E", "--grep=^release: ").strip()
    tags = [t for t in git("tag", "--list", "v*", "--sort=-v:refname").split() if t]
    cands = [c for c in (rel, tags[0] if tags else "") if c]
    if not cands:
        return None
    if len(cands) == 2:   # the newer of the two
        try:
            git("merge-base", "--is-ancestor", cands[0], cands[1])
            return cands[1]
        except subprocess.CalledProcessError:
            return cands[0]
    return cands[0]


def commits(base: str | None) -> list[tuple[str, str]]:
    rng = f"{base}..HEAD" if base else "HEAD"
    out = git("log", "--reverse", "--no-merges", "--format=%h%x09%s", rng, "--", ".", *SKIP_PATHS)
    return [tuple(line.split("\t", 1)) for line in out.splitlines() if "\t" in line]


def classify(subject: str) -> list[tuple[str, str]]:
    """[(group, item)] from a commit subject; [] = technical. Each ";" part may carry its own type."""
    subject = PREFIX_RE.sub("", re.sub(r"\s*\(#\d+\)\s*$", "", subject))
    items, group = [], None
    for part in (p.strip() for p in subject.split(";")):
        m = CONV_RE.match(part)
        if m and m.group("type").lower() in TECH:
            group = "skip"
            continue
        if m and m.group("type").lower() in TYPE_GROUP:
            group, part = TYPE_GROUP[m.group("type").lower()], m.group("text").strip()
        if part and group != "skip":
            g = group or ("Fixed" if FIX_WORDS.search(part) else "Added" if ADD_WORDS.search(part) else "Changed")
            items.append((g, part))
    return items


def tidy(text: str) -> str:
    text = re.sub(r"\s*\(([0-9a-f]{7,12})\)\s*$", "", text.strip())   # commit hash from the draft
    text = re.sub(r"\s+", " ", text)
    if text and text[0].islower():
        text = text[0].upper() + text[1:]
    return text if text.endswith((".", "!", "?", "…")) else text + "."


def render_section(heading: str, groups: dict[str, list[str]], summary: str = "") -> str:
    out = [f"## {heading}", ""]
    if summary:
        out += [summary, ""]
    for g in GROUPS:
        if groups.get(g):
            out += [f"### {g}", *[f"- {x}" for x in groups[g]], ""]
    return "\n".join(out).rstrip() + "\n"


def split(text: str) -> tuple[str, list[str]]:
    heads = list(SECTION_RE.finditer(text))
    if not heads:
        return text.rstrip() + "\n\n", []
    head = text[:heads[0].start()]
    secs = [text[m.start():(heads[i + 1].start() if i + 1 < len(heads) else len(text))].strip() + "\n"
            for i, m in enumerate(heads)]
    return head, secs


def parse(section: str) -> tuple[str, dict[str, list[str]]]:
    """(summary, groups) of one section."""
    groups: dict[str, list[str]] = {}
    summary: list[str] = []
    cur = None
    for line in section.splitlines()[1:]:
        if line.startswith("### "):
            cur = line[4:].strip()
            groups.setdefault(cur, [])
        elif line.lstrip().startswith("- ") and cur:
            groups[cur].append(line.lstrip()[2:].strip())
        elif line.startswith("  ") and cur and groups[cur]:
            groups[cur][-1] += " " + line.strip()
        elif line.strip() and cur is None:
            summary.append(line.strip())
    return " ".join(summary), groups


def read() -> str:
    return open(CL, encoding="utf-8").read()


def write(text: str) -> None:
    with open(CL, "w", encoding="utf-8") as f:
        f.write(text)


def draft(dry: bool = False) -> None:
    base = base_ref()
    text = read()
    head, secs = split(text)
    released = {tidy(x).lower() for s in secs if not s.startswith(f"## {UNRELEASED}")
                for items in parse(s)[1].values() for x in items}
    old = next((s for s in secs if s.startswith(f"## {UNRELEASED}")), "")
    summary, kept = parse(old) if old else ("", {})
    groups: dict[str, list[str]] = {g: list(kept.get(g, [])) for g in GROUPS}
    seen = released | {tidy(x).lower() for v in groups.values() for x in v}
    for sha, subj in commits(base):
        for g, item in classify(subj):
            key = tidy(item).lower()
            if key not in seen:
                seen.add(key)
                groups[g].append(f"{item} ({sha})")
    n = sum(len(v) for v in groups.values())
    print(f"base: {base or '(start of history)'} · items: {n}")
    sec = render_section(UNRELEASED, groups, summary)
    if dry:
        print(sec if n else "(nothing to add)")
        return
    secs = [s for s in secs if not s.startswith(f"## {UNRELEASED}")]
    if n:
        secs.insert(0, sec)
    new = head + "\n".join(secs)
    if new != text:
        write(new)
        print(f"draft -> {REL}")


def set_version(v: str) -> None:
    for path, pat, rep in ((CARD, r"(FCC_VERSION = ')[^']+(')", rf"\g<1>{v}\g<2>"),
                           (CONST, r'(VERSION = ")[^"]+(")', rf"\g<1>{v}\g<2>")):
        s = open(path, encoding="utf-8").read()
        open(path, "w", encoding="utf-8").write(re.sub(pat, rep, s, count=1))
    s = open(MANIFEST, encoding="utf-8").read()
    open(MANIFEST, "w", encoding="utf-8").write(re.sub(r'("version":\s*")[^"]+(")', rf"\g<1>{v}\g<2>", s, count=1))
    print(f"  version -> {v}: card, manifest.json, const.py")


def release(v: str, date: str | None = None) -> None:
    if not re.fullmatch(r"\d+\.\d+\.\d+", v):
        sys.exit("version like 1.34.0")
    draft()
    head, secs = split(read())
    if any(re.match(rf"## v?{re.escape(v)}\b", s) for s in secs):
        sys.exit(f"{v} is already in {REL}")
    if not secs or not secs[0].startswith(f"## {UNRELEASED}"):
        sys.exit("no 'Unreleased' section: no user-facing commits since the last release")
    summary, groups = parse(secs[0])
    clean: dict[str, list[str]] = {}
    seen = set()
    for g in GROUPS:
        for item in groups.get(g, []):
            t = tidy(item)
            if t.lower() not in seen:
                seen.add(t.lower())
                clean.setdefault(g, []).append(t)
    secs[0] = render_section(f"{v} — {date or dt.date.today().strftime('%d.%m.%Y')}", clean,
                             summary or "TODO: one plain sentence about this release.")
    write(head + "\n".join(secs))
    set_version(v)
    print(f"release {v} -> {REL}\nNext: reread the items as a user, write the summary line, then\n"
          f"  git commit -am \"release: {v}\"")


def notes(v: str) -> str:
    """Section body for the GitHub release; exits non-zero when missing or unfinished."""
    for s in split(read())[1]:
        if re.match(rf"## v?{re.escape(v)}\b", s):
            body = s.split("\n", 1)[1].strip() if "\n" in s else ""
            if not body or "TODO" in body:
                sys.exit(f"{REL}: the {v} section is empty or has a TODO")
            return body + "\n"
    sys.exit(f"{REL}: no section for {v} (python3 tools/changelog.py release {v})")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "show"
    if cmd == "draft":
        draft()
    elif cmd == "show":
        draft(dry=True)
    elif cmd == "release" and len(sys.argv) > 2:
        release(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
    elif cmd == "notes" and len(sys.argv) > 2:
        sys.stdout.write(notes(sys.argv[2]))
    else:
        sys.exit(__doc__)
