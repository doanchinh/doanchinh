# Danh sách nhạc

Trang thử phát nhạc nền khi mở và khi rê chuột vào trái tim. Nếu trình duyệt chặn tự phát, hãy nhấp hoặc chạm vào trái tim. Với bàn phím, dùng Tab để chọn trái tim rồi nhấn Enter hoặc phím cách.

## Thêm bài cho người truy cập GitHub Pages

1. Chép các tệp bạn có quyền chia sẻ vào thư mục `playlist/`.
2. Mở `playlist/tracks.js` và điền tên tệp theo thứ tự phát, đúng cả chữ hoa, chữ thường và phần mở rộng.

```js
window.playlistFiles = [
  "Bai hat 01.mp3",
  "Bai hat 02.mp4",
];
```

3. Khi triển khai, đưa cả tệp nhạc và `playlist/tracks.js` lên GitHub Pages cùng trang web. Không cần bước build. Các tệp trên trang công khai có thể được tải xuống.

Danh sách dùng tên tệp đã khai báo vì trang tĩnh không tự đọc được nội dung thư mục. Với MP4, hãy chọn tệp có luồng âm thanh mà trình duyệt hỗ trợ.
