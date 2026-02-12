#!/usr/bin/env sh
DIR=$(mktemp -d)
trap 'rm -rf "$DIR"' EXIT
mkdir -p "$DIR/extension"
cp common.js extension.js package.json "$DIR/extension/"
( cd "$DIR" && zip sort89.vsix extension/* )
cp "$DIR/sort89.vsix" .