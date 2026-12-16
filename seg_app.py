"""
Chương trình thử nghiệm: Phân đoạn ngữ nghĩa ảnh số
Đồ án cơ sở ngành - "Nghiên cứu các thuật toán phân đoạn ngữ nghĩa cho ảnh số"

Chức năng:
  - Tải ảnh lên, chọn thuật toán: FCN-ResNet50, DeepLabV3-ResNet50,
    DeepLabV3-MobileNetV3, LR-ASPP-MobileNetV3 (học sâu, huấn luyện sẵn)
    hoặc K-means (truyền thống, không cần huấn luyện).
  - Hiển thị mặt nạ phân đoạn, ảnh chồng mặt nạ, bảng tỉ lệ diện tích mỗi lớp
    và thời gian xử lý.

Cài đặt:  pip install torch torchvision gradio scikit-learn scikit-image pillow numpy
Chạy:     python seg_app.py   (mở http://127.0.0.1:7860 trên trình duyệt)
Lần chạy đầu tiên, torchvision sẽ tự tải trọng số huấn luyện sẵn (cần Internet).
"""
import time

import numpy as np
import torch
import gradio as gr
from PIL import Image
from skimage import color as skcolor
from sklearn.cluster import KMeans
from torchvision.models import segmentation as seg

# 21 lớp theo chuẩn PASCAL VOC (lớp 0 là nền)
VOC_CLASSES = [
    "nền", "máy bay", "xe đạp", "chim", "thuyền", "chai", "xe buýt", "ô tô",
    "mèo", "ghế", "bò", "bàn ăn", "chó", "ngựa", "xe máy", "người",
    "chậu cây", "cừu", "ghế sofa", "tàu hỏa", "màn hình/TV",
]


def voc_palette(n=256):
    """Bảng màu chuẩn của PASCAL VOC (sinh theo bit của chỉ số lớp)."""
    pal = np.zeros((n, 3), dtype=np.uint8)
    for i in range(n):
        c, r, g, b = i, 0, 0, 0
        for j in range(8):
            r |= ((c >> 0) & 1) << (7 - j)
            g |= ((c >> 1) & 1) << (7 - j)
            b |= ((c >> 2) & 1) << (7 - j)
            c >>= 3
        pal[i] = (r, g, b)
    return pal


PALETTE = voc_palette()

# Tên hiển thị -> (hàm tạo mô hình, bộ trọng số huấn luyện sẵn)
MODELS = {
    "FCN-ResNet50": (seg.fcn_resnet50, seg.FCN_ResNet50_Weights.DEFAULT),
    "DeepLabV3-ResNet50": (seg.deeplabv3_resnet50, seg.DeepLabV3_ResNet50_Weights.DEFAULT),
    "DeepLabV3-MobileNetV3": (seg.deeplabv3_mobilenet_v3_large,
                              seg.DeepLabV3_MobileNet_V3_Large_Weights.DEFAULT),
    "LR-ASPP-MobileNetV3": (seg.lraspp_mobilenet_v3_large,
                            seg.LRASPP_MobileNet_V3_Large_Weights.DEFAULT),
}
ALGORITHMS = list(MODELS) + ["K-means (truyền thống)"]

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
_cache = {}


def load_model(name):
    """Tải mô hình một lần rồi giữ lại trong bộ nhớ đệm."""
    if name not in _cache:
        builder, weights = MODELS[name]
        model = builder(weights=weights).eval().to(DEVICE)
        _cache[name] = (model, weights.transforms())
    return _cache[name]


@torch.no_grad()
def segment_deep(img: Image.Image, name: str) -> np.ndarray:
    """Phân đoạn bằng mô hình học sâu, trả về bản đồ nhãn H×W."""
    model, preprocess = load_model(name)
    x = preprocess(img).unsqueeze(0).to(DEVICE)      # resize 520, chuẩn hóa mean/std
    logits = model(x)["out"]                          # 1 × 21 × h × w
    logits = torch.nn.functional.interpolate(         # đưa về kích thước ảnh gốc
        logits, size=img.size[::-1], mode="bilinear", align_corners=False)
    return logits.argmax(1)[0].cpu().numpy().astype(np.uint8)


def segment_kmeans(img: Image.Image, k: int) -> np.ndarray:
    """Phân cụm K-means theo màu trong không gian Lab (không có ngữ nghĩa)."""
    rgb = np.asarray(img, dtype=np.float32) / 255.0
    lab = skcolor.rgb2lab(rgb).reshape(-1, 3)
    sample = lab[:: max(1, len(lab) // 20000)]       # lấy mẫu để chạy nhanh
    km = KMeans(n_clusters=k, n_init=3, random_state=0).fit(sample)
    return km.predict(lab).reshape(rgb.shape[:2]).astype(np.uint8)


def colorize(mask: np.ndarray, offset: int = 0) -> np.ndarray:
    return PALETTE[mask.astype(np.int32) + offset]


def run(image, algorithm, k, alpha):
    if image is None:
        raise gr.Error("Vui lòng chọn một ảnh.")
    img = Image.fromarray(image).convert("RGB")
    t0 = time.perf_counter()
    if algorithm in MODELS:
        mask = segment_deep(img, algorithm)
        names = VOC_CLASSES
        color_mask = colorize(mask)
    else:
        mask = segment_kmeans(img, int(k))
        names = [f"cụm {i + 1}" for i in range(int(k))]
        color_mask = colorize(mask, offset=1)          # tránh màu đen cho cụm 0
    elapsed = time.perf_counter() - t0

    overlay = (alpha * color_mask + (1 - alpha) * np.asarray(img)).astype(np.uint8)
    ids, counts = np.unique(mask, return_counts=True)
    table = [[names[i], f"{c / mask.size * 100:.2f} %"]
             for i, c in sorted(zip(ids, counts), key=lambda t: -t[1])]
    info = f"Thuật toán: {algorithm} | Thiết bị: {DEVICE} | Thời gian: {elapsed:.2f} giây"
    return color_mask, overlay, table, info


with gr.Blocks(title="Phân đoạn ngữ nghĩa ảnh số") as demo:
    gr.Markdown("## Phân đoạn ngữ nghĩa ảnh số\nChọn ảnh và thuật toán, sau đó nhấn **Phân đoạn**.")
    with gr.Row():
        with gr.Column():
            inp = gr.Image(label="Ảnh đầu vào", type="numpy")
            algo = gr.Dropdown(ALGORITHMS, value="DeepLabV3-ResNet50", label="Thuật toán")
            k = gr.Slider(2, 10, value=4, step=1, label="Số cụm K (chỉ dùng cho K-means)")
            alpha = gr.Slider(0.1, 0.9, value=0.5, label="Độ trong suốt khi chồng mặt nạ")
            btn = gr.Button("Phân đoạn", variant="primary")
        with gr.Column():
            out_mask = gr.Image(label="Mặt nạ phân đoạn")
            out_overlay = gr.Image(label="Ảnh chồng mặt nạ")
            out_table = gr.Dataframe(headers=["Lớp", "Tỉ lệ diện tích"], label="Thống kê")
            out_info = gr.Textbox(label="Thông tin")
    btn.click(run, [inp, algo, k, alpha], [out_mask, out_overlay, out_table, out_info])

if __name__ == "__main__":
    demo.launch()
