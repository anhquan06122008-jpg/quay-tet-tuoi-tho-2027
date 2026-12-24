// REST API + RBAC + Server-Sent Events (SSE) realtime hub for Quẩy Tết Tuổi Thơ 2027.
'use strict';

const {
  COOKIE_NAME,
  createSessionToken,
  verifySessionToken,
  parseCookies,
  setSessionCookie,
  clearSessionCookie
} = require('./auth.cjs');

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > 256 * 1024) { reject(new Error('Payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function createApiHandler(store, secret) {
  const sseClients = new Set(); // { res, userId, role }

  function broadcast(eventName, payload, targetUserId = null) {
    const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      if (targetUserId !== null && client.role !== 'ADMIN' && client.userId !== targetUserId) continue;
      try { client.res.write(msg); } catch { sseClients.delete(client); }
    }
  }

  function getAuthUser(req) {
    const cookies = parseCookies(req);
    const token = cookies[COOKIE_NAME];
    const claims = verifySessionToken(token, secret);
    if (!claims) return null;
    return store.getUserById(claims.uid);
  }

  function csvEscape(v) {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  async function handle(req, res, pathname, urlObj) {
    const method = req.method || 'GET';

    // Public endpoints
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
    }
    if (pathname === '/api/schedule' && method === 'GET') {
      return sendJson(res, 200, { schedules: store.listSchedules() });
    }

    // SSE Realtime stream (authenticated or public schedule-only)
    if (pathname === '/api/events' && method === 'GET') {
      const user = getAuthUser(req);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ role: user?.role || 'PUBLIC', userId: user?.id || null })}\n\n`);
      const client = { res, userId: user?.id || null, role: user?.role || 'PUBLIC' };
      sseClients.add(client);
      const keepAlive = setInterval(() => { try { res.write(': ping\n\n'); } catch {} }, 25000);
      req.on('close', () => { clearInterval(keepAlive); sseClients.delete(client); });
      return;
    }

    // Auth endpoints
    if (pathname === '/api/auth/register' && method === 'POST') {
      let body;
      try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu gửi lên không hợp lệ.' }); }
      const result = store.registerMember(body);
      if (result.error) return sendJson(res, result.status || 400, { error: result.error });
      const token = createSessionToken(result.user, secret);
      setSessionCookie(res, token);
      broadcast('member_registered', { member: result.user, stats: store.getStats() }, result.user.id);
      return sendJson(res, 201, { user: result.user });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      let body;
      try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu gửi lên không hợp lệ.' }); }
      const user = store.authenticate(body.identifier || body.email || body.studentId, body.password);
      if (!user) return sendJson(res, 401, { error: 'Email/MSSV hoặc mật khẩu không chính xác.' });
      if (user.accountStatus === 'SUSPENDED') return sendJson(res, 403, { error: 'Tài khoản đã bị tạm khóa.' });
      const token = createSessionToken(user, secret);
      setSessionCookie(res, token);
      return sendJson(res, 200, { user });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      clearSessionCookie(res);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Chưa đăng nhập.' });
      return sendJson(res, 200, { user });
    }

    if (pathname === '/api/auth/change-password' && method === 'POST') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Chưa đăng nhập.' });
      let body;
      try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu không hợp lệ.' }); }
      const result = store.changePassword(user.id, body.currentPassword, body.newPassword);
      if (result.error) return sendJson(res, result.status || 400, { error: result.error });
      return sendJson(res, 200, { ok: true });
    }

    // Member Attendance (Check-in / Check-out)
    if (pathname === '/api/attendance/checkin' && method === 'POST') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Vui lòng đăng nhập trước khi Check-in.' });
      const result = store.checkIn(user.id, user);
      if (result.error) return sendJson(res, result.status || 400, { error: result.error, user: result.user });
      broadcast('attendance_updated', { member: result.user, stats: store.getStats() }, user.id);
      return sendJson(res, 200, { user: result.user });
    }

    if (pathname === '/api/attendance/checkout' && method === 'POST') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Vui lòng đăng nhập trước khi Check-out.' });
      const result = store.checkOut(user.id, user);
      if (result.error) return sendJson(res, result.status || 400, { error: result.error, user: result.user });
      broadcast('attendance_updated', { member: result.user, stats: store.getStats() }, user.id);
      return sendJson(res, 200, { user: result.user });
    }

    // Member Dashboard endpoints (strictly require authentication AND Check-in!)
    if (pathname === '/api/member/me' && method === 'GET') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Vui lòng đăng ký hoặc đăng nhập.', code: 'AUTH_REQUIRED' });
      if (user.role === 'MEMBER' && user.attendance.status === 'REGISTERED') {
        return sendJson(res, 403, { error: 'Bạn cần hoàn thành Check-in trước khi vào trang thành viên.', code: 'CHECKIN_REQUIRED', user });
      }
      return sendJson(res, 200, { user, schedules: store.listSchedules() });
    }

    if (pathname === '/api/member/experience' && method === 'PUT') {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Vui lòng đăng nhập.' });
      if (user.role === 'MEMBER' && user.attendance.status === 'REGISTERED') {
        return sendJson(res, 403, { error: 'Cần Check-in trước khi cập nhật nhật ký trải nghiệm.', code: 'CHECKIN_REQUIRED' });
      }
      let body;
      try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu không hợp lệ.' }); }
      const result = store.updateExperience(user.id, body, body.expectedVersion, user);
      if (result.conflict) return sendJson(res, 409, { conflict: true, error: result.error, latest: result.latest });
      if (result.error) return sendJson(res, result.status || 400, { error: result.error });
      broadcast('member_updated', { member: result.user }, user.id);
      return sendJson(res, 200, { user: result.user });
    }

    // ==================== ADMIN-ONLY ENDPOINTS (Strict RBAC) ====================
    if (pathname.startsWith('/api/admin/')) {
      const user = getAuthUser(req);
      if (!user) return sendJson(res, 401, { error: 'Vui lòng đăng nhập tài khoản Admin.' });
      if (user.role !== 'ADMIN') return sendJson(res, 403, { error: 'Không có quyền truy cập khu vực Admin.' });

      if (pathname === '/api/admin/stats' && method === 'GET') {
        return sendJson(res, 200, { stats: store.getStats() });
      }

      if (pathname === '/api/admin/members' && method === 'GET') {
        const q = urlObj.searchParams.get('q') || '';
        const status = urlObj.searchParams.get('status') || 'ALL';
        return sendJson(res, 200, { members: store.listMembers({ q, status }), stats: store.getStats() });
      }

      if (pathname === '/api/admin/export-csv' && method === 'GET') {
        const members = store.listMembers();
        const header = ['MaThanhVien', 'HoTen', 'MSSV', 'Email', 'GoiThamDu', 'TrangThaiDiemDanh', 'GioCheckIn', 'GioCheckOut', 'DanhGia', 'GhiChu'].join(',');
        const lines = members.map(m => [
          m.memberCode, m.fullName, m.studentId, m.email, m.packageType,
          m.attendance.status, m.attendance.checkInAt || '', m.attendance.checkOutAt || '',
          m.experience.rating, m.experience.personalNotes
        ].map(csvEscape).join(','));
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="quay-tet-2027-members.csv"'
        });
        return res.end('\uFEFF' + [header, ...lines].join('\n'));
      }

      const memberMatch = pathname.match(/^\/api\/admin\/members\/(\d+)$/);
      if (memberMatch) {
        const targetId = Number(memberMatch[1]);
        if (method === 'GET') {
          const member = store.getUserById(targetId);
          if (!member || member.role !== 'MEMBER') return sendJson(res, 404, { error: 'Không tìm thấy thành viên.' });
          return sendJson(res, 200, { member });
        }
        if (method === 'PUT') {
          let body;
          try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu không hợp lệ.' }); }
          const result = store.updateMemberByAdmin(targetId, body, body.expectedVersion, user);
          if (result.conflict) return sendJson(res, 409, { conflict: true, error: result.error, latest: result.latest });
          if (result.error) return sendJson(res, result.status || 400, { error: result.error });
          broadcast('member_updated', { member: result.user }, targetId);
          return sendJson(res, 200, { member: result.user });
        }
      }

      const attMatch = pathname.match(/^\/api\/admin\/members\/(\d+)\/attendance$/);
      if (attMatch && method === 'POST') {
        const targetId = Number(attMatch[1]);
        let body;
        try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu không hợp lệ.' }); }
        const result = body.action === 'checkout' ? store.checkOut(targetId, user) : store.checkIn(targetId, user);
        if (result.error) return sendJson(res, result.status || 400, { error: result.error, member: result.user });
        broadcast('attendance_updated', { member: result.user, stats: store.getStats() }, targetId);
        return sendJson(res, 200, { member: result.user, stats: store.getStats() });
      }

      // Schedule Management
      if (pathname === '/api/admin/schedule' && method === 'POST') {
        let body;
        try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu không hợp lệ.' }); }
        const result = store.createSchedule(body, user);
        if (result.error) return sendJson(res, result.status || 400, { error: result.error });
        broadcast('schedule_updated', { schedules: result.schedules });
        return sendJson(res, 201, { schedules: result.schedules });
      }

      if (pathname === '/api/admin/schedule/reorder' && method === 'POST') {
        let body;
        try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu không hợp lệ.' }); }
        const result = store.reorderSchedules(body.orderedIds, user);
        if (result.error) return sendJson(res, result.status || 400, { error: result.error });
        broadcast('schedule_updated', { schedules: result.schedules });
        return sendJson(res, 200, { schedules: result.schedules });
      }

      const schedMatch = pathname.match(/^\/api\/admin\/schedule\/(\d+)$/);
      if (schedMatch) {
        const sid = Number(schedMatch[1]);
        if (method === 'PUT') {
          let body;
          try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Dữ liệu không hợp lệ.' }); }
          const result = store.updateSchedule(sid, body, user);
          if (result.error) return sendJson(res, result.status || 400, { error: result.error });
          broadcast('schedule_updated', { schedules: result.schedules });
          return sendJson(res, 200, { schedules: result.schedules });
        }
        if (method === 'DELETE') {
          const result = store.deleteSchedule(sid, user);
          if (result.error) return sendJson(res, result.status || 400, { error: result.error });
          broadcast('schedule_updated', { schedules: result.schedules });
          return sendJson(res, 200, { schedules: result.schedules });
        }
      }

      if (pathname === '/api/admin/audit-logs' && method === 'GET') {
        return sendJson(res, 200, { logs: store.listAuditLogs(100) });
      }
    }

    return sendJson(res, 404, { error: 'API endpoint not found' });
  }

  return { handle, broadcast };
}

module.exports = { createApiHandler };
