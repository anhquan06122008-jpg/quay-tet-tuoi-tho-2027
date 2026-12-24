// Centralized SQLite database layer for Quẩy Tết Tuổi Thơ 2027 (Member, Admin, Schedule, Attendance, Experience, Audit).
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword, verifyPassword } = require('./auth.cjs');

const DEFAULT_SCHEDULES = [
  { start_time: '08:00', end_time: '09:30', title: 'Mở cửa Check-in & Nhận Sổ Thông Hành', description: 'Đón sinh viên và khách tham dự tại ĐH FPT TP.HCM, quét QR Check-in và nhận Sổ Thông Hành săn Ấn.', category: 'Sảnh tầng trệt', sort_order: 1 },
  { start_time: '09:30', end_time: '12:00', title: 'Khai hội 4 Trạm Xuân toàn Campus', description: 'Mở cửa đồng loạt Tiệm Tạp Hóa & Workshop, Sân Đình Dân Gian, Phố Ông Đồ Gen Z và trải nghiệm tự do Đấu Trường AI.', category: 'Sân trường, Sảnh trệt & Các lầu', sort_order: 2 },
  { start_time: '12:00', end_time: '13:30', title: 'Nghỉ trưa, Ăn vặt & Check-in Photobooth', description: 'Khung giờ nghỉ ngơi, giao lưu tự do, chụp ảnh Tết 90s cùng hội bạn và nạp năng lượng cho phiên chiều.', category: 'Sảnh trệt & Hành lang các lầu', sort_order: 3 },
  { start_time: '13:30', end_time: '17:30', title: 'Đấu Trường AI: Giải Speedrun Mario Đại Náo Năm Dê', description: 'Thi đấu cá nhân và tính giờ qua màn bằng Webcam Google Teachable Machine, tìm ra Top 3 "Chiến Thần Khai Xuân" nhanh nhất.', category: 'Phòng Lab / Hội trường tầng trên', sort_order: 4 },
  { start_time: '17:30', end_time: '18:00', title: 'Tổng kết Sổ Thông Hành & Đổi quà', description: 'Đóng các trạm trên lầu, quy đổi dấu ấn lấy quà Tết và tập trung ra khu vực sân khấu chính ngoài sân trường.', category: 'Sảnh trệt & Sân trường', sort_order: 5 },
  { start_time: '18:00', end_time: '21:00', title: 'Múa Lân Khai Xuân & Đêm Nhạc Sinh Viên', description: 'Múa Lân khai màn, biểu diễn Acoustic / Live Band sinh viên, trao giải Đấu Trường AI và Check-out kết thúc sự kiện.', category: 'Sân khấu chính – Sân trường', sort_order: 6 }
];

function nowIso() {
  return new Date().toISOString();
}

function safeJsonParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}

