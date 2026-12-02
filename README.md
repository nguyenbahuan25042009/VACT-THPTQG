# VACT & THPTQG Exam Studio

Web app luyện đề **V-ACT (ĐHQG-HCM 120 câu / 150 phút)**, **THPTQG** và **IELTS** xây dựng bằng Next.js (App Router), TypeScript, Tailwind CSS và IndexedDB (Dexie.js).

## Tính năng chính
- **Import PDF bằng Gemini API (`/import`)**: Tự động tách câu hỏi, gom chùm đoạn văn/bảng số liệu theo `passage_id`, hỗ trợ đề có hoặc không có đáp án, dán ảnh (`Ctrl+V`) hoặc chọn file ảnh trực tiếp vào từng câu.
- **Bàn làm bài 3 cột Paper & Ink (`/exam/[examId]`)**: Lưới câu 1–120 bên trái (drawer trên mobile), đoạn văn & đề ở giữa, nút ABCD lớn + bút nhớ dòng 8 màu + cờ đánh dấu + ghi chú ngắn bên phải, timer 150:00 trên cùng. Tự động lưu liên tục vào IndexedDB (không mất khi rớt mạng).
- **Chấm điểm, Chẩn đoán AI & Lưu GitHub (`/result/[sessionId]`)**: Chấm đúng/sai, hỗ trợ nhập bổ sung bảng đáp án nếu PDF chưa có, gọi Gemini model suy luận mạnh để giải thích & chẩn đoán điểm yếu, commit file `/results/<YYYY-MM-DD>.json` lên GitHub qua PAT lưu cục bộ.
- **Dashboard năng lực Bayesian/Elo (`/dashboard`)**: Cập nhật chỉ số `theta` theo từng chuyên đề và heatmap dạng câu sai lặp lại.

## Triển khai lên Vercel
1. Import repo `nguyenbahuan25042009/VACT-THPTQG` vào Vercel.
2. Thêm biến môi trường trong **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY`: API key Gemini của bạn
   - `GEMINI_PARSE_MODEL`: `gemini-4-hydrogen` (hoặc `gemini-2.5-flash`)
   - `GEMINI_DIAGNOSE_MODEL`: `gemini-4-neon` (hoặc `gemini-2.5-pro`)
3. Deploy và vào mục **GitHub PAT** trên web để nhập Personal Access Token (lưu cục bộ trên trình duyệt).
