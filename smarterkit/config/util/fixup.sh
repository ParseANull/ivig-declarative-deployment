#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We apply a version-specific patch only when the expected patch file is
# executable, allowing one image to start safely when no patch is required.
# Example: fixup.sh /work/util/11.0.3.0-tweaks.patch
[[ -x $1 ]] && "$1" || echo "HOT PATCHING: skipped, no patch for this version"
