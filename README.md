# Haltezeiten und Fahrten der U-Bahn Nürnberg

Sammelt alle 15 Minuten aus der Echtzeit-Schnittstelle der VAG (`start.vag.de/dm/api/v1`) jede beendete U-Bahn-Fahrt mit
Soll- und Ist-Zeiten je Halt. Daraus entstehen die Haltezeiten (Ist-Abfahrt minus Ist-Ankunft) und die Pünktlichkeit
(Ist-Abfahrt minus Soll-Abfahrt). Die Seite `ubahn-nuernberg-live.html` lädt die Daten über `raw.githubusercontent.com`.

**Code (Zweig `main`)**
- `collector/collect.mjs`: liest die Abfahrtstafeln aller 49 Bahnhöfe, merkt sich die Fahrten und ruft jede Fahrt nach
  ihrem Ende einmal ab. Nur gemessene Zeiten zählen, keine Prognosen.
- `collector/build.mjs`: fasst die Tagesverteilungen der letzten 56 Betriebstage zu `dwell.json` zusammen.
- `collector/cover.mjs`: merkt sich jeden Lauf (`runs.json`) und entscheidet, welche Stunden und Betriebstage lückenlos erfasst sind. Nur diese gehen in Statistik und Simulation ein.
- `.github/workflows/collect.yml`: Ein Lauf sammelt rund 5 h 40 min lang alle 15 Minuten und startet dann selbst den nächsten. Der GitHub-Zeitplan dient nur als Rückfallebene, weil GitHub geplante Läufe oft verspätet oder gar nicht startet. Anhalten: laufenden Lauf mit „Cancel workflow“ abbrechen; neu starten über „Run workflow“.

**Daten (Zweig `data`, wird bei jedem Lauf als einzelner Commit ersetzt, damit das Repo nicht wächst)**
- `dwell.json`: Verteilung von Haltezeit (`h`) und Abfahrtsverspätung (`p`) je `Haltestelle (VGN) | Linie | nächster Halt | Stunde der Soll-Abfahrt`.
- `daily/<Betriebstag>.json`: dieselben Verteilungen je Tag.
- `trips/<Betriebstag>.json`: jede Fahrt `[Linie, Richtungstext, [[VGN, Soll an, Soll ab, Ist an, Ist ab], …]]` in Sekunden
  seit 0 Uhr des Betriebstags, 30 Tage lang; `trips/index.json` listet die Tage. Daraus spielt die Seite im Modus Simulation vergangene Tage ab.
- `state.json`: vorgemerkte und erledigte Fahrten.
