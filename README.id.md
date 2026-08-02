# Queue Number Assignment

[English](README.md) | **Bahasa Indonesia**

Order kopi dibuat dalam status belum bayar: belum ada nomor antrian. Setelah bayar, Instance X memberi `#1`, `#2`, `#3`… Banyak customer bisa bayar bersamaan. **Dua order berbeda tidak boleh punya nomor antrian yang sama.**

**Cara project ini menyelesaikannya:** pay memasukkan job ke antrian. Worker memanggil Redis `INCR` untuk nomor berikutnya, lalu menyimpan ke order di MySQL. Bayar duplikat untuk order yang sama diabaikan (idempotency). `UNIQUE(store, day, number)` sebagai safety net.

Fundamental: async worker + counter Redis + order MySQL. Bukan demo payment gateway.

Semua skenario dan race test: [scenarios.md](scenarios.md) (English)

## Quick start

```bash
cp .env.example .env
make up migrate
npm install
npm run dev
npm run worker
```

```bash
curl -X POST http://localhost:8081/orders -H 'Content-Type: application/json' -d '{"store_id":1}'
curl -X POST http://localhost:8081/orders/1/pay -H 'Content-Type: application/json' -d '{"payment_id":"pay-001"}'
curl http://localhost:8081/orders/1
```

```bash
npm test
npm run test:integration
npm run test:concurrency
```
