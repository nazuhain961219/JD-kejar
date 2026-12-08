# Kejar-Kejar di Jabatan Dasar

Permainan web JD Arena untuk sesi 3, 5 atau 10 minit. Satu bilik menyokong sehingga 15 peserta, hos dan paparan projektor. Semua peranti berhubung dengan satu pelayan Node.js yang menentukan pergerakan, kutipan mata dan keputusan.

## Jalankan untuk acara

1. Pasang Node.js 22 atau lebih baharu pada komputer hos. Dalam direktori projek, jalankan `npm ci --omit=dev`, kemudian `npm start`.
2. Sambungkan hos, projektor dan peserta kepada rangkaian yang membenarkan capaian ke komputer hos. Hos buka `http://ALAMAT-IP-HOS:3000` menggunakan alamat IP komputer hos yang boleh dicapai oleh peserta. Benarkan TCP 3000 pada firewall komputer hos untuk rangkaian acara. Sesetengah Wi-Fi tetamu mengasingkan peranti.
3. Pilih **Cipta Bilik**, peta dan tempoh. Peserta imbas kod QR atau buka alamat yang sama dan masukkan kod bilik. Paparan projektor boleh dibuka melalui butang **Paparan Projektor**.
4. Selepas peserta berada dalam Bilik Menunggu, tekan **Mulakan Permainan**. Gunakan **Kembali ke Bilik Menunggu** pada skrin keputusan untuk memulakan pusingan baharu.

Untuk capaian merentas rangkaian, jalankan aplikasi pada hos Node.js yang boleh dicapai peserta melalui HTTPS. Proksi perlu meneruskan permintaan HTTP dan naik taraf WebSocket Socket.IO, serta mengekalkan laluan `/socket.io/`. Tetapkan `PUBLIC_ORIGIN` kepada alamat HTTPS yang digunakan peserta jika proksi menggantikan nama hos atau protokol. `PORT` lalai ialah 3000 dan `GET /health` menyemak respons pelayan.

## Permainan

- Gunakan WASD, anak panah atau pad arah pada skrin sentuh.
- Lima JD Points biasa membolehkan peserta menebus satu Misi Khas JD dengan menyentuh bendera hijau.
- Pecutan bertahan 5.5 saat. Perisai bertahan sehingga 9 saat dan menyerap satu perangkap.
- Papan kedudukan berkongsi tempat bagi markah seri. Semua peserta kekal dalam permainan sehingga tamat.
- Jika internet terputus, biarkan tab dibuka. Tab yang sama boleh dimuat semula untuk mendapatkan semula sesi. Mata dan identiti berada pada pelayan untuk sepanjang hayat bilik.
- Keadaan bilik disimpan dalam memori proses Node.js. Mulakan semula pelayan hanya selepas acara. Bilik luput selepas lapan jam apabila tiada pusingan aktif.

## Semakan

`npm ci` memasang kebergantungan pembangunan. Dengan pelayan berjalan pada port 3000, jalankan `node work/session-check.mjs` untuk semakan sesi langsung selama tiga minit. Jalankan `node work/browser-check.mjs` untuk semakan aliran UI menggunakan Chromium di `/usr/bin/chromium`.
