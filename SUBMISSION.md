# SUBMISSION — Vela's Reach

- **Bounty:** best-space-exploration-game-20261204-1200 — "Make the best space exploration game"
- **Account:** @kaaa4051 (GitHub pradan999)
- **Game title:** Vela's Reach — Survey of the Kethra Reach
- **Repository:** https://github.com/pradan999/best-space-exploration-game-20261204-1200
- **Local commit (game):** `835092058d501557bf341d7550f8319078633680` (commit ini
  dicatat di bawah; HEAD final setelah commit SUBMISSION.md ini adalah commit
  berikutnya — parent submit HEAD final)

## Ringkasan gameplay

Game eksplorasi luar angkasa 2D canvas, offline penuh (tanpa network request,
tanpa library): pilot kapal survei **SSV Kestrel** di **Kethra Reach** — 8
dunia, 1 bangkai kapal, 2 anomali, 1 cache tersembunyi — dengan jam misi 8
menit. Survei 100% dari 14 situs primer sebelum jam habis.

- **Bahan bakar adalah rute:** thrust 2,1/s, boost 5,6/s; Lantern Gate jual
  fuel 0,6 CR/unit (beli sebagian bila kredit kurang), es Brumal dilelehkan
  jadi +30 fuel. Kehabisan fuel jauh dari stasiun = ADRIFT.
- **Waktu adalah keputusan:** artefak memberi +90 detik dan menandai cache
  tersembunyi; penemuan mengubah langkah berikutnya.
- **Peta menghargai yang menjelajah jauh:** monolit di tepi jauh (5600,900)
  memberi 350 data + cache; situs terjauh bernilai paling besar.
- **Bahaya:** sabuk asteroid (110 batu, tabrakan −11 hull), panas matahari
  di radius 620, solar flare berkala (peringatan 5 detik, lalu radiasi).
- **Ekonomi:** jual sampel 12 CR, beli fuel, perbaiki hull 0,4 CR/poin.
- **Layar:** title → play → pause → end (rank S–D, statistik lengkap) +
  restart (R). HUD: fuel, hull, kredit, sampel, data, % survei, jam misi,
  objektif, log penemuan, minimap/chart, panel target & dock, panah
  off-screen ke objektif.
- **Kontrol:** W thrust, A/D putar, S rem, SHIFT boost, E scan, F
  mendarat/survei, klik mouse menentukan arah (autopilot helm), 1/2/3
  layanan dock, P jeda, R ulang, M suara.
- **Suara:** mesin, scan, penemuan, artefak, tabrakan disintesis WebAudio —
  tanpa file audio.

## Screenshots (4 JPEG asli dari game di browser, 1280×800)

1. `1-title.jpg` — title screen di depan matahari Kethra + Lantern Gate.
2. `2-orbit.jpg` — mendekati Cinder, HUD lengkap, log penemuan, banner
   survei, minimap.
3. `3-survey.jpg` — Thessa 2/2 tersurvei, DATA 540, SURVEY 29% (4/14),
   log penuh.
4. `4-end.jpg` — MISSION COMPLETE, RANK S, 100% (14/14), data 2721,
   artefak 2, landings 14.

## Verifikasi (dilakukan builder, 4 Des 2026)

- **Play-test Chrome headless via CDP** (serve lokal + keyboard/mouse
  asli): title → Enter → thrust (fuel 100→94,7 dalam 2,5 dtk) → scan
  (cooldown jalan) → klik waypoint (kapal bergerak ke titik klik) →
  F mendarat di Cinder (landings 1, +120 data, +2 sampel) → P pause/resume
  → dock key 1 (fuel 30→69, kredit 40→16) → timeout → end screen →
  R restart (fuel kembali 100). **Nol page error.**
- **Tanpa network:** semua resource yang dimuat adalah localhost
  (12 modul ES + favicon data: URI).
- **Autopilot Node headless** (`?shot=`): orbit 1 landing, survey 4
  landings, end MISSION COMPLETE 100% (2721 data, 14 landings).
- **main.ts dua kali** (`MAKEFUN_OUTPUT_DIR` berbeda): output
  byte-identical (deterministik); `dossier.json` 394.912 byte, 13 file
  source (84.326 byte, di bawah cap 160 KiB), 4 screenshot ≤ 64 KiB.

## Revisi

1. **Revisi 1 — autopilot & kamera:** autopilot bang-bang diganti velocity
   controller (tiba pelan, tidak menabrak planet); refuel jadi pembelian
   sebagian bila kredit kurang; kamera shot di-snap ke kapal; log 5 entri;
   panel dock tidak lagi menabrak hints. Hasil: autopilot menyelesaikan
   misi (sebelumnya ADRIFT 50% / MISSION LOST 0%).
2. **Revisi 2 — polish & interaksi:** kapal digambar 1,3× lebih besar;
   matahari lebih terang; overlay title 0,72→0,62; log panel dilebarkan
   (teks tidak terpotong); favicon data: URI (tanpa 404); lalu verifikasi
   interaktif penuh di atas (waypoint klik, landing F, pause, dock, restart).

## Yang belum dilakukan (parent melanjutkan)

- **JANGAN submit dari builder ini.** Parent: bundle sesi builder ini
  (`--no-discover --no-family` + `--muse-usage` dari muse.db), `check`,
  lalu submit setelah user menyetujui, sebelum tenggat 19:00 WIB 7 Des 2026.
- Repo GitHub perlu dibuat (publik, `pradan999/`) + push commit ini +
  set About (website make.fun + topik `makefun`) sebelum submit.
