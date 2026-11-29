#!/bin/bash
# usage: mkdoc.sh NN  -> builds worksheet.docx + pdf for topic NN and page images in /tmp/ws_NN
set -e
cd /home/claude/toshba-build
node ws.js $1
D=/home/claude/nisan1234-afk.github.io/toshba/$1
cd $D && zip -d worksheet.docx '*/' >/dev/null 2>&1 || true
soffice --headless --convert-to pdf worksheet.docx >/dev/null 2>&1
rm -rf /tmp/ws_$1 && mkdir -p /tmp/ws_$1 && pdftoppm -jpeg -r 60 worksheet.pdf /tmp/ws_$1/p
pdfinfo worksheet.pdf | grep Pages
