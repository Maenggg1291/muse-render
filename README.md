# muse-render

Simpul render video lewat GitHub Actions (repo publik agar menit Actions runner standar gratis tanpa batas).

## ATURAN PRIVASI — WAJIB
Repo ini PUBLIK: semua isi terlihat siapa pun di dunia.
- JANGAN pernah menaruh kredensial, token, kata sandi, cookie sesi, atau berkas pribadi di repo ini.
- Bahan render yang masuk repo / diunduh workflow harus bahan yang memang layak publik.
- Hasil render diunduh sebagai artifact Actions, bukan disimpan permanen di repo.

## Cara pakai
Workflow `render` dipicu manual (workflow_dispatch) dengan input URL bahan dan perintah render ffmpeg.
