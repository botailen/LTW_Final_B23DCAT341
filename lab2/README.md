# Lab 2: Appserver and Database - Photo Sharing Backend

Học phần: Phát triển ứng dụng Web (CS142 Photo Sharing Application)  
Sinh viên: Dương Anh Vũ - B23DCAT341  

---

## 1. Cấu trúc thư mục (Directory Structure)

```
lab2/
├── db/
│   ├── dbConnect.js       # Kết nối Mongoose tới MongoDB (hỗ trợ Local và MongoDB Atlas qua .env)
│   ├── userModel.js       # Mongoose Schema & Model cho User (users collection)
│   ├── photoModel.js      # Mongoose Schema & Model cho Photo & Comment (photos collection)
│   ├── schemaInfo.js      # Mongoose Schema & Model cho SchemaInfo
│   └── dbLoad.js          # Script nạp dữ liệu mẫu ban đầu từ models.js vào MongoDB
├── images/                # Chứa hình ảnh các bức ảnh phục vụ API static
├── modelData/
│   └── models.js          # Dữ liệu mô hình chuẩn
├── .env                   # Cấu hình PORT và MONGO_URL (Local hoặc MongoDB Atlas)
├── .env.example           # File mẫu biến môi trường
├── package.json           # Danh sách dependencies (express, mongoose, cors, dotenv, ...)
├── server.js              # Express app server chính cung cấp toàn bộ REST API
├── webServer.js           # Alias chạy server.js
├── test_endpoints.js      # Script kiểm thử tự động toàn bộ 28 tiêu chí API
└── README.md              # Hướng dẫn chi tiết
```

---

## 2. Hướng dẫn cài đặt và khởi chạy (How to Run)

### Bước 1: Cài đặt thư viện dependencies
Tại thư mục `lab2`, mở terminal / PowerShell và chạy:
```bash
npm install
```

### Bước 2: Cấu hình MongoDB (Local hoặc MongoDB Atlas)
Mặc định trong file `.env`:
- Kết nối Local: `MONGO_URL=mongodb://127.0.0.1:27017/photo_sharing`
- Kết nối **MongoDB Atlas**:
  1. Đăng nhập vào [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
  2. Tạo cluster miễn phí (M0 Sandbox).
  3. Vào phần **Database Access**, tạo User & Password.
  4. Vào phần **Network Access**, thêm IP `0.0.0.0/0` (Allow Access from Anywhere).
  5. Chọn **Connect** -> **Drivers (Node.js)** và copy connection string.
  6. Điền vào file `.env`:
     ```env
     PORT=3001
     MONGO_URL=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/photo_sharing?retryWrites=true&w=majority
     ```

### Bước 3: Nạp dữ liệu vào Database
Khi MongoDB đã sẵn sàng, nạp dữ liệu từ `models.js` vào cơ sở dữ liệu:
```bash
node ./db/dbLoad.js
```
Script sẽ tự động dọn dẹp dữ liệu cũ và nạp danh sách 6 users, 12 photos cùng các comments tương ứng và schema version.

### Bước 4: Khởi động Web Server
Chạy lệnh:
```bash
npm start
```
(hoặc `node server.js`)
Server sẽ lắng nghe tại cổng `http://localhost:3001`.

---

## 3. Danh sách REST API đã xây dựng

### Problem 1: Backend API (40 điểm)
- `GET /test/info`  
  Trả về thông tin SchemaInfo (`_id`, `version`, `load_date_time`, `__v`).

- `GET /user/list`  
  Trả về danh sách người dùng cho thanh điều hướng bên cạnh (sidebar).  
  *Chỉ trả về các trường tối thiểu cần thiết:* `_id`, `first_name`, `last_name` (sử dụng projection).

- `GET /user/:id`  
  Trả về chi tiết người dùng (`_id`, `first_name`, `last_name`, `location`, `description`, `occupation`).  
  *Xử lý lỗi:* Nếu `id` không hợp lệ hoặc không tìm thấy user, trả về HTTP status **400** cùng thông báo lỗi chi tiết.

- `GET /photosOfUser/:id`  
  Trả về toàn bộ ảnh của người dùng có `_id` là `id`.  
  Mỗi phần tử ảnh gồm: `_id`, `user_id`, `file_name`, `date_time`, `comments`.  
  Trong mảng `comments`, mỗi comment chứa: `_id`, `comment`, `date_time`, và đối tượng `user` (`_id`, `first_name`, `last_name`).  
  *Xử lý lỗi:* Nếu `id` không hợp lệ hoặc user không tồn tại, trả về HTTP status **400**.

### Problem 2: Tích hợp Frontend gọi API qua fetchModel (10 điểm)
- Đã cài đặt hàm `fetchModel(url)` trong `src/lib/fetchModelData.js` trả về Promise chứa `{ data }`.
- Đã cập nhật các components:
  - `components/UserList/index.jsx` gọi `fetchModel("/user/list")`.
  - `components/UserDetail/index.jsx` gọi `fetchModel("/user/" + userId)`.
  - `components/UserPhotos/index.jsx` gọi `fetchModel("/photosOfUser/" + userId)` và `fetchModel("/user/" + userId)`.
  - `components/TopBar/index.jsx` gọi `fetchModel("/user/" + userId)` để hiển thị ngữ cảnh động.

### Extra Credit: Điểm cộng nâng cao (10 điểm)
1. **Count Bubbles trên thanh điều hướng (UserList):**
   - API `GET /user/counts`: Tổng hợp số lượng ảnh và số lượng bình luận của mỗi người dùng trong toàn hệ thống.
   - Hiển thị 2 bong bóng đếm cạnh mỗi tên user:
     - **Bong bóng màu xanh lá (Green bubble)**: Đếm số lượng ảnh user đã đăng.
     - **Bong bóng màu đỏ (Red bubble)**: Đếm số lượng bình luận user đã viết.
2. **View xem toàn bộ bình luận của User (UserComments):**
   - API `GET /commentsOfUser/:id`: Lấy danh sách tất cả các bình luận do người dùng đó tạo trên tất cả các bức ảnh.
   - Khi click vào bong bóng màu đỏ (comment count bubble), ứng dụng chuyển sang view `/comments/:userId` (`UserComments` component).
   - View hiển thị ảnh thumbnail nhỏ của bức ảnh được bình luận, nội dung bình luận, ngày giờ bình luận.
   - Khi bấm vào bức ảnh hoặc bình luận, hệ thống chuyển sang view chi tiết ảnh `/photos/:photoUserId`.

---

## 4. Kiểm thử tự động (Automated Testing)

Chạy file kiểm thử:
```bash
node test_endpoints.js
```
Kết quả kiểm thử 28/28 tiêu chí đều **PASS**:
- Kiểm tra tính đúng đắn cấu trúc dữ liệu trả về của `/test/info`, `/user/list`, `/user/:id`, `/photosOfUser/:id`.
- Kiểm tra không để lộ các thuộc tính không cần thiết (projection fields).
- Kiểm tra mã lỗi HTTP 400 đối với `id` sai định dạng và `id` không tồn tại.
- Kiểm tra các tính năng Extra Credit (`/user/counts` và `/commentsOfUser/:id`).
