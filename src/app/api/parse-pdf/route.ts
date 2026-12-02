import { NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const examType = String(formData.get("exam_type") || "VACT");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "Vui lòng chọn file PDF đề thi." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Pdf = Buffer.from(arrayBuffer).toString("base64");

    const prompt = `Bạn là bộ trích xuất đề thi trắc nghiệm chuyên nghiệp (${examType}: V-ACT ĐHQG-HCM, THPTQG hoặc IELTS).
Hãy đọc toàn bộ file PDF đính kèm và trích xuất chính xác sang JSON theo ĐÚNG schema sau (tuyệt đối không đổi tên trường):
{
  "title": "Tên đề thi lấy từ trang đầu",
  "passages": [
    {
      "passage_id": "P1",
      "title": "Tiêu đề đoạn văn hoặc bảng số liệu (nếu có)",
      "content": "Toàn bộ nội dung đoạn văn hoặc bảng số liệu dùng chung cho chùm câu hỏi"
    }
  ],
  "questions": [
    {
      "id": "Q001",
      "part": "Tên phần thi (vd: Phần 1: Sử dụng ngôn ngữ, Phần 2: Toán học, Phần 3: Tư duy khoa học)",
      "passage_id": "P1 hoặc null nếu là câu độc lập",
      "question_text": "Nội dung đầy đủ của câu hỏi",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
      "correct_answer": "A hoặc B hoặc C hoặc D nếu đề có đáp án kèm theo, ngược lại để chuỗi rỗng \\"\\"",
      "topic": "Chuyên đề ngắn gọn (vd: Tiếng Anh — Đọc hiểu, Toán — Xác suất, TDKH — Phân tích số liệu)",
      "difficulty_hint": "easy hoặc medium hoặc hard"
    }
  ]
}
QUY TẮC BẮT BUỘC:
1. Các câu hỏi dùng chung 1 đoạn văn, bài đọc hoặc bảng số liệu PHẢI có cùng mã passage_id (không tách rời).
2. Nếu PDF không có đáp án đúng, đặt "correct_answer": "" để người dùng nhập bổ sung sau.
3. Giữ nguyên công thức, số liệu, đơn vị và định dạng tiếng Việt có dấu chính xác.
4. Chỉ trả về JSON hợp lệ, không kèm giải thích ngoài JSON.`;

    const { text, modelUsed } = await callGemini(
      "parse",
      [
        { text: prompt },
        { inline_data: { mime_type: "application/pdf", data: base64Pdf } }
      ],
      { jsonMode: true, temperature: 0.1 }
    );

    const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    return NextResponse.json({
      modelUsed,
      title: parsed.title || "Đề thi mới nhập từ PDF",
      passages: Array.isArray(parsed.passages) ? parsed.passages : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions : []
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi không xác định khi đọc PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
