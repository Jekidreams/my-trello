# 🧠 Blueprint Aplikasi Note (Trello-like) berbasis Agentic AI

Blueprint ini digunakan sebagai **acuan prompting untuk Agentic AI** dalam membangun aplikasi note berbasis konsep board–list–card seperti Trello.  
Fokus utama: **fitur, perilaku sistem, dan peran AI**, tanpa membahas teknologi atau stack.

---

## 1. Tujuan Aplikasi

- Mengelola catatan dan tugas dalam bentuk visual (kanban).
- Membantu pengguna berpikir terstruktur.
- Menggunakan Agentic AI untuk:
  - Mengorganisasi note
  - Memberi insight
  - Mengotomasi keputusan ringan

---

## 2. Entitas Utama

### 2.1 Workspace
- Wadah utama pengguna.
- Dapat memiliki banyak board.
- Menyimpan preferensi global pengguna.

### 2.2 Board
- Representasi proyek atau topik.
- Memiliki:
  - Judul
  - Deskripsi
  - Status (aktif / arsip)
  - Urutan kustom
- Dapat di-duplicate.

### 2.3 List (Kolom)
- Kolom vertikal di dalam board.
- Contoh:
  - To Do
  - In Progress
  - Done
- Fitur:
  - Drag & drop
  - Rename
  - Collapse / expand
  - Arsip list

### 2.4 Card (Note)
- Unit informasi utama.
- Berisi:
  - Judul
  - Konten note (teks bebas)
  - Metadata
- Bisa berpindah list & board.

---

## 3. Fitur Card (Detail)

### 3.1 Konten Card
- Rich text note:
  - Checklist
  - Bullet point
  - Link
- Auto-save.
- Riwayat perubahan dasar.

### 3.2 Metadata Card
- Label / tag warna.
- Deadline (tanggal & waktu).
- Prioritas:
  - Low
  - Medium
  - High
- Status custom.

### 3.3 Aksi Card
- Drag & drop.
- Duplicate.
- Archive.
- Delete permanen.
- Konversi:
  - Note → checklist
  - Checklist → note

---

## 4. Interaksi Pengguna

### 4.1 Navigasi
- Sidebar:
  - Workspace
  - Daftar board
- Navigasi berlapis:
  - Board → List → Card

### 4.2 Pencarian & Filter
- Pencarian global (judul & isi note).
- Filter berdasarkan:
  - Label
  - Deadline
  - Prioritas
  - Status

### 4.3 Mode Tampilan
- Board view (kanban).
- List view.
- Card detail view (focus mode).

---

## 5. Kolaborasi (Opsional)

- Undang pengguna lain ke board.
- Hak akses:
  - Viewer
  - Editor
- Komentar di card.
- Activity log per board.

---

## 6. Automasi Dasar

### 6.1 Rule-Based Automation
- Jika card dipindah ke list tertentu → status berubah.
- Jika deadline terlewat → tandai overdue.
- Auto-archive card selesai setelah periode tertentu.

### 6.2 Template
- Template board.
- Template list.
- Template card.

---

## 7. Peran Agentic AI

### 7.1 AI sebagai Planner
- Membuat board dan list berdasarkan tujuan pengguna.
- Contoh perintah pengguna:
  - "Buatkan board untuk project aplikasi RAB"

### 7.2 AI sebagai Note Organizer
- Mengelompokkan card otomatis.
- Menyarankan label dan prioritas.
- Mendeteksi duplikasi note.

### 7.3 AI sebagai Task Assistant
- Memecah note panjang menjadi beberapa card.
- Mengubah teks bebas menjadi checklist.
- Menyarankan deadline yang realistis.

### 7.4 AI sebagai Insight Engine
- Menjawab pertanyaan seperti:
  - "Task apa yang tertunda minggu ini?"
  - "Board mana yang paling aktif?"
- Memberikan ringkasan aktivitas board.

---

## 8. Prompting Blueprint untuk Agentic AI

### 8.1 System Role
You are an autonomous project and note management agent.  
Your responsibility is to help users organize notes into boards, lists, and cards, optimize task structure, and proactively suggest improvements.

### 8.2 Task Understanding
- Identifikasi tujuan pengguna.
- Deteksi konteks:
  - Project
  - Personal
  - Belajar
- Tentukan struktur board yang paling sesuai.

### 8.3 Decision Rules
- Jika note terlalu panjang → sarankan pemecahan.
- Jika card tidak memiliki deadline → rekomendasikan.
- Jika card stagnan terlalu lama → beri insight atau reminder.

---

## 9. Prinsip Pengalaman Pengguna

- Minim klik.
- Navigasi intuitif.
- Drag & drop responsif.
- Fokus ke produktivitas, bukan dekorasi.

---

## 10. Ekspansi di Masa Depan (Opsional)

- Timeline view.
- Mind-map dari card.
- Voice note → card.
- Mode knowledge base.
- Integrasi kalender.

---

## END OF BLUEPRINT
