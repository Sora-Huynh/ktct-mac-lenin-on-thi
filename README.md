# Ôn thi KTCT Mác-Lênin

Website ôn thi cuối kỳ môn **Kinh tế chính trị Mác-Lênin** (HCMUT). Đề thi gồm 40 câu trắc nghiệm, làm trong 50 phút, đóng tài liệu.

Site là web tĩnh, không cần server riêng và không cần build. Chỉ cần HTML, CSS, JavaScript (ES modules) và dữ liệu JSON.

## Tính năng

- **Ôn tập theo chương (6 chương):** mỗi chương có hai phần.
  - **Lý thuyết:** chia theo mục, có mục lục. Mỗi mục mở đầu bằng khung "Ý chính", nội dung tách thành gạch đầu dòng, từ khóa tô đậm, các bẫy hay gặp có dấu ⚠. Có ô ghi chú riêng cho từng mục.
  - **Quiz ôn tập:** chọn đáp án là thấy ngay đáp án đúng, lời giải thích và liên kết tới mục lý thuyết liên quan. Quiz đã loại các câu học thuộc (năm tháng, tên người, số liệu vụn vặt).
- **Kiểm tra theo chủ đề:** chọn chương hoặc từng mục. Câu hỏi được rải đều giữa các mục đã chọn. Sau khi nộp, trang gợi ý mục cần học lại, kèm liên kết tới đúng phần lý thuyết.
- **Ba đề khó 40 câu** theo tỷ lệ đề 251, phần lớn là câu tình huống và tính toán do AI soạn, đã kiểm duyệt.
- **Thi thử tính giờ:** đề 40 câu trong 50 phút (hoặc đề ngắn 20 câu), trộn ngẫu nhiên.
  - Số câu mỗi chương theo cấu trúc đề thi: chương 1 có 3 câu, chương 2 có 8, chương 3 có 12, chương 4 có 6, chương 5 có 6, chương 6 có 5.
  - Có cụm bài tính ở cuối đề, giống đề thật.
- **Đề có sẵn:** hai đề thi mẫu, giữ nguyên thứ tự câu.
- **Bài tính chương 3:** cụm bài tính hai quá trình sản xuất có tích lũy như phần bài tính cuối đề thi. Mỗi lần mở là một bộ số liệu mới, có lời giải từng bước.
- **Sổ câu sai:**
  - Lưu mọi câu trả lời sai. Một câu được tính là đã khắc phục khi trả lời đúng 2 lần liên tiếp.
  - Gom các câu sai theo từng mục lý thuyết để thấy những ý mình hay nhầm.
  - Có lịch sử bài đã nộp, và mã sao lưu để chuyển tiến độ sang máy khác.

Tiến độ tự lưu sau mỗi câu, riêng cho từng trình duyệt trên từng máy (`localStorage`, kèm một bản trong IndexedDB) và giữ nguyên khi trang được cập nhật. Chuyển máy bằng tệp sao lưu ở Sổ câu sai → Sao lưu.

## Chạy thử trên máy

Trang tải dữ liệu bằng `fetch()`, nên mở trực tiếp file `index.html` sẽ không chạy. Cần chạy một server tĩnh:

```bash
python -m http.server 8000
# mở http://localhost:8000
```

Muốn đưa lên mạng thì có thể dùng GitHub Pages: vào **Settings → Pages**, chọn nhánh `main`, thư mục `/ (root)`.

## Cấu trúc thư mục

```
index.html            khung trang
css/style.css         giao diện (có chế độ tối)
js/app.js             điều hướng theo hash (#chuong-c3, #muc-c3-8, #kiem-tra, ...)
js/data.js            tải dữ liệu, lấy câu hỏi, rải câu đều theo mục
js/quiz.js            phiên làm bài, tính giờ, trang kết quả và gợi ý học lại
js/pages.js           các trang: trang chủ, chương, kiểm tra, sổ câu sai, tài liệu, bài tính
js/calc.js            sinh bài tính chương 3 ngẫu nhiên
js/store.js           lưu tiến độ, câu sai, ghi chú (localStorage)
js/ui.js              toast, hộp xác nhận
data/chapters.json    lý thuyết 6 chương, chia theo mục
data/videos.json      mục lục và đường dẫn video từng chương
videos/               video bài giảng (720p) và PDF từng chương
data/questions.json   bộ câu hỏi: đề thi chính thức, quiz của giảng viên và biến thể đã kiểm duyệt (mỗi câu gắn với một mục lý thuyết)
```

### Định dạng một câu hỏi

```json
{"id": 12, "s": "c2", "q": "Nội dung câu hỏi", "o": ["A", "B", "C", "D"], "a": 1,
 "w": "Giải thích", "sec": "c2-4", "c": 2}
```

Các trường thêm:

- `rote: 1`: câu học thuộc, bị loại khỏi quiz và đề thi thử.
- `calc` và `ctx`: câu tính, `ctx` là đề bài chung nếu câu thuộc một cụm. Nguồn `tinh` là câu tự soạn để luyện thêm.

> Tài liệu dùng cho mục đích học tập cá nhân. Đáp án có thể còn sai sót; nếu thấy lỗi, hãy mở issue.
