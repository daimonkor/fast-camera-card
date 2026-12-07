#!/bin/sh
# Turn on the repository hooks (.githooks): CHANGELOG draft after a commit, commit type check.
cd "$(dirname "$0")/.." && git config core.hooksPath .githooks && chmod +x .githooks/* tools/*.py && echo "hooks: .githooks on"
