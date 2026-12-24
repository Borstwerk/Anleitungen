#!/bin/sh
# Verpackt three.js als klassisches Skript (window.THREE).
# Grund: Browser laden ES-Module nicht von file://, die Seiten sollen aber per Doppelklick laufen.
# Aufruf: sh build-three.sh <Ordner mit three.core.js und three.module.js>
set -eu
source_dir=$1
target=$(dirname "$0")/three.classic.js

# "export { a, b as c };" → "return { a, c: b };"
as_return() { sed -E '/^export \{.*\};?$/{s/^export/return/;s/([A-Za-z0-9_$]+) as ([A-Za-z0-9_$]+)/\2: \1/g;}'; }

{
  echo '/* Erzeugt mit build-three.sh aus three.js (MIT, siehe three.LICENSE). Nicht von Hand ändern. */'
  echo 'window.THREE = (() => {'
  echo 'const core = (() => {'
  as_return < "$source_dir/three.core.js"
  echo '})();'
  echo 'const renderer = (() => {'
  sed -E -e "/^import \{.*\} from '.\/three.core.js';?$/{s/^import/const/;s/([A-Za-z0-9_$]+) as ([A-Za-z0-9_$]+)/\1: \2/g;s/ from .*/ = core;/;}" \
         -e "/^export \{.*\} from '.\/three.core.js';?$/d" "$source_dir/three.module.js" | as_return
  echo '})();'
  echo 'return { ...core, ...renderer };'
  echo '})();'
} > "$target"
