-- =====================================================================
-- DỮ LIỆU MẪU CHỈ DÙNG CHO MÔI TRƯỜNG DEV (profile "dev"). KHÔNG chạy ở production.
-- Mật khẩu tất cả tài khoản mẫu: Password1  (băm bcrypt cost 10 bằng pgcrypto)
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO account (email, phone, password_hash, role) VALUES
 ('admin@fithub.vn',   '0900000001', crypt('Password1', gen_salt('bf', 10)), 'ADMIN'),
 ('staff@fithub.vn',   '0900000002', crypt('Password1', gen_salt('bf', 10)), 'STAFF'),
 ('pt.nguyen@fithub.vn','0900000011', crypt('Password1', gen_salt('bf', 10)), 'PT'),
 ('pt.yen@fithub.vn',  '0900000012', crypt('Password1', gen_salt('bf', 10)), 'PT'),
 ('pt.bao@fithub.vn',  '0900000013', crypt('Password1', gen_salt('bf', 10)), 'PT'),
 ('member1@fithub.vn', '0900000101', crypt('Password1', gen_salt('bf', 10)), 'MEMBER'),
 ('member2@fithub.vn', '0900000102', crypt('Password1', gen_salt('bf', 10)), 'MEMBER');

INSERT INTO pt_profile (account_id, full_name, avatar, bio, specialties, gender, price, rating, reviews_count, experience_years)
SELECT a.id, v.full_name, v.avatar, v.bio, v.specialties, v.gender, v.price, v.rating, v.reviews, v.exp
FROM (VALUES
 ('pt.nguyen@fithub.vn', 'Nguyễn Chí Nguyên', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop',
  'Chứng chỉ CPT NASM quốc tế. Chuyên gia xây dựng giáo án thể hình và tăng cơ giảm mỡ chuẩn khoa học.',
  ARRAY['Gym','Strength','Tăng cơ'], 'MALE', 350000, 4.9, 128, 6),
 ('pt.yen@fithub.vn', 'Lê Hoàng Yến', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop',
  'Huấn luyện viên Yoga 500h Yoga Alliance. Phục hồi chức năng cột sống và cải thiện độ dẻo dai cơ thể.',
  ARRAY['Yoga','Pilates','Cardio'], 'FEMALE', 300000, 4.8, 94, 5),
 ('pt.bao@fithub.vn', 'Trần Quốc Bảo', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop',
  'Cựu vận động viên điền kinh. Tập trung vào sức bền tim mạch, cải thiện trao đổi chất và đốt mỡ cao tốc.',
  ARRAY['HIIT','Cardio','Giảm cân'], 'MALE', 400000, 4.9, 110, 8)
) AS v(email, full_name, avatar, bio, specialties, gender, price, rating, reviews, exp)
JOIN account a ON a.email = v.email;

INSERT INTO member_profile (account_id, full_name)
SELECT id, CASE email WHEN 'member1@fithub.vn' THEN 'Nguyễn Văn A' ELSE 'Trần Thị B' END
FROM account WHERE role = 'MEMBER';

INSERT INTO membership_plan (name, price, duration_days, pt_sessions, benefits, terms, featured) VALUES
 ('Gói Cơ Bản (Basic)', 499000, 30, 2,
  ARRAY['Truy cập mọi máy tập Gym','Tủ đồ & phòng tắm nóng lạnh','Tặng 2 buổi hướng dẫn với PT'],
  'Không hoàn tiền sau kích hoạt. Kích hoạt trong vòng 7 ngày kể từ lúc thanh toán.', FALSE),
 ('Gói Tiêu Chuẩn (Pro)', 1299000, 90, 10,
  ARRAY['Toàn quyền phòng Gym, Yoga, Cardio','10 buổi tập chuyên sâu 1-1 với PT','Đo chỉ số InBody miễn phí hàng tháng'],
  'Được bảo lưu tối đa 14 ngày nếu có giấy bác sĩ.', TRUE),
 ('Gói Cao Cấp (VIP)', 3899000, 365, 30,
  ARRAY['Sử dụng toàn bộ dịch vụ & phòng xông hơi','30 buổi huấn luyện cá nhân cao cấp','Khăn tập & nước bù khoáng miễn phí'],
  'Áp dụng toàn hệ thống FitHub trên toàn quốc.', FALSE);

-- member1: gói Pro đang hoạt động (8/10 buổi còn lại)
INSERT INTO member_membership (member_id, plan_id, start_date, end_date, total_pt_sessions, remaining_pt_sessions, status)
SELECT a.id, p.id, CURRENT_DATE - 20, CURRENT_DATE + 70, 10, 8, 'ACTIVE'
FROM account a, membership_plan p
WHERE a.email = 'member1@fithub.vn' AND p.name LIKE 'Gói Tiêu Chuẩn%';

INSERT INTO payment_invoice (membership_id, amount, method, paid_at)
SELECT mm.id, 1299000, 'SIMULATED', now() - interval '20 days' FROM member_membership mm;

-- Lịch PT: 14 ngày tới, khung 30 phút 08:00-18:00; nghỉ Chủ nhật, nghỉ trưa 12:00-14:00 (khóa)
INSERT INTO pt_schedule (pt_id, work_date, start_time, end_time, is_blocked)
SELECT p.account_id,
       d.day,
       slot.t,
       slot.t + interval '30 minutes',
       (EXTRACT(DOW FROM d.day) = 0) OR (slot.t >= TIME '12:00' AND slot.t < TIME '14:00')
FROM pt_profile p
CROSS JOIN (SELECT (CURRENT_DATE + n)::date AS day FROM generate_series(0, 13) AS n) d
CROSS JOIN (SELECT TIME '08:00' + n * interval '30 minutes' AS t FROM generate_series(0, 19) AS n) slot;
