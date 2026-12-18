# ADR-002: Penanganan Koneksi WebSocket via Tiket Sekali Pakai

**Tanggal:** 2026-10-10  
**Status:** Diterima

## Konteks

Antarmuka `WebSocket` standar pada peramban tidak mengizinkan pengiriman header `Authorization` khusus saat inisiasi koneksi. Mengirim token JWT pada query string URL koneksi berisiko mengekspos kredensial autentikasi jangka panjang di catatan akses proksi balik dan riwayat peramban.

## Alternatif

1. Menyisipkan JWT langsung pada query parameter URL WebSocket: sederhana dari sisi klien, tetapi membocorkan kredensial autentikasi di catatan jaringan.
2. Memakai cookie lintas origin untuk autentikasi socket: menambah ketergantungan pada kebijakan SameSite peramban dan penanganan CSRF lintas lingkungan.
3. Handshake dua tahap memakai tiket sekali pakai berumur 30 detik (terpilih).

## Keputusan

Menerapkan alur dua tahap sebelum membuka koneksi WebSocket konsultasi: klien meminta tiket sementara berumur 30 detik melalui endpoint `POST /api/v1/consultations/{id}/ws-ticket`, lalu memakai tiket tersebut pada parameter `?ticket=` saat menginisiasi `WebSocket` ke `/ws/consultations`.

## Konsekuensi

Token JWT pengguna tidak pernah muncul pada URL WebSocket maupun log akses reverse proxy. Sebagai konsekuensi, aplikasi frontend mengeksekusi satu kali panggilan HTTP terautentikasi sebelum koneksi waktu nyata terbentuk dan harus menangani kegagalan perolehan tiket secara terpisah.

## Status Implementasi

Terimplementasi penuh pada `src/features/consultation/useConsultationSocket.ts` dengan uji unit terverifikasi pada `src/features/consultation/useConsultationSocket.test.ts`.
