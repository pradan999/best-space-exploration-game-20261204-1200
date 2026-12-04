# Vela's Reach — Survey of the Kethra Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/pradan999/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/pradan999/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

Game eksplorasi luar angkasa 2D untuk bounty make.fun
**best-space-exploration-game-20261204-1200** ("Make the best space
exploration game"). Main offline di desktop Chrome dari file statis — tanpa
network request, tanpa library: canvas 2D + WebAudio sintetis saja.

## Cara main

Buka `game/index.html` lewat server statis apa pun (`node serve.ts`, lalu
http://localhost:8080), atau buka file-nya langsung.

- **W / ↑** dorong (thrust), **A D / ← →** putar kapal, **S / ↓** rem,
  **SHIFT** boost
- **E** scan (pulse yang mengungkap situs), **F** mendarat & survei,
  klik mouse untuk menentukan arah (autopilot helm)
- **1 / 2 / 3** di Lantern Gate: beli bahan bakar, jual sampel, perbaiki hull
- **P** jeda, **R** ulang misi, **M** suara

## Misi

Kamu pilot kapal survei **SSV Kestrel** di **Kethra Reach** — delapan dunia,
satu bangkai kapal, dan sesuatu yang tua di tepi jauh — dengan jam misi 8
menit. Survei 100% situs primer sebelum jam habis.

- **Bahan bakar adalah rute:** setiap dorongan menghabiskan fuel; Lantern
  Gate menjualnya kembali, es Brumal bisa dilelehkan jadi fuel.
- **Waktu adalah keputusan:** artefak yang ditemukan memberi bonus waktu
  dan menandai cache tersembunyi di peta.
- **Bahaya:** sabuk asteroid, panas matahari Kethra, dan solar flare
  berkala yang memaksa kapal menjauh dari matahari.
- **Ekonomi:** jual sampel di stasiun untuk membeli fuel dan perbaikan.

## Isi game

- 8 dunia orisinal (ember, ocean, ice, gas giant, dead, jungle, stasiun,
  bangkai) + 2 anomali (monolit, komet) + cache tersembunyi
- 14 situs survei primer + situs bonus; setiap penemuan dicatat di log
- Fisika Newton: thrust, drift, dan pengereman yang terasa
- HUD lengkap: fuel, hull, kredit, sampel, data, % survei, jam misi,
  objektif, log penemuan, minimap/chart, panel target & dock
- Title screen, pause, dan end screen (rank S–D) + restart
- Suara mesin, scan, penemuan, dan artefak disintesis WebAudio

## Struktur source (`game/src/`)

| File | Tugas |
| --- | --- |
| `main.js` | Boot, state machine layar, loop fixed-step, kamera |
| `config.js` | Konstanta tuning + fiksi dunia (badan, situs, harga) |
| `random.js` | RNG seeded (mulberry32) |
| `world.js` | Bangun sistem bintang + orbit, sabuk, komet, flare |
| `ship.js` | Fisika kapal, tabrakan, panas, waypoint autopilot |
| `state.js` | State misi, log, objektif, rank, kondisi akhir |
| `scan.js` | Scan pulse, mendarat/survei, jual-beli di stasiun |
| `input.js` | Keyboard + mouse |
| `render.js` | Gambar dunia: bintang, planet, kapal, partikel |
| `hud.js` | HUD, log, minimap, panel, title/pause/end screen |
| `audio.js` | Suara sintetis WebAudio |
| `shots.js` | Scene screenshot deterministik (`?shot=`) + autopilot |

## Entri

- `main.ts` (Node 22) menyalin `game/` + `screenshots/` ke `/output` dan menulis
  `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` berisi 4 JPEG asli dari game yang sedang berjalan di browser.
- Lisensi: MIT.
