AANGAN HOUSE - 3D interior website

HOW TO RUN
1. Unzip this folder (on Windows: right-click the zip > Extract All).
2. Open the aangan-house folder and double-click index.html.
Use a recent Chrome, Edge, Firefox or Safari. It works offline; only the
two fonts need internet (a standard font is used without it).

FILES
index.html         page text, layout and colours
app.bundle.js      the 3D house, ready to run (includes the three.js library)
source/app.js      readable code for the 3D house
three-LICENSE.txt  licence for three.js

EDITING
Text and colours of the page: edit index.html.
Rooms and furniture: edit source/app.js, then rebuild (needs Node.js):
  npm i three@0.160.0 esbuild
  npx esbuild source/app.js --bundle --minify --format=iife --outfile=app.bundle.js

PUTTING IT ONLINE
Upload the whole folder to any static web host.
