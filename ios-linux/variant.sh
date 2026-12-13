# Appvärdena för bygget i WSL (kopia av mobilfabriken/ios-linux, 2026-12-13). Bara en variant: cst.
#   . ios-linux/variant.sh [cst]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect. NAMN = CFBundleDisplayName (namnet under ikonen).
VARIANT=${1:-cst}
case "$VARIANT" in
  cst) APPNAMN=ComputerStoreTycoon; BUNDLE=io.eightbitcat.computerstoretycoon; APPID=6846566603; NAMN="Store Tycoon"; SCHEMA=computerstoretycoon ;;
  *) echo "okänd variant «$VARIANT» (bara cst)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
