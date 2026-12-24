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

    // 1. Create Auth user + member records via Edge Function (email_confirm: true -> zero email rate limit, instant signup!)
    const fnRes = await fetch(`${SUPABASE_URL}/functions/v1/register-member`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY
      },
      body: JSON.stringify({
        fullName: cleanName,
        studentId: cleanSid,
        email: cleanEmail,
        password,
        packageType: cleanPkg
      })
    });
    const fnData = await fnRes.json().catch(() => ({}));
    if (!fnRes.ok) return { error: fnData.error || 'Đăng ký thất bại. Vui lòng thử lại.' };

    // 2. Sign in immediately (no email confirmation wait)
    const { error: signInErr } = await client.auth.signInWithPassword({ email: cleanEmail, password });
    if (signInErr) return { error: mapAuthError(signInErr.message) };

    const user = await getMe();
    if (!user) return { error: 'Tài khoản đã được tạo nhưng chưa tải được phiên. Hãy đăng nhập lại.' };
    return { user };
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

  // ==================== MARIO TOURNAMENT LEADERBOARD (CHIẾN THẦN KHAI XUÂN 2027) ====================
  const TOURNAMENT_RUN_KEY = 'tet-tournament-active-run-v1';
  const TOURNAMENT_QUEUE_KEY = 'tet-tournament-queue-v1';

  function loadQueue() {
    try { return JSON.parse(localStorage.getItem(TOURNAMENT_QUEUE_KEY) || '[]'); } catch { return []; }
  }
  function saveQueue(q) {
    try { localStorage.setItem(TOURNAMENT_QUEUE_KEY, JSON.stringify(q.slice(-20))); } catch {}
  }

  async function tournamentStartRun(avatarUrl = '') {
    try {
      const { data: { session } } = await client.auth.getSession();
      if (!session) return { error: 'Chưa đăng nhập' };
      const { data, error } = await client.rpc('start_tournament_run', { p_avatar_url: avatarUrl || '' });
      if (error) return { error: mapAuthError(error.message) };
      if (data && data.runId) {
        try { localStorage.setItem(TOURNAMENT_RUN_KEY, JSON.stringify({ runId: data.runId, runCode: data.runCode, startedAt: Date.now() })); } catch {}
      }
      return data || { error: 'Không khởi tạo được lượt thi đấu.' };
    } catch {
      return { error: 'Offline', offline: true };
    }
  }

  async function tournamentSubmitStage({ runId, stageIndex, rawScore, stars, durationSec, submissionToken, avatarUrl = null }) {
    const item = { runId, stageIndex, rawScore, stars, durationSec, submissionToken, avatarUrl };
    try {
      const { data: { session } } = await client.auth.getSession();
      if (!session) return { error: 'Chưa đăng nhập' };
      let targetRunId = runId;
      if (!targetRunId) {
        const started = await tournamentStartRun(avatarUrl || '');
        if (started.runId) targetRunId = started.runId;
        else throw new Error('offline');
      }
      const { data, error } = await client.rpc('submit_stage_result', {
        p_run_id: targetRunId,
        p_stage_index: stageIndex,
        p_raw_score: Math.max(0, Math.floor(Number(rawScore) || 0)),
        p_stars: Math.max(0, Math.min(3, Math.floor(Number(stars) || 0))),
        p_duration_sec: Math.max(0.5, Number(durationSec) || 1),
        p_submission_token: submissionToken,
        p_avatar_url: avatarUrl
      });
      if (error) return { error: mapAuthError(error.message) };
      if (data && data.completedStages >= 5) {
        try { localStorage.removeItem(TOURNAMENT_RUN_KEY); } catch {}
      }
      return data || { error: 'Không ghi nhận được kết quả.' };
    } catch {
      // Queue for automatic retry when connection returns (zero double-counting via submissionToken)
      const q = loadQueue();
      if (!q.some(x => x.submissionToken === submissionToken)) {
        q.push(item);
        saveQueue(q);
      }
      return { queued: true, offline: true };
    }
  }

  async function tournamentFlushQueue() {
    const q = loadQueue();
    if (!q.length) return { flushed: 0 };
    const { data: { session } } = await client.auth.getSession();
    if (!session) return { flushed: 0 };
    let flushed = 0;
    const remaining = [];
    for (const item of q) {
      let runId = item.runId;
      if (!runId) {
        try {
          const saved = JSON.parse(localStorage.getItem(TOURNAMENT_RUN_KEY) || 'null');
          runId = saved && saved.runId;
        } catch {}
        if (!runId) {
          const started = await tournamentStartRun(item.avatarUrl || '');
          runId = started && started.runId;
        }
      }
      if (!runId) { remaining.push(item); continue; }
      const { error } = await client.rpc('submit_stage_result', {
        p_run_id: runId,
        p_stage_index: item.stageIndex,
        p_raw_score: item.rawScore,
        p_stars: item.stars,
        p_duration_sec: item.durationSec,
        p_submission_token: item.submissionToken,
        p_avatar_url: item.avatarUrl || null
      });
      if (error) remaining.push(item);
      else flushed++;
    }
    saveQueue(remaining);
    return { flushed, remaining: remaining.length };
  }

  async function tournamentGetLeaderboard({ limit = 100, search = '', includeAll = false } = {}) {
    const { data, error } = await client.rpc('get_tournament_leaderboard', {
      p_limit: limit,
      p_search: search,
      p_include_all: includeAll
    });
    if (error) return { error: mapAuthError(error.message) };
    return data || { summary: {}, entries: [], titles: {}, myBest: null };
  }

  async function tournamentGetRunDetail(runId) {
    const { data, error } = await client.rpc('get_tournament_run_detail', { p_run_id: runId });
    if (error) return { error: mapAuthError(error.message) };
    return data || { error: 'Không tìm thấy chi tiết lượt chơi.' };
  }

  async function tournamentAdminModerate(runId, action, reason = '') {
    const { data, error } = await client.rpc('admin_moderate_run', {
      p_run_id: runId,
      p_action: action,
      p_reason: reason
    });
    if (error) return { error: mapAuthError(error.message) };
    return data || { error: 'Thao tác kiểm duyệt thất bại.' };
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => { tournamentFlushQueue().catch(() => {}); });
  }

  function subscribeRealtime({ onMemberChange, onScheduleChange, onLeaderboardChange, onStatus } = {}) {
    const channel = client.channel('qttt-2027-live-' + Math.random().toString(36).slice(2, 7));
    if (onMemberChange) {
      channel
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, payload => onMemberChange('users', payload))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_records' }, payload => onMemberChange('attendance_records', payload))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'experience_logs' }, payload => onMemberChange('experience_logs', payload));
    }
    if (onScheduleChange) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'event_schedules' }, payload => onScheduleChange(payload));
    }
    if (onLeaderboardChange) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'tournament_runs' }, payload => onLeaderboardChange(payload));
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
    subscribeRealtime,
    tournamentStartRun,
    tournamentSubmitStage,
    tournamentFlushQueue,
    tournamentGetLeaderboard,
    tournamentGetRunDetail,
    tournamentAdminModerate
  };
})();
