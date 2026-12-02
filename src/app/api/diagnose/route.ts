import { NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { examTitle, wrongItems, topicSummary } = body as {
      examTitle: string;
      wrongItems: Array<{
        id: string;
        topic: string;
        difficulty_hint: string;
        question_text: string;
        options: string[];
        chosen_answer: string;
        correct_answer: string;
        time_spent_sec: number;
        note: string;
      }>;
      topicSummary: Array<{ topic: string; correct: number; total: number; theta?: number }>;
    };

    const prompt = `Bạn là chuyên gia phân tích kết quả luyện thi V-ACT ĐHQG-HCM & THPTQG.
Thí sinh vừa hoàn thành đề: "${examTitle}".

TỔNG HỢP THEO CHUYÊN ĐỀ:
${JSON.stringify(topicSummary, null, 2)}

DANH SÁCH CÂU LÀM SAI (tối đa 25 câu tiêu biểu):
${JSON.stringify((wrongItems || []).slice(0, 25), null, 2)}

Hãy viết bản chẩn đoán bằng tiếng Việt súc tích, logic, trực diện (Markdown rõ ràng):
1. **Chẩn đoán 3 lỗ hổng lớn nhất** (chỉ ra lỗi kiến thức gốc vs lỗi bẫy đọc đề vs lỗi quản lý thời gian từ \`time_spent_sec\`).
2. **Giải thích ngắn gọn từng câu sai quan trọng** (nêu rõ vì sao đáp án đúng và bẫy ở đáp án thí sinh đã chọn).
3. **Kế hoạch vá lỗ hổng cho 48 giờ tới** (cụ thể từng chuyên đề cần ôn trước).`;

    const { text, modelUsed } = await callGemini("diagnose", [{ text: prompt }], {
      jsonMode: false,
      temperature: 0.35
    });

    return NextResponse.json({ diagnosis: text, modelUsed });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi gọi Gemini chẩn đoán.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
