#!/bin/sh
# Journey of Light (Mac): double-click to check the texts and rebuild dist/
cd "$(dirname "$0")" && sh ./rebuild.sh
echo; read -p "Press Enter to close." _
