#!/usr/bin/env bash
# Link the program for Apple silicon from what the workflow fork-objects.yml made on Linux. Takes seconds and little memory.
# Usage: packaging/ci/link-macos.sh OBJECTS_DIR OUT
set -euo pipefail
dir=${1:?folder with MANIFEST.txt and *.o}; out=${2:?program to write}
grep -q '^target: aarch64-apple-darwin' "$dir/MANIFEST.txt" || { echo "not made for aarch64-apple-darwin: $dir" >&2; exit 2; }
work=$(mktemp -d "${TMPDIR:-/tmp}/blood-link.XXXXXX")
trap 'rm -rf "$work"' EXIT
# Sources in C need the headers of the system, so they are compiled here.
flags="-O3 --target=arm64-apple-macosx15.0"
while IFS= read -r line; do
  case "$line" in
    'native-cflags: '*) flags=${line#native-cflags: };;
    'native-src: '*) src=${line#native-src: }; src=${src%% *}; clang -c $flags "$dir/$src" -o "$work/native-${src##*/}.o";;
  esac
done < "$dir/MANIFEST.txt"
find "$dir" "$work" -name '*.o' > "$work/objects"
clang --target=arm64-apple-macosx15.0 -O3 -Wl,-dead_strip -Wl,-filelist,"$work/objects" -o "$out"
codesign --force --sign - --identifier dev.context.blood-browser "$out"
