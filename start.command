#!/bin/bash
# ===============================================
#  ChankArts Guitar — local launcher (macOS/Linux)
#  Double-click this file to start the app.
# ===============================================
cd "$(dirname "$0")"
PORT=8173

echo ""
echo "  ==============================================="
echo "     CHANKARTS GUITAR — starting local server"
echo "  ==============================================="
echo ""

if command -v python3 >/dev/null 2>&1; then
  ( sleep 1.2 && open "http://localhost:$PORT" ) &
  echo "  Serving at http://localhost:$PORT"
  echo "  Press Ctrl+C to stop."
  echo ""
  python3 -m http.server "$PORT"
elif command -v python >/dev/null 2>&1; then
  ( sleep 1.2 && open "http://localhost:$PORT" ) &
  python -m SimpleHTTPServer "$PORT"
else
  echo "  Python not found. Just open index.html in Chrome."
  read -n 1 -s -r -p "  Press any key to exit..."
fi
