// End-to-end integration tests for the Member & Admin Event Management System (SQLite + Auth + RBAC + Two-Way Sync + Conflict Detection + Schedule + Poster Lock).
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createAppServer } = require('../serve.cjs');

const root = path.resolve(__dirname, '..');

function makeClient(baseUrl) {
  let cookie = '';
  return {
    get cookie() { return cookie; },
    async request(method, urlPath, body) {
      const headers = {};
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const res = await fetch(`${baseUrl}${urlPath}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
      const setCookie = res.headers.get('set-cookie');
      if (setCookie) {
        const pair = setCookie.split(';')[0];
        if (pair.endsWith('=')) cookie = '';
        else cookie = pair;
      }
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await res.json() : await res.text();
      return { status: res.status, headers: res.headers, data };
    }
  };
}

async function run() {
  const { server, store } = createAppServer({
    dbPath: ':memory:',
    secret: 'test-session-secret-0123456789abcdef',
    adminEmail: 'admin@test.local',
    adminPassword: 'TestAdminPassword123!'
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const anon = makeClient(baseUrl);
    const memberA = makeClient(baseUrl);
    const memberB = makeClient(baseUrl);
    const admin = makeClient(baseUrl);

    // 1. Health & Static Portal Pages & Security Blocks
    const health = await anon.request('GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    for (const page of ['/', '/register.html', '/checkin.html', '/member.html', '/admin.html', '/lua-nuoc-ai.html', '/studio.html']) {
      const r = await anon.request('GET', page);
      assert.equal(r.status, 200, `Expected 200 for ${page}`);
    }

    // Poster Image Fidelity Lock check
    const posterFile = path.join(root, 'assets', 'poster', 'quay-tet-tuoi-tho-2027-poster.webp');
    assert.equal(fs.existsSync(posterFile), true, 'Original event poster must exist');
    assert.equal(fs.statSync(posterFile).size, 149434, 'Poster file must match exact original byte size (untouched)');
    const posterRes = await anon.request('GET', '/assets/poster/quay-tet-tuoi-tho-2027-poster.webp');
    assert.equal(posterRes.status, 200);

    // Direct access to sensitive dirs must be blocked (403)
    for (const blocked of ['/server/db.cjs', '/server/auth.cjs', '/data/event.db', '/.env', '/.git/HEAD']) {
      const r = await anon.request('GET', blocked);
      assert.equal(r.status, 403, `Expected 403 for ${blocked}`);
    }

    // 2. Unauthenticated access to Member & Admin endpoints rejected (401)
    assert.equal((await anon.request('GET', '/api/member/me')).status, 401);
    assert.equal((await anon.request('GET', '/api/admin/members')).status, 401);

    // 3. Member A Registration succeeds (201) + sets HttpOnly cookie
    const regA = await memberA.request('POST', '/api/auth/register', {
      fullName: 'Nguyễn Văn A',
      studentId: 'SE180123',
      email: 'a@fpt.edu.vn',
      password: 'Password123',
      packageType: 'Trọn Gói: Cả 5 Vùng & Đêm Hội Xuân'
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.data.user.role, 'MEMBER');
    assert.equal(regA.data.user.attendance.status, 'REGISTERED');
    assert.ok(memberA.cookie.startsWith('qttt_session='), 'Session cookie must be set');
    assert.ok(!regA.data.user.passwordHash, 'Password hash must never be exposed');
    const memberAId = regA.data.user.id;

    // Duplicate email or MSSV rejected (409)
    const dupEmail = await anon.request('POST', '/api/auth/register', {
      fullName: 'Trùng Email',
      studentId: 'SE999999',
      email: 'a@fpt.edu.vn',
      password: 'Password123'
    });
    assert.equal(dupEmail.status, 409);

    const dupMssv = await anon.request('POST', '/api/auth/register', {
      fullName: 'Trùng MSSV',
      studentId: 'SE180123',
      email: 'other@fpt.edu.vn',
      password: 'Password123'
    });
    assert.equal(dupMssv.status, 409);

    // 4. Member A CANNOT access Member Dashboard before Check-in (403 CHECKIN_REQUIRED)
    const beforeCheckin = await memberA.request('GET', '/api/member/me');
    assert.equal(beforeCheckin.status, 403);
    assert.equal(beforeCheckin.data.code, 'CHECKIN_REQUIRED');

    // Member A CANNOT access Admin endpoints (403)
    assert.equal((await memberA.request('GET', '/api/admin/members')).status, 403);
    assert.equal((await memberA.request('POST', '/api/admin/schedule', { startTime: '09:00', title: 'Hack' })).status, 403);

    // 5. Member A Check-in succeeds (200) -> unlocks Member Dashboard (200)
    const ciA = await memberA.request('POST', '/api/attendance/checkin');
    assert.equal(ciA.status, 200);
    assert.equal(ciA.data.user.attendance.status, 'CHECKED_IN');
    assert.ok(ciA.data.user.attendance.checkInAt, 'Check-in timestamp must be recorded');

    const meA = await memberA.request('GET', '/api/member/me');
    assert.equal(meA.status, 200);
    assert.equal(meA.data.user.id, memberAId);
    assert.equal(meA.data.user.experience.version, 1);

    // 6. Member B registers & checks in -> verify strict isolation (Member B only sees own profile)
    const regB = await memberB.request('POST', '/api/auth/register', {
      fullName: 'Trần Thị B',
      studentId: 'SE180456',
      email: 'b@fpt.edu.vn',
      password: 'Password123'
    });
    assert.equal(regB.status, 201);
    await memberB.request('POST', '/api/attendance/checkin');
    const meB = await memberB.request('GET', '/api/member/me');
    assert.equal(meB.status, 200);
    assert.equal(meB.data.user.email, 'b@fpt.edu.vn');
    assert.equal((await memberB.request('GET', `/api/admin/members/${memberAId}`)).status, 403);

    // 7. Admin Login (scrypt-verified)
    const badLogin = await admin.request('POST', '/api/auth/login', {
      identifier: 'admin@test.local',
      password: 'WrongPassword!'
    });
    assert.equal(badLogin.status, 401);

    const adminLogin = await admin.request('POST', '/api/auth/login', {
      identifier: 'admin@test.local',
      password: 'TestAdminPassword123!'
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'ADMIN');

    // 8. Two-Way Sync Test A: Member A updates experience -> Admin reads exact new data
    const saveMember = await memberA.request('PUT', '/api/member/experience', {
      expectedVersion: 1,
      activities: ['Xin chữ ông đồ', 'Đập niêu'],
      gamesPlayed: ['Mario Đại Náo Năm Dê (Webcam AI)'],
      areasVisited: ['Cổng Làng Khai Xuân', 'Khu Game AI'],
      memorableMoments: 'Nhảy qua màn 5 bằng Webcam siêu vui!',
      personalNotes: 'Đã nhận Ấn Đại Cát',
      rating: 5
    });
    assert.equal(saveMember.status, 200);
    assert.equal(saveMember.data.user.experience.version, 2);

    const adminReadsA = await admin.request('GET', `/api/admin/members/${memberAId}`);
    assert.equal(adminReadsA.status, 200);
    assert.equal(adminReadsA.data.member.experience.version, 2);
    assert.deepEqual(adminReadsA.data.member.experience.activities, ['Xin chữ ông đồ', 'Đập niêu']);
    assert.equal(adminReadsA.data.member.experience.memorableMoments, 'Nhảy qua màn 5 bằng Webcam siêu vui!');
    assert.equal(adminReadsA.data.member.experience.rating, 5);

    // 9. Two-Way Sync Test B: Admin edits Member A -> Member A reads exact updated data
    const adminEditsA = await admin.request('PUT', `/api/admin/members/${memberAId}`, {
      expectedVersion: 2,
      fullName: 'Nguyễn Văn A (VIP)',
      experience: {
        activities: ['Xin chữ ông đồ', 'Đập niêu'],
        gamesPlayed: ['Mario Đại Náo Năm Dê (Webcam AI)'],
        areasVisited: ['Cổng Làng Khai Xuân', 'Khu Game AI'],
        memorableMoments: 'Nhảy qua màn 5 bằng Webcam siêu vui!',
        personalNotes: 'BTC đã xác nhận đổi quà Đinh Mùi',
        rating: 5
      }
    });
    assert.equal(adminEditsA.status, 200);
    assert.equal(adminEditsA.data.member.experience.version, 3);
    assert.equal(adminEditsA.data.member.fullName, 'Nguyễn Văn A (VIP)');

    const memberReadsAfterAdmin = await memberA.request('GET', '/api/member/me');
    assert.equal(memberReadsAfterAdmin.status, 200);
    assert.equal(memberReadsAfterAdmin.data.user.fullName, 'Nguyễn Văn A (VIP)');
    assert.equal(memberReadsAfterAdmin.data.user.experience.personalNotes, 'BTC đã xác nhận đổi quà Đinh Mùi');
    assert.equal(memberReadsAfterAdmin.data.user.experience.version, 3);

    // 10. Concurrent Edit Conflict Detection (409 Conflict — no silent overwrite!)
    const staleWrite = await memberA.request('PUT', '/api/member/experience', {
      expectedVersion: 2, // stale! DB is at version 3
      personalNotes: 'Ghi đè nhầm từ tab cũ',
      rating: 3
    });
    assert.equal(staleWrite.status, 409);
    assert.equal(staleWrite.data.conflict, true);
    assert.equal(staleWrite.data.latest.experience.version, 3);
    assert.equal(staleWrite.data.latest.experience.personalNotes, 'BTC đã xác nhận đổi quà Đinh Mùi');

    // 11. Single-use Check-out enforcement
    const co1 = await memberA.request('POST', '/api/attendance/checkout');
    assert.equal(co1.status, 200);
    assert.equal(co1.data.user.attendance.status, 'CHECKED_OUT');
    assert.ok(co1.data.user.attendance.checkOutAt);

    const co2 = await memberA.request('POST', '/api/attendance/checkout');
    assert.equal(co2.status, 409, 'Second check-out must be rejected');

    // Admin stats reflect 2 registered, 1 checked-in (B), 1 checked-out (A), 0 not checked-in
    const statsRes = await admin.request('GET', '/api/admin/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.data.stats.total, 2);
    assert.equal(statsRes.data.stats.checkedIn, 1);
    assert.equal(statsRes.data.stats.checkedOut, 1);
    assert.equal(statsRes.data.stats.notCheckedIn, 0);

    // 12. Admin Schedule CRUD & Reorder -> reflects in public GET /api/schedule
    const initSched = await anon.request('GET', '/api/schedule');
    assert.equal(initSched.status, 200);
    assert.ok(initSched.data.schedules.length >= 1);

    const createdSched = await admin.request('POST', '/api/admin/schedule', {
      start_time: '19:30',
      end_time: '20:30',
      title: 'Chung kết Mario AI Đinh Mùi',
      description: 'Thi đấu trực tiếp bằng Webcam AI trên sân khấu chính',
      category: 'Đêm Hội Xuân'
    });
    assert.equal(createdSched.status, 201);
    const added = createdSched.data.schedules.find(s => s.title === 'Chung kết Mario AI Đinh Mùi');
    assert.ok(added, 'New schedule item must be returned');

    const updatedSched = await admin.request('PUT', `/api/admin/schedule/${added.id}`, {
      start_time: '19:45',
      end_time: '20:45',
      title: 'Chung kết Mario AI Đinh Mùi (Cập nhật)',
      description: 'Cập nhật khung giờ',
      category: 'Đêm Hội Xuân'
    });
    assert.equal(updatedSched.status, 200);
    assert.ok(updatedSched.data.schedules.some(s => s.title === 'Chung kết Mario AI Đinh Mùi (Cập nhật)'));

    const orderedIds = updatedSched.data.schedules.map(s => s.id).reverse();
    const reordered = await admin.request('POST', '/api/admin/schedule/reorder', { orderedIds });
    assert.equal(reordered.status, 200);
    assert.equal(reordered.data.schedules[0].id, orderedIds[0]);

    const deletedSched = await admin.request('DELETE', `/api/admin/schedule/${added.id}`);
    assert.equal(deletedSched.status, 200);
    assert.ok(!deletedSched.data.schedules.some(s => s.id === added.id));

    // 13. Audit Logs & CSV Export & Admin Password Change
    const logsRes = await admin.request('GET', '/api/admin/audit-logs');
    assert.equal(logsRes.status, 200);
    assert.ok(logsRes.data.logs.length >= 6, 'Audit logs must track check-ins, edits, and schedule changes');

    const csvRes = await admin.request('GET', '/api/admin/export-csv');
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.data.includes('SE180123'));

    const chPass = await admin.request('POST', '/api/auth/change-password', {
      currentPassword: 'TestAdminPassword123!',
      newPassword: 'NewStrongPassword456!'
    });
    assert.equal(chPass.status, 200);

    const relogin = await admin.request('POST', '/api/auth/login', {
      identifier: 'admin@test.local',
      password: 'NewStrongPassword456!'
    });
    assert.equal(relogin.status, 200);

    console.log('EVENT PORTAL E2E TEST PASSED (13/13 scenarios verified)');
  } finally {
    await new Promise(resolve => server.close(resolve));
    store.close();
  }
}

run().catch(err => {
  console.error('EVENT PORTAL E2E TEST FAILED:', err);
  process.exit(1);
});