function createDatabase(opts = {}) {
  const dbPath = opts.dbPath || path.join(__dirname, '..', 'data', 'event.db');
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('ADMIN', 'MEMBER')),
      email TEXT UNIQUE NOT NULL,
      student_id TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      package_type TEXT NOT NULL DEFAULT 'full',
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS member_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT 'system'
    );

    CREATE TABLE IF NOT EXISTS experience_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activities TEXT NOT NULL DEFAULT '[]',
      games_played TEXT NOT NULL DEFAULT '[]',
      areas_visited TEXT NOT NULL DEFAULT '[]',
      memorable_moments TEXT NOT NULL DEFAULT '',
      personal_notes TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL DEFAULT 5,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT 'system'
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'REGISTERED' CHECK(status IN ('REGISTERED', 'CHECKED_IN', 'CHECKED_OUT')),
      check_in_at TEXT,
      check_out_at TEXT,
      updated_by TEXT NOT NULL DEFAULT 'system',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS event_schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Hoạt động',
      sort_order INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
  `);

  // Seed default event schedule once if empty
  const schedCount = db.prepare('SELECT COUNT(*) AS c FROM event_schedules').get().c;
  if (schedCount === 0) {
    const ins = db.prepare('INSERT INTO event_schedules (start_time, end_time, title, description, category, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const ts = nowIso();
    for (const s of DEFAULT_SCHEDULES) {
      ins.run(s.start_time, s.end_time, s.title, s.description, s.category, s.sort_order, ts);
    }
  }

  // Secure Admin bootstrap (never hardcoded plaintext password in source!)
  let bootstrapInfo = null;
  const adminRow = db.prepare("SELECT id, email FROM users WHERE role = 'ADMIN' LIMIT 1").get();
  if (!adminRow) {
    const adminEmail = (opts.adminEmail || process.env.ADMIN_EMAIL || 'admin@quaytet2027.local').trim().toLowerCase();
    const envPass = opts.adminPassword || process.env.ADMIN_PASSWORD;
    const initialPass = envPass && envPass.length >= 6 ? envPass : crypto.randomBytes(9).toString('base64url');
    const { salt, hash } = hashPassword(initialPass);
    const ts = nowIso();
    db.prepare(`
      INSERT INTO users (member_code, role, email, student_id, full_name, password_hash, salt, package_type, status, created_at, updated_at)
      VALUES (?, 'ADMIN', ?, 'ADMIN-001', 'Ban Điều Phối Sự Kiện', ?, ?, 'admin', 'ACTIVE', ?, ?)
    `).run('ADMIN-2027-001', adminEmail, hash, salt, ts, ts);
    bootstrapInfo = { email: adminEmail, generatedPassword: envPass ? null : initialPass };
  }

  function logAudit(actor, action, targetType, targetId, details = {}) {
    db.prepare(`
      INSERT INTO audit_logs (actor_id, actor_role, action, target_type, target_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(actor?.id || null, actor?.role || 'SYSTEM', action, targetType, String(targetId), JSON.stringify(details), nowIso());
  }

  function formatMember(row) {
    if (!row) return null;
    return {
      id: row.id,
      memberCode: row.member_code,
      role: row.role,
      email: row.email,
      studentId: row.student_id,
      fullName: row.full_name,
      packageType: row.package_type,
      accountStatus: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      profile: {
        phone: row.phone || '',
        notes: row.profile_notes || '',
        version: row.profile_version || 1,
        updatedAt: row.profile_updated_at || row.updated_at,
        updatedBy: row.profile_updated_by || 'system'
      },
      attendance: {
        status: row.att_status || 'REGISTERED',
        checkInAt: row.check_in_at || null,
        checkOutAt: row.check_out_at || null,
        updatedBy: row.att_updated_by || 'system',
        updatedAt: row.att_updated_at || row.updated_at
      },
      experience: {
        activities: safeJsonParse(row.activities, []),
        gamesPlayed: safeJsonParse(row.games_played, []),
        areasVisited: safeJsonParse(row.areas_visited, []),
        memorableMoments: row.memorable_moments || '',
        personalNotes: row.personal_notes || '',
        rating: Number(row.rating) || 5,
        version: row.exp_version || 1,
        updatedAt: row.exp_updated_at || row.updated_at,
        updatedBy: row.exp_updated_by || 'system'
      }
    };
  }

  const MEMBER_SELECT = `
    SELECT u.id, u.member_code, u.role, u.email, u.student_id, u.full_name, u.package_type, u.status, u.created_at, u.updated_at,
           p.phone, p.notes AS profile_notes, p.version AS profile_version, p.updated_at AS profile_updated_at, p.updated_by AS profile_updated_by,
           a.status AS att_status, a.check_in_at, a.check_out_at, a.updated_by AS att_updated_by, a.updated_at AS att_updated_at,
           e.activities, e.games_played, e.areas_visited, e.memorable_moments, e.personal_notes, e.rating, e.version AS exp_version, e.updated_at AS exp_updated_at, e.updated_by AS exp_updated_by
    FROM users u
    LEFT JOIN member_profiles p ON p.user_id = u.id
    LEFT JOIN attendance_records a ON a.user_id = u.id
    LEFT JOIN experience_logs e ON e.user_id = u.id
  `;

  function getUserById(id) {
    const row = db.prepare(`${MEMBER_SELECT} WHERE u.id = ?`).get(id);
    return formatMember(row);
  }

  function registerMember({ fullName, studentId, email, password, packageType }) {
    const cleanName = String(fullName || '').trim();
    const cleanSid = String(studentId || '').trim().toUpperCase();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPkg = packageType === 'stations' ? 'stations' : 'full';
    if (cleanName.length < 2) return { error: 'Họ và tên phải có ít nhất 2 ký tự.', status: 400 };
    if (!/^[A-Z0-9_-]{4,20}$/.test(cleanSid)) return { error: 'Mã số sinh viên (MSSV) không hợp lệ (4–20 ký tự chữ/số, ví dụ SE180123).', status: 400 };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { error: 'Địa chỉ email không hợp lệ.', status: 400 };
    if (String(password || '').length < 6) return { error: 'Mật khẩu phải có ít nhất 6 ký tự.', status: 400 };

    const dup = db.prepare('SELECT id, email, student_id FROM users WHERE email = ? OR student_id = ?').get(cleanEmail, cleanSid);
    if (dup) {
      return {
        error: dup.email === cleanEmail ? 'Email này đã được đăng ký.' : 'Mã số sinh viên (MSSV) này đã được đăng ký.',
        status: 409
      };
    }

    const { salt, hash } = hashPassword(password);
    const ts = nowIso();
    const count = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'MEMBER'").get().c + 1;
    const memberCode = `QTTT-2027-${String(count).padStart(4, '0')}`;

    const info = db.prepare(`
      INSERT INTO users (member_code, role, email, student_id, full_name, password_hash, salt, package_type, status, created_at, updated_at)
      VALUES (?, 'MEMBER', ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `).run(memberCode, cleanEmail, cleanSid, cleanName, hash, salt, cleanPkg, ts, ts);
    const uid = Number(info.lastInsertRowid);

    db.prepare(`INSERT INTO member_profiles (user_id, phone, notes, version, updated_at, updated_by) VALUES (?, '', '', 1, ?, 'member')`).run(uid, ts);
    db.prepare(`INSERT INTO attendance_records (user_id, status, updated_by, updated_at) VALUES (?, 'REGISTERED', 'member', ?)`).run(uid, ts);
    db.prepare(`INSERT INTO experience_logs (user_id, activities, games_played, areas_visited, memorable_moments, personal_notes, rating, version, updated_at, updated_by) VALUES (?, '[]', '[]', '[]', '', '', 5, 1, ?, 'member')`).run(uid, ts);

    logAudit({ id: uid, role: 'MEMBER' }, 'REGISTER', 'user', uid, { memberCode, studentId: cleanSid, packageType: cleanPkg });
    return { user: getUserById(uid) };
  }

  function authenticate(identifier, password) {
    const idClean = String(identifier || '').trim();
    if (!idClean || !password) return null;
    const row = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR UPPER(student_id) = UPPER(?) LIMIT 1').get(idClean, idClean);
    if (!row) return null;
    if (!verifyPassword(password, row.salt, row.password_hash)) return null;
    return getUserById(row.id);
  }

  function changePassword(userId, currentPassword, newPassword) {
    if (String(newPassword || '').length < 6) return { error: 'Mật khẩu mới phải có ít nhất 6 ký tự.', status: 400 };
    const row = db.prepare('SELECT id, role, salt, password_hash FROM users WHERE id = ?').get(userId);
    if (!row) return { error: 'Không tìm thấy tài khoản.', status: 404 };
    if (!verifyPassword(currentPassword, row.salt, row.password_hash)) {
      return { error: 'Mật khẩu hiện tại không chính xác.', status: 401 };
    }
    const { salt, hash } = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, salt = ?, updated_at = ? WHERE id = ?').run(hash, salt, nowIso(), userId);
    logAudit({ id: row.id, role: row.role }, 'CHANGE_PASSWORD', 'user', userId, {});
    return { ok: true };
  }

  function checkIn(userId, actor) {
    const cur = db.prepare('SELECT status, check_in_at FROM attendance_records WHERE user_id = ?').get(userId);
    if (!cur) return { error: 'Không tìm thấy hồ sơ tham dự.', status: 404 };
    if (cur.status === 'CHECKED_IN') return { error: 'Thành viên đã Check-in trước đó.', status: 409, user: getUserById(userId) };
    if (cur.status === 'CHECKED_OUT') return { error: 'Thành viên đã Check-out kết thúc sự kiện.', status: 409, user: getUserById(userId) };
    const ts = nowIso();
    const by = actor.role === 'ADMIN' ? `admin:${actor.email}` : 'member';
    db.prepare(`UPDATE attendance_records SET status = 'CHECKED_IN', check_in_at = ?, updated_by = ?, updated_at = ? WHERE user_id = ?`).run(ts, by, ts, userId);
    db.prepare('UPDATE users SET updated_at = ? WHERE id = ?').run(ts, userId);
    logAudit(actor, actor.role === 'ADMIN' ? 'ADMIN_CHECK_IN' : 'MEMBER_CHECK_IN', 'attendance', userId, { checkInAt: ts });
    return { user: getUserById(userId) };
  }

  function checkOut(userId, actor) {
    const cur = db.prepare('SELECT status, check_out_at FROM attendance_records WHERE user_id = ?').get(userId);
    if (!cur) return { error: 'Không tìm thấy hồ sơ tham dự.', status: 404 };
    if (cur.status === 'REGISTERED') return { error: 'Cần hoàn thành Check-in trước khi Check-out.', status: 400 };
    if (cur.status === 'CHECKED_OUT') return { error: 'Thành viên đã Check-out rồi, không thể Check-out nhiều lần.', status: 409, user: getUserById(userId) };
    const ts = nowIso();
    const by = actor.role === 'ADMIN' ? `admin:${actor.email}` : 'member';
    db.prepare(`UPDATE attendance_records SET status = 'CHECKED_OUT', check_out_at = ?, updated_by = ?, updated_at = ? WHERE user_id = ?`).run(ts, by, ts, userId);
    db.prepare('UPDATE users SET updated_at = ? WHERE id = ?').run(ts, userId);
    logAudit(actor, actor.role === 'ADMIN' ? 'ADMIN_CHECK_OUT' : 'MEMBER_CHECK_OUT', 'attendance', userId, { checkOutAt: ts });
    return { user: getUserById(userId) };
  }

  function sanitizeArray(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(x => String(x || '').trim()).filter(Boolean).slice(0, 20);
  }

  function updateExperience(userId, payload, expectedVersion, actor) {
    const cur = db.prepare('SELECT version FROM experience_logs WHERE user_id = ?').get(userId);
    if (!cur) return { error: 'Không tìm thấy nhật ký trải nghiệm.', status: 404 };
    if (expectedVersion != null && Number(expectedVersion) !== cur.version) {
      return { conflict: true, status: 409, error: 'Dữ liệu đã được cập nhật bởi phiên khác. Vui lòng tải dữ liệu mới nhất trước khi lưu.', latest: getUserById(userId) };
    }
    const ts = nowIso();
    const by = actor.role === 'ADMIN' ? `admin:${actor.email}` : 'member';
    const rating = Math.max(1, Math.min(5, Math.round(Number(payload.rating) || 5)));
    db.prepare(`
      UPDATE experience_logs
      SET activities = ?, games_played = ?, areas_visited = ?, memorable_moments = ?, personal_notes = ?, rating = ?, version = version + 1, updated_at = ?, updated_by = ?
      WHERE user_id = ?
    `).run(
      JSON.stringify(sanitizeArray(payload.activities)),
      JSON.stringify(sanitizeArray(payload.gamesPlayed)),
      JSON.stringify(sanitizeArray(payload.areasVisited)),
      String(payload.memorableMoments || '').trim().slice(0, 1000),
      String(payload.personalNotes || '').trim().slice(0, 1000),
      rating, ts, by, userId
    );
    db.prepare('UPDATE users SET updated_at = ? WHERE id = ?').run(ts, userId);
    logAudit(actor, actor.role === 'ADMIN' ? 'ADMIN_UPDATE_EXPERIENCE' : 'MEMBER_UPDATE_EXPERIENCE', 'experience_log', userId, { newVersion: cur.version + 1 });
    return { user: getUserById(userId) };
  }

  function updateMemberByAdmin(userId, payload, expectedVersion, adminActor) {
    const curUser = getUserById(userId);
    if (!curUser || curUser.role !== 'MEMBER') return { error: 'Không tìm thấy thành viên.', status: 404 };
    if (expectedVersion != null && Number(expectedVersion) !== curUser.experience.version) {
      return { conflict: true, status: 409, error: 'Hồ sơ vừa được thành viên hoặc Admin khác cập nhật. Hãy tải lại dữ liệu mới nhất.', latest: curUser };
    }
    const ts = nowIso();
    const by = `admin:${adminActor.email}`;
    const fullName = payload.fullName != null ? String(payload.fullName).trim() : curUser.fullName;
    const packageType = payload.packageType === 'stations' ? 'stations' : (payload.packageType === 'full' ? 'full' : curUser.packageType);
    const accountStatus = ['ACTIVE', 'SUSPENDED'].includes(payload.accountStatus) ? payload.accountStatus : curUser.accountStatus;
    if (fullName.length < 2) return { error: 'Họ và tên không hợp lệ.', status: 400 };

    db.prepare('UPDATE users SET full_name = ?, package_type = ?, status = ?, updated_at = ? WHERE id = ?').run(fullName, packageType, accountStatus, ts, userId);
    if (payload.phone !== undefined || payload.notes !== undefined) {
      db.prepare('UPDATE member_profiles SET phone = ?, notes = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE user_id = ?').run(
        payload.phone !== undefined ? String(payload.phone).trim().slice(0, 30) : curUser.profile.phone,
        payload.notes !== undefined ? String(payload.notes).trim().slice(0, 1000) : curUser.profile.notes,
        ts, by, userId
      );
    }
    if (payload.experience && typeof payload.experience === 'object') {
      const res = updateExperience(userId, payload.experience, expectedVersion, adminActor);
      if (res.error) return res;
    } else {
      // Still bump experience version if admin saved member record so concurrent edits detect change
      db.prepare('UPDATE experience_logs SET version = version + 1, updated_at = ?, updated_by = ? WHERE user_id = ?').run(ts, by, userId);
    }
    logAudit(adminActor, 'ADMIN_UPDATE_MEMBER', 'user', userId, { fullName, packageType, accountStatus });
    return { user: getUserById(userId) };
  }

  function listMembers({ q = '', status = 'ALL' } = {}) {
    let sql = `${MEMBER_SELECT} WHERE u.role = 'MEMBER'`;
    const params = [];
    if (status && status !== 'ALL') {
      sql += ' AND a.status = ?';
      params.push(status);
    }
    if (q && q.trim()) {
      const like = `%${q.trim().toLowerCase()}%`;
      sql += ' AND (LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.student_id) LIKE ? OR LOWER(u.member_code) LIKE ?)';
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY u.id DESC';
    return db.prepare(sql).all(...params).map(formatMember);
  }

  function getStats() {
    const total = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'MEMBER'").get().c;
    const checkedIn = db.prepare("SELECT COUNT(*) AS c FROM attendance_records WHERE status = 'CHECKED_IN'").get().c;
    const checkedOut = db.prepare("SELECT COUNT(*) AS c FROM attendance_records WHERE status = 'CHECKED_OUT'").get().c;
    const notCheckedIn = db.prepare("SELECT COUNT(*) AS c FROM attendance_records WHERE status = 'REGISTERED'").get().c;
    return { total, checkedIn, checkedOut, notCheckedIn, checkedInTotal: checkedIn + checkedOut };
  }

  // Event Schedules CRUD
  function listSchedules() {
    return db.prepare('SELECT id, start_time, end_time, title, description, category, sort_order, updated_at FROM event_schedules ORDER BY sort_order ASC, id ASC').all();
  }

  function createSchedule(item, actor) {
    const title = String(item.title || '').trim();
    const startTime = String(item.start_time || '').trim();
    const endTime = String(item.end_time || '').trim();
    if (!title || !startTime) return { error: 'Vui lòng nhập thời gian bắt đầu và tên hoạt động.', status: 400 };
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM event_schedules').get().m;
    const ts = nowIso();
    const info = db.prepare('INSERT INTO event_schedules (start_time, end_time, title, description, category, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      startTime, endTime || startTime, title, String(item.description || '').trim(), String(item.category || 'Hoạt động').trim(), maxOrder + 1, ts
    );
    logAudit(actor, 'SCHEDULE_CREATE', 'event_schedule', info.lastInsertRowid, { title, startTime });
    return { schedules: listSchedules() };
  }

  function updateSchedule(id, item, actor) {
    const cur = db.prepare('SELECT * FROM event_schedules WHERE id = ?').get(id);
    if (!cur) return { error: 'Không tìm thấy mục lịch trình.', status: 404 };
    const title = String(item.title != null ? item.title : cur.title).trim();
    const startTime = String(item.start_time != null ? item.start_time : cur.start_time).trim();
    const endTime = String(item.end_time != null ? item.end_time : cur.end_time).trim();
    if (!title || !startTime) return { error: 'Thời gian bắt đầu và tên hoạt động không được để trống.', status: 400 };
    db.prepare('UPDATE event_schedules SET start_time = ?, end_time = ?, title = ?, description = ?, category = ?, updated_at = ? WHERE id = ?').run(
      startTime, endTime, title,
      String(item.description != null ? item.description : cur.description).trim(),
      String(item.category != null ? item.category : cur.category).trim(),
      nowIso(), id
    );
    logAudit(actor, 'SCHEDULE_UPDATE', 'event_schedule', id, { title, startTime });
    return { schedules: listSchedules() };
  }

  function deleteSchedule(id, actor) {
    const cur = db.prepare('SELECT id, title FROM event_schedules WHERE id = ?').get(id);
    if (!cur) return { error: 'Không tìm thấy mục lịch trình.', status: 404 };
    db.prepare('DELETE FROM event_schedules WHERE id = ?').run(id);
    logAudit(actor, 'SCHEDULE_DELETE', 'event_schedule', id, { title: cur.title });
    return { schedules: listSchedules() };
  }

  function reorderSchedules(orderedIds, actor) {
    if (!Array.isArray(orderedIds) || !orderedIds.length) return { error: 'Danh sách sắp xếp không hợp lệ.', status: 400 };
    const upd = db.prepare('UPDATE event_schedules SET sort_order = ?, updated_at = ? WHERE id = ?');
    const ts = nowIso();
    orderedIds.forEach((id, idx) => upd.run(idx + 1, ts, Number(id)));
    logAudit(actor, 'SCHEDULE_REORDER', 'event_schedule', 'all', { orderedIds });
    return { schedules: listSchedules() };
  }

  function listAuditLogs(limit = 100) {
    const rows = db.prepare('SELECT id, actor_id, actor_role, action, target_type, target_id, details, created_at FROM audit_logs ORDER BY id DESC LIMIT ?').all(limit);
    return rows.map(r => ({ ...r, details: safeJsonParse(r.details, {}) }));
  }

  return {
    db,
    bootstrapInfo,
    getUserById,
    registerMember,
    authenticate,
    changePassword,
    checkIn,
    checkOut,
    updateExperience,
    updateMemberByAdmin,
    listMembers,
    getStats,
    listSchedules,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    reorderSchedules,
    listAuditLogs,
    close: () => db.close()
  };
}

module.exports = { createDatabase };
