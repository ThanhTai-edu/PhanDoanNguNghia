# Phân đoạn ngữ nghĩa ảnh số

Chương trình thử nghiệm của đồ án cơ sở ngành **"Nghiên cứu các thuật toán phân đoạn ngữ nghĩa cho ảnh số"**.

Ứng dụng web nhỏ (Gradio) cho phép tải ảnh lên và so sánh các thuật toán phân đoạn:

| Thuật toán | Loại | Ghi chú |
|---|---|---|
| FCN-ResNet50 | Học sâu | Huấn luyện sẵn, 21 lớp PASCAL VOC |
| DeepLabV3-ResNet50 | Học sâu | Atrous convolution + ASPP |
| DeepLabV3-MobileNetV3 | Học sâu | Nhẹ, nhanh hơn |
| LR-ASPP-MobileNetV3 | Học sâu | Nhẹ nhất, phù hợp thiết bị yếu |
| K-means | Truyền thống | Phân cụm màu trong không gian Lab, không cần huấn luyện |

Kết quả hiển thị gồm: mặt nạ phân đoạn, ảnh chồng mặt nạ, bảng tỉ lệ diện tích từng lớp và thời gian xử lý.

## Yêu cầu

- Python 3.9 trở lên
- Kết nối Internet ở lần chạy đầu tiên (để torchvision tải trọng số huấn luyện sẵn, khoảng 100–170 MB mỗi mô hình)
- GPU không bắt buộc; chương trình tự dùng CUDA nếu có, nếu không sẽ chạy trên CPU

## Cài đặt

```bash
git clone https://github.com/ThanhTai-edu/PhanDoanNguNghia.git
cd PhanDoanNguNghia

# (khuyến nghị) tạo môi trường ảo
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

> Nếu máy có GPU NVIDIA, nên cài PyTorch bản CUDA theo hướng dẫn tại https://pytorch.org/get-started/locally/ trước khi chạy lệnh `pip install` ở trên.

## Chạy chương trình

```bash
python seg_app.py
```

Sau đó mở trình duyệt tại **http://127.0.0.1:7860**.

## Cách sử dụng

1. Tải ảnh lên ở ô **Ảnh đầu vào**.
2. Chọn **Thuật toán** trong danh sách.
3. Với K-means, chỉnh **Số cụm K** (2–10).
4. Chỉnh **Độ trong suốt** của lớp mặt nạ khi chồng lên ảnh.
5. Nhấn **Phân đoạn** và xem kết quả bên phải.

## Các lớp nhận dạng (PASCAL VOC)

nền, máy bay, xe đạp, chim, thuyền, chai, xe buýt, ô tô, mèo, ghế, bò, bàn ăn, chó, ngựa, xe máy, người, chậu cây, cừu, ghế sofa, tàu hỏa, màn hình/TV.

## Ghi chú

- Lần chạy đầu với mỗi mô hình sẽ chậm hơn do phải tải trọng số; các lần sau mô hình được giữ trong bộ nhớ.
- K-means chỉ gom nhóm theo màu nên không gắn nhãn ngữ nghĩa, kết quả hiển thị là "cụm 1", "cụm 2", ...
