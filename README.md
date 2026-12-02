# Haltezeiten der U-Bahn Nürnberg

Sammelt alle 15 Minuten aus der Echtzeit-Schnittstelle der VAG (`start.vag.de/dm/api/v1`) die tatsächlichen Haltezeiten
(Ist-Abfahrt minus Ist-Ankunft) an jedem Zwischenhalt sowie die Abfahrtsverspätung (Ist-Abfahrt minus Soll-Abfahrt) an jedem Halt und wertet sie nach jedem Lauf aus.

- `collector/collect.mjs`: liest die Abfahrtstafeln aller 49 Bahnhöfe, merkt sich die Fahrten und ruft jede Fahrt nach
  ihrem Ende einmal ab. Nur gemessene Halte zählen, keine Prognosen.
- `data/daily/<Betriebstag>.json`: Verteilung je `Haltestelle (VGN) | Linie | nächster Halt | Stunde der Soll-Abfahrt`.
- `data/dwell.json`: Auswertung nach jedem Lauf der letzten 56 Betriebstage; die Seite `ubahn-nuernberg-live.html` lädt sie über
  `raw.githubusercontent.com` (Repo `davidpcf/U-Bahn-Nuernberg`). Dafür muss das Repo öffentlich sein.
- `.github/workflows/collect.yml`: Lauf alle 15 Minuten; über „Run workflow“ auch von Hand.
