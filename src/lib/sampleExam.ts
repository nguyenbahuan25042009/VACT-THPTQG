import type { Exam } from "./types";

export const SAMPLE_VACT_EXAM: Exam = {
  id: "vact-demo-2027-01",
  title: "Đề Mẫu V-ACT 2027 (Mini 10 câu có chùm đoạn văn & số liệu)",
  exam_type: "VACT",
  duration_min: 150,
  created_at: "2026-12-02T00:00:00.000Z",
  passages: [
    {
      passage_id: "P1_EN_SEMI",
      title: "Đoạn văn Đọc hiểu Tiếng Anh (Câu 1–3)",
      content:
        "Semiconductor fabrication relies on photolithography, a process that uses ultraviolet light to transfer intricate geometric circuit patterns onto silicon wafers. Since 2020, extreme ultraviolet (EUV) systems operating at a 13.5-nanometer wavelength have enabled chipmakers to pack tens of billions of transistors onto a single die. However, as transistor gates shrink below 3 nanometers, quantum tunneling increases leakage current, forcing engineers to adopt gate-all-around (GAA) nanosheet architectures."
    },
    {
      passage_id: "P2_TDKH_DATA",
      title: "Bảng số liệu Tư duy Khoa học — TDKH (Câu 7–10)",
      content:
        "Bảng theo dõi hiệu suất chuyển hóa năng lượng của 4 loại pin mặt trời trong điều kiện tiêu chuẩn (1000 W/m², 25°C):\n• Silicon đơn tinh thể (Mono-Si): Hiệu suất 22,5% | Tuổi thọ 25 năm | Chi phí 185 USD/m²\n• Silicon đa tinh thể (Poly-Si): Hiệu suất 17,8% | Tuổi thọ 22 năm | Chi phí 140 USD/m²\n• Màng mỏng CdTe: Hiệu suất 16,5% | Tuổi thọ 20 năm | Chi phí 115 USD/m²\n• Perovskite-Silicon Tandem: Hiệu suất 29,2% | Tuổi thọ 12 năm | Chi phí 260 USD/m²"
    }
  ],
  questions: [
    {
      id: "Q001",
      part: "Phần 1: Sử dụng ngôn ngữ — Tiếng Anh",
      passage_id: "P1_EN_SEMI",
      question_text: "Theo đoạn văn, công nghệ EUV hoạt động ở bước sóng bao nhiêu nanomet?",
      options: ["A. 3 nanomet", "B. 13,5 nanomet", "C. 20 nanomet", "D. 135 nanomet"],
      correct_answer: "B",
      topic: "Tiếng Anh — Đọc hiểu",
      difficulty_hint: "easy"
    },
    {
      id: "Q002",
      part: "Phần 1: Sử dụng ngôn ngữ — Tiếng Anh",
      passage_id: "P1_EN_SEMI",
      question_text: "Nguyên nhân chính buộc các kỹ sư chuyển sang kiến trúc Gate-All-Around (GAA) là gì?",
      options: [
        "A. Ánh sáng cực tím không đủ mạnh để khắc mạch",
        "B. Tấm wafer silicon quá đắt đỏ sau năm 2020",
        "C. Hiệu ứng đường hầm lượng tử làm tăng dòng rò khi cổng transistor nhỏ hơn 3 nm",
        "D. Số lượng transistor trên một chip đã đạt giới hạn vật lý tuyệt đối"
      ],
      correct_answer: "C",
      topic: "Tiếng Anh — Đọc hiểu",
      difficulty_hint: "medium"
    },
    {
      id: "Q003",
      part: "Phần 1: Sử dụng ngôn ngữ — Tiếng Anh",
      passage_id: "P1_EN_SEMI",
      question_text: "Từ 'intricate' trong câu đầu tiên gần nghĩa nhất với từ nào sau đây?",
      options: ["A. simple", "B. complex", "C. temporary", "D. fragile"],
      correct_answer: "B",
      topic: "Tiếng Anh — Từ vựng",
      difficulty_hint: "medium"
    },
    {
      id: "Q004",
      part: "Phần 1: Sử dụng ngôn ngữ — Tiếng Anh",
      passage_id: null,
      question_text: "She has been preparing for the HCMUT admission test ___ September.",
      options: ["A. for", "B. since", "C. during", "D. while"],
      correct_answer: "B",
      topic: "Tiếng Anh — Ngữ pháp",
      difficulty_hint: "easy"
    },
    {
      id: "Q005",
      part: "Phần 2: Toán học",
      passage_id: null,
      question_text: "Đồ thị hàm số y = (2x - 1) / (x - 3) có đường tiệm cận đứng là đường thẳng nào?",
      options: ["A. x = 2", "B. y = 2", "C. x = 3", "D. x = -3"],
      correct_answer: "C",
      topic: "Toán — Hàm số & Tiệm cận",
      difficulty_hint: "easy"
    },
    {
      id: "Q006",
      part: "Phần 2: Toán học",
      passage_id: null,
      question_text: "Một hộp có 5 bi đỏ và 7 bi xanh. Lấy ngẫu nhiên đồng thời 2 bi. Xác suất để lấy được đúng 1 bi đỏ và 1 bi xanh là:",
      options: ["A. 35/66", "B. 35/132", "C. 12/66", "D. 5/12"],
      correct_answer: "A",
      topic: "Toán — Xác suất & Tổ hợp",
      difficulty_hint: "medium"
    },
    {
      id: "Q007",
      part: "Phần 3: Tư duy khoa học — Phân tích số liệu",
      passage_id: "P2_TDKH_DATA",
      question_text: "Loại pin mặt trời nào có hiệu suất chuyển hóa năng lượng cao nhất nhưng tuổi thọ ngắn nhất?",
      options: ["A. Mono-Si", "B. Poly-Si", "C. Màng mỏng CdTe", "D. Perovskite-Silicon Tandem"],
      correct_answer: "D",
      topic: "TDKH — Phân tích số liệu",
      difficulty_hint: "easy"
    },
    {
      id: "Q008",
      part: "Phần 3: Tư duy khoa học — Phân tích số liệu",
      passage_id: "P2_TDKH_DATA",
      question_text: "Hiệu suất của pin Perovskite-Silicon Tandem cao hơn bao nhiêu phần trăm (tương đối) so với pin Poly-Si?",
      options: ["A. Khoảng 11,4%", "B. Khoảng 39,0%", "C. Khoảng 64,0%", "D. Khoảng 76,9%"],
      correct_answer: "C",
      topic: "TDKH — Phân tích số liệu",
      difficulty_hint: "hard"
    },
    {
      id: "Q009",
      part: "Phần 3: Tư duy khoa học — Phân tích số liệu",
      passage_id: "P2_TDKH_DATA",
      question_text: "Với diện tích lắp đặt 10 m² dưới bức xạ chuẩn 1000 W/m², công suất điện tạo ra bởi pin Mono-Si là bao nhiêu?",
      options: ["A. 225 W", "B. 1.780 W", "C. 2.250 W", "D. 2.920 W"],
      correct_answer: "C",
      topic: "TDKH — Vật lí ứng dụng",
      difficulty_hint: "medium"
    },
    {
      id: "Q010",
      part: "Phần 3: Tư duy khoa học — Phân tích số liệu",
      passage_id: "P2_TDKH_DATA",
      question_text: "Nếu xét chi phí đầu tư trên mỗi năm tuổi thọ (USD/m²/năm), loại pin nào tối ưu chi phí nhất?",
      options: ["A. Mono-Si", "B. Poly-Si", "C. Màng mỏng CdTe", "D. Perovskite-Silicon Tandem"],
      correct_answer: "C",
      topic: "TDKH — Phân tích số liệu",
      difficulty_hint: "hard"
    }
  ]
};
