// Shared Supabase Cloud API & Realtime client for Quẩy Tết Tuổi Thơ 2027 (works directly on GitHub Pages + localhost).
'use strict';

(function () {
  const SUPABASE_URL = 'https://xnaelreumzrveabvsemq.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_CcKQX9hV1u4uUeB-_r-m1Q_GYrXx_z2';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('Supabase JS SDK not loaded.');
    return;
  }

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false
    }
  });

  function mapAuthError(msg) {
    const s = String(msg || '').toLowerCase();
    if (s.includes('invalid login credentials')) return 'Email/MSSV hoặc mật khẩu không chính xác.';
    if (s.includes('already registered')) return 'Email này đã được đăng ký trước đó.';
    if (s.includes('password should be at least')) return 'Mật khẩu phải có ít nhất 6 ký tự.';
    if (s.includes('email rate limit')) return 'Thao tác quá nhanh, vui lòng thử lại sau ít phút.';
    return msg || 'Có lỗi xảy ra khi kết nối máy chủ Cloud.';
  }

  async function getMe() {
    const { data: { session } } = await client.auth.getSession();
    if (!session) return null;
    const { data, error } = await client.rpc('get_member_bundle');
    if (error || !data) return null;
    return data;
  }

  async function register({ fullName, studentId, email, password, packageType }) {
    const cleanName = String(fullName || '').trim();
    const cleanSid = String(studentId || '').trim().toUpperCase();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPkg = packageType === 'stations' ? 'stations' : 'full';

    if (cleanName.length < 2) return { error: 'Họ và tên phải có ít nhất 2 ký tự.' };
    if (!/^[A-Z0-9_-]{4,20}$/.test(cleanSid)) return { error: 'MSSV không hợp lệ (4–20 ký tự chữ/số, ví dụ SE180123).' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { error: 'Địa chỉ email không hợp lệ.' };
    if (String(password || '').length < 6) return { error: 'Mật khẩu phải có ít nhất 6 ký tự.' };

    // 1. Pre-check duplicate email / MSSV
    const { data: avail, error: availErr } = await client.rpc('check_registration_available', {
      p_email: cleanEmail,
      p_student_id: cleanSid
    });
    if (availErr) return { error: mapAuthError(availErr.message) };
    if (avail && avail.ok === false) return { error: avail.error };

    // 2. Create Supabase Auth user
    const { data: signUpData, error: signUpErr } = await client.auth.signUp({
      email: cleanEmail,
      password
    });
    if (signUpErr) return { error: mapAuthError(signUpErr.message) };
    const uid = signUpData.user && signUpData.user.id;
    if (!uid) return { error: 'Không thể khởi tạo tài khoản. Vui lòng thử lại.' };

    // 3. Instant confirmation + sign in if session not yet active
    if (!signUpData.session) {
      await client.rpc('confirm_new_member_signup', { p_user_id: uid, p_email: cleanEmail });
      const { error: signInErr } = await client.auth.signInWithPassword({ email: cleanEmail, password });
      if (signInErr) return { error: mapAuthError(signInErr.message) };
    }

    // 4. Create member profile, attendance & experience records atomically
    const { data: regData, error: regErr } = await client.rpc('complete_member_registration', {
      p_full_name: cleanName,
      p_student_id: cleanSid,
      p_package_type: cleanPkg
    });
    if (regErr) return { error: mapAuthError(regErr.message) };
    if (regData && regData.error) return { error: regData.error };
    return { user: regData.user };
  }

  async function login(identifier, password) {
    const idClean = String(identifier || '').trim();
    if (!idClean || !password) return { error: 'Vui lòng nhập đầy đủ Email/MSSV và mật khẩu.' };

    let email = idClean.toLowerCase();
    const { data: resolved } = await client.rpc('resolve_login_email', { p_identifier: idClean });
    if (resolved) email = resolved;

    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return { error: mapAuthError(error.message) };

    const user = await getMe();
    if (!user) {
      await client.auth.signOut();
      return { error: 'Không tìm thấy hồ sơ tài khoản trong hệ thống sự kiện.' };
    }
    if (user.accountStatus === 'SUSPENDED') {
      await client.auth.signOut();
      return { error: 'Tài khoản đã bị tạm khóa.' };
    }
    return { user };
  }

  async function logout() {
    await client.auth.signOut();
  }

  async function checkIn(targetUserId = null) {
    const { data, error } = await client.rpc('member_checkin', { p_target_user_id: targetUserId });
    if (error) return { error: mapAuthError(error.message) };
    return data || { error: 'Check-in thất bại.' };
  }

  async function checkOut(targetUserId = null) {
    const { data, error } = await client.rpc('member_checkout', { p_target_user_id: targetUserId });
    if (error) return { error: mapAuthError(error.message) };
    return data || { error: 'Check-out thất bại.' };
  }

  async function saveExperience(payload) {
    const { data, error } = await client.rpc('save_member_experience', {
      p_expected_version: payload.expectedVersion ?? null,
      p_activities: payload.activities || [],
      p_games_played: payload.gamesPlayed || [],
      p_areas_visited: payload.areasVisited || [],
      p_memorable_moments: payload.memorableMoments || '',
      p_personal_notes: payload.personalNotes || '',
      p_rating: Number(payload.rating) || 5
    });
    if (error) return { error: mapAuthError(error.message) };
    return data || { error: 'Lưu nhật ký thất bại.' };
  }

  async function getSchedules() {
    const { data, error } = await client
      .from('event_schedules')
      .select('id, start_time, end_time, title, description, category, sort_order, updated_at')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });
    if (error) return [];
    return data || [];
  }

  async function adminListMembers({ q = '', status = 'ALL' } = {}) {
    const { data, error } = await client.rpc('admin_list_members', { p_q: q, p_status: status });
    if (error) return { error: mapAuthError(error.message) };
    return data || { members: [], stats: { total: 0, checkedIn: 0, notCheckedIn: 0, checkedOut: 0 } };
  }

  async function adminGetMember(id) {
    const { data, error } = await client.rpc('get_member_bundle', { p_user_id: id });
    if (error) return { error: mapAuthError(error.message) };
    return { member: data };
  }

  async function adminUpdateMember(id, payload) {
    const { data, error } = await client.rpc('admin_update_member', {
      p_target_user_id: id,
      p_expected_version: payload.expectedVersion ?? null,
      p_full_name: payload.fullName,
      p_package_type: payload.packageType || 'full',
      p_phone: payload.phone || '',
      p_activities: payload.experience ? payload.experience.activities : null,
      p_memorable_moments: payload.experience ? payload.experience.memorableMoments : '',
      p_personal_notes: payload.experience ? payload.experience.personalNotes : '',
      p_rating: payload.experience ? Number(payload.experience.rating) : 5
    });
    if (error) return { error: mapAuthError(error.message) };
    return data || { error: 'Cập nhật thất bại.' };
  }

  async function adminCreateSchedule(item) {
    const current = await getSchedules();
    const nextOrder = current.reduce((m, s) => Math.max(m, s.sort_order || 0), 0) + 1;
    const { error } = await client.from('event_schedules').insert({
      start_time: String(item.start_time || '').trim(),
      end_time: String(item.end_time || item.start_time || '').trim(),
      title: String(item.title || '').trim(),
      description: String(item.description || '').trim(),
      category: String(item.category || 'Hoạt động').trim(),
      sort_order: nextOrder,
      updated_at: new Date().toISOString()
    });
    if (error) return { error: mapAuthError(error.message) };
    return { schedules: await getSchedules() };
  }

  async function adminDeleteSchedule(id) {
    const { error } = await client.from('event_schedules').delete().eq('id', id);
    if (error) return { error: mapAuthError(error.message) };
    return { schedules: await getSchedules() };
  }

  async function adminReorderSchedules(orderedIds) {
    const { data, error } = await client.rpc('admin_reorder_schedules', { p_ordered_ids: orderedIds });
    if (error) return { error: mapAuthError(error.message) };
    if (data && data.error) return { error: data.error };
    return { schedules: await getSchedules() };
  }

  async function adminListAuditLogs(limit = 100) {
    const { data, error } = await client
      .from('audit_logs')
      .select('id, actor_id, actor_role, action, target_type, target_id, details, created_at')
      .order('id', { ascending: false })
      .limit(limit);
    if (error) return [];
    return data || [];
  }

  async function changePassword(currentPassword, newPassword) {
    if (String(newPassword || '').length < 6) return { error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
    const me = await getMe();
    if (!me) return { error: 'Chưa đăng nhập.' };
    const { error: verifyErr } = await client.auth.signInWithPassword({ email: me.email, password: currentPassword });
    if (verifyErr) return { error: 'Mật khẩu hiện tại không chính xác.' };
    const { error: updErr } = await client.auth.updateUser({ password: newPassword });
    if (updErr) return { error: mapAuthError(updErr.message) };
    return { ok: true };
  }

  function csvEscape(v) {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  async function adminExportCsv() {
    const res = await adminListMembers({ q: '', status: 'ALL' });
    const members = res.members || [];
    const header = ['MaThanhVien', 'HoTen', 'MSSV', 'Email', 'GoiThamDu', 'TrangThaiDiemDanh', 'GioCheckIn', 'GioCheckOut', 'DanhGia', 'GhiChu'].join(',');
    const lines = members.map(m => [
      m.memberCode, m.fullName, m.studentId, m.email, m.packageType,
      m.attendance.status, m.attendance.checkInAt || '', m.attendance.checkOutAt || '',
      m.experience.rating, m.experience.personalNotes
    ].map(csvEscape).join(','));
    const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'quay-tet-2027-members.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function subscribeRealtime({ onMemberChange, onScheduleChange, onStatus } = {}) {
    const channel = client.channel('qttt-2027-live');
    if (onMemberChange) {
      channel
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, payload => onMemberChange('users', payload))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_records' }, payload => onMemberChange('attendance_records', payload))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'experience_logs' }, payload => onMemberChange('experience_logs', payload));
    }
    if (onScheduleChange) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'event_schedules' }, payload => onScheduleChange(payload));
    }
    channel.subscribe(status => {
      if (onStatus) onStatus(status);
    });
    return () => { client.removeChannel(channel); };
  }

  window.PortalAPI = {
    client,
    getMe,
    register,
    login,
    logout,
    checkIn,
    checkOut,
    saveExperience,
    getSchedules,
    adminListMembers,
    adminGetMember,
    adminUpdateMember,
    adminCreateSchedule,
    adminDeleteSchedule,
    adminReorderSchedules,
    adminListAuditLogs,
    adminExportCsv,
    changePassword,
    subscribeRealtime
  };
})();
