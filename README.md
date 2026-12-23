# Cucerește Berlinul

Joc online de cultură generală pentru 2–4 prieteni, în română, în stil Triviador, pe harta celor 12 Bezirke din Berlin.

**Joacă:** https://lupascuboss.github.io/cucereste-berlinul/

Un jucător creează camera și trimite linkul sau codul de 4 litere. Regulile sunt în joc, la „Cum se joacă?”.

- Întrebările sunt în `intrebari/`: `întrebare|corect|greșit|greșit|greșit`, iar în `numere.txt`: `întrebare|număr|unitate`.
- Fără build și fără server. Local: `python3 -m http.server`, apoi http://localhost:8000. Verificare: `node test.mjs`.
- Jucătorii comunică prin relee MQTT publice, necriptate. Folosiți porecle.

Surse: granițele de la Geoportal Berlin (ALKIS Berlin Bezirke, prin ODIS), simplificate; copaci, case și bărci de la [Kenney](https://kenney.nl) (CC0); three.js și MQTT.js (MIT); `vendor/toon.js` (MIT, licența este în fișier); fonturile Fredoka și Nunito (SIL OFL).
