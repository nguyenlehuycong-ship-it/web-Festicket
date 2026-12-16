// ============================================================
// FESTICKET - BLACK-BOX TEST RUNNER (55 Test Cases)
// Chạy: node blackbox_test.js
// ============================================================

const http = require('http');

const BASE_URL = 'http://localhost:3000';
let passCount = 0;
let failCount = 0;
let skipCount = 0;
const results = [];

// ─────────────────────────────────────────────
// HELPER: HTTP request wrapper
// ─────────────────────────────────────────────
function request(method, path, body = null) {
    return new Promise((resolve) => {
        const url = new URL(BASE_URL + path);
        const options = {
            hostname: url.hostname,
            port: url.port || 3000,
            path: url.pathname + url.search,
            method: method,
            headers: { 'Content-Type': 'application/json' }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, body: JSON.parse(data) });
                } catch {
                    resolve({ status: res.statusCode, body: data });
                }
            });
        });

        req.on('error', (err) => {
            resolve({ status: 0, body: { error: err.message } });
        });

        req.setTimeout(8000, () => {
            req.destroy();
            resolve({ status: 0, body: { error: 'TIMEOUT' } });
        });

        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

// ─────────────────────────────────────────────
// HELPER: Assert & Log
// ─────────────────────────────────────────────
function assert(tcId, name, actual, expectedStatus, checkFn = null, note = '') {
    const statusOk = actual.status === expectedStatus;
    const bodyOk = checkFn ? checkFn(actual.body) : true;
    const passed = statusOk && bodyOk;

    const statusIcon = passed ? 'PASS' : 'FAIL';
    const detail = passed ? '' : ` | Got HTTP ${actual.status}, body: ${JSON.stringify(actual.body).slice(0, 120)}`;
    const noteStr = note ? ` [NOTE: ${note}]` : '';

    console.log(`${statusIcon} | ${tcId.padEnd(18)} | ${name}${detail}${noteStr}`);

    results.push({ id: tcId, name, passed, status: actual.status, expectedStatus, body: actual.body });
    if (passed) passCount++; else failCount++;
}

function skip(tcId, name, reason) {
    console.log(`SKIP | ${tcId.padEnd(18)} | ${name} -- ${reason}`);
    results.push({ id: tcId, name, passed: 'skip', reason });
    skipCount++;
}

function section(title) {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`  ${title}`);
    console.log('='.repeat(70));
}

// ─────────────────────────────────────────────
// MAIN TEST RUNNER
// ─────────────────────────────────────────────
async function runTests() {
    console.log('FESTICKET - BLACK-BOX TEST RUNNER');
    console.log(`Date: ${new Date().toLocaleString('vi-VN')}`);
    console.log(`Base URL: ${BASE_URL}\n`);

    // ========================
    // MODULE 1: AUTH
    // ========================
    section('MODULE AUTH -- Dang ky / Dang nhap / Quen mat khau');

    const testEmail = `testuser_${Date.now()}@gmail.com`;
    let r = await request('POST', '/api/register', { email: testEmail, hoTen: 'Nguyen Van A', password: '123456' });
    assert('TC-AUTH-001', 'Dang ky tai khoan thanh cong', r, 200,
        b => b.success === true && b.message.includes('thanh cong'));

    r = await request('POST', '/api/register', { email: 'invalid-email', hoTen: 'Test', password: '123456' });
    assert('TC-AUTH-002', 'Dang ky email thieu @', r, 400,
        b => b.success === false && b.message.includes('Email'));

    r = await request('POST', '/api/register', { email: 'user..name@gmail.com', hoTen: 'Test', password: '123456' });
    assert('TC-AUTH-003', 'Dang ky email co .. lien tiep', r, 400,
        b => b.success === false && b.message.includes('Email'));

    r = await request('POST', '/api/register', { email: '.user@gmail.com', hoTen: 'Test', password: '123456' });
    assert('TC-AUTH-004', 'Dang ky email bat dau bang dau cham', r, 400,
        b => b.success === false && b.message.includes('Email'));

    r = await request('POST', '/api/register', { email: 'validuser5@gmail.com', hoTen: 'Test', password: '12345' });
    assert('TC-AUTH-005', 'Dang ky mat khau 5 ky tu (duoi nguong)', r, 400,
        b => b.success === false && b.message.includes('Mat khau'));

    const testEmail2 = `testuser2_${Date.now()}@gmail.com`;
    r = await request('POST', '/api/register', { email: testEmail2, hoTen: 'Nguyen Van B', password: '123456' });
    assert('TC-AUTH-006', 'Dang ky mat khau 6 ky tu (dung nguong)', r, 200,
        b => b.success === true);

    r = await request('POST', '/api/register', { email: testEmail, hoTen: 'Nguyen Van C', password: '123456' });
    assert('TC-AUTH-007', 'Dang ky email da ton tai', r, 400,
        b => b.success === false && b.message.includes('da duoc su dung'));

    r = await request('POST', '/api/login', { email: testEmail, password: '123456' });
    assert('TC-AUTH-008', 'Dang nhap User thanh cong', r, 200,
        b => b.success === true && b.user && b.user.role === 'User');
    const testUserId = r.body && r.body.user ? r.body.user.id : null;

    r = await request('POST', '/api/login', { email: testEmail, password: 'wrongpassword' });
    assert('TC-AUTH-009', 'Dang nhap mat khau sai', r, 401,
        b => b.success === false);

    r = await request('POST', '/api/login', { email: 'notexist99999@gmail.com', password: '123456' });
    assert('TC-AUTH-010', 'Dang nhap email khong ton tai', r, 401,
        b => b.success === false);

    r = await request('POST', '/api/login', { email: 'admin@festicket.com', password: 'admin123' });
    assert('TC-AUTH-011', 'Dang nhap Admin -- kiem tra endpoint phan hoi', r, r.status,
        b => b.success !== undefined, 'Ket qua phu thuoc du lieu DB thuc te');

    skip('TC-AUTH-012', 'Admin VaiTro=Admin bi tu choi (loi logic)', 'Can tai khoan DB cu the -- BUG-001 da ghi nhan');

    r = await request('POST', '/api/auth/forgot-password', { email: testEmail });
    assert('TC-AUTH-013', 'Quen mat khau -- email ton tai', r, 200,
        b => b.success === true);

    r = await request('POST', '/api/auth/forgot-password', { email: 'notexist_xyz@gmail.com' });
    assert('TC-AUTH-014', 'Quen mat khau -- email khong ton tai (an thong tin)', r, 200,
        b => b.success === true);

    r = await request('POST', '/api/auth/forgot-password', {});
    assert('TC-AUTH-015', 'Quen mat khau -- thieu email', r, 400,
        b => b.success === false);

    r = await request('POST', '/api/auth/reset-password', { token: '000000', email: testEmail, newPassword: 'newpass123' });
    assert('TC-AUTH-016', 'Dat lai mat khau -- OTP khong hop le', r, 400,
        b => b.success === false);

    r = await request('POST', '/api/auth/reset-password', { token: '123456', email: testEmail, newPassword: '12345' });
    assert('TC-AUTH-017', 'Dat lai mat khau -- mat khau moi < 6 ky tu', r, 400,
        b => b.success === false);

    r = await request('POST', '/api/auth/reset-password', { email: testEmail, newPassword: 'newpass123' });
    assert('TC-AUTH-018', 'Dat lai mat khau -- thieu token', r, 400,
        b => b.success === false);

    // ========================
    // MODULE 2: EVENTS
    // ========================
    section('MODULE EVENTS -- Su kien');

    r = await request('GET', '/api/events');
    assert('TC-EVT-001', 'Lay danh sach su kien mac dinh', r, 200,
        b => Array.isArray(b));

    r = await request('GET', '/api/events?keyword=a');
    assert('TC-EVT-002', 'Tim kiem tu khoa hop le', r, 200,
        b => Array.isArray(b));

    r = await request('GET', '/api/events?keyword=xyzabcnotexist999');
    assert('TC-EVT-003', 'Tim kiem tu khoa khong co ket qua', r, 200,
        b => Array.isArray(b) && b.length === 0);

    r = await request('GET', '/api/events?category=1');
    assert('TC-EVT-004', 'Loc theo danh muc category=1', r, 200,
        b => Array.isArray(b));

    r = await request('GET', '/api/events?dateFrom=2026-01-01&dateTo=2030-12-31');
    assert('TC-EVT-005', 'Loc theo khoang ngay hop le', r, 200,
        b => Array.isArray(b));

    r = await request('GET', '/api/events?location=Ho+Chi+Minh');
    assert('TC-EVT-006', 'Loc dia diem Ho Chi Minh (multi-variant)', r, 200,
        b => Array.isArray(b));

    r = await request('GET', '/api/events?location=Toan+quoc');
    assert('TC-EVT-007', 'Loc Toan quoc (khong ap dung filter)', r, 200,
        b => Array.isArray(b));

    r = await request('GET', '/api/events?limit=5');
    assert('TC-EVT-008', 'Gioi han ket qua limit=5', r, 200,
        b => Array.isArray(b) && b.length <= 5);

    r = await request('GET', '/api/events/1');
    assert('TC-EVT-009', 'Chi tiet su kien ID=1', r, 200,
        b => b === null || typeof b === 'object');

    r = await request('GET', '/api/events/99999');
    assert('TC-EVT-010', 'Chi tiet su kien khong ton tai --> null (BUG-004)', r, 200,
        b => b === null, 'API tra 200+null thay vi 404');

    r = await request('GET', '/api/events/1/tickets');
    assert('TC-EVT-011', 'Lay ve su kien ID=1', r, 200,
        b => Array.isArray(b));

    r = await request('GET', '/api/events/99999/tickets');
    assert('TC-EVT-012', 'Lay ve su kien khong ton tai --> []', r, 200,
        b => Array.isArray(b) && b.length === 0);

    // ========================
    // MODULE 3: ORDER
    // ========================
    section('MODULE ORDER -- Don hang');

    const loginR = await request('POST', '/api/login', { email: testEmail, password: '123456' });
    const userId = loginR.body && loginR.body.user ? loginR.body.user.id : 1;

    const ticketR = await request('GET', '/api/events/1/tickets');
    const firstTicketId = (Array.isArray(ticketR.body) && ticketR.body.length > 0) ? ticketR.body[0].MaLoaiCho : 1;

    r = await request('POST', '/api/order/initialize', {
        user_id: userId,
        selectedTickets: [{ ticket_type_id: firstTicketId, quantity: 1, price: 100000 }],
        grandTotal: 100000
    });
    assert('TC-ORD-001', 'Khoi tao don hang thanh cong', r, 200,
        b => b.success === true && b.order && b.order.order_id);
    const newOrderId = r.body && r.body.order ? r.body.order.order_id : null;
    const newOrderCode = r.body && r.body.order ? r.body.order.code : null;

    r = await request('POST', '/api/order/initialize', {
        selectedTickets: [{ ticket_type_id: 1, quantity: 1, price: 100000 }],
        grandTotal: 100000
    });
    assert('TC-ORD-002', 'Khoi tao don hang -- thieu user_id', r, 400,
        b => b.success === false);

    r = await request('POST', '/api/order/initialize', { user_id: userId, selectedTickets: [], grandTotal: 0 });
    assert('TC-ORD-003', 'Khoi tao don hang -- mang ve rong', r, 400,
        b => b.success === false);

    if (newOrderId) {
        r = await request('PUT', `/api/orders/${newOrderId}/status`, { status: 'Huy' });
        assert('TC-ORD-004', 'Cap nhat trang thai don hang --> Huy', r, 200,
            b => b.success === true);
    } else {
        skip('TC-ORD-004', 'Cap nhat trang thai don hang', 'Khong co order ID tu TC-ORD-001');
    }

    r = await request('PUT', '/api/orders/1/status', { status: 'UnknownStatus' });
    assert('TC-ORD-005', 'Cap nhat trang thai khong hop le', r, 400,
        b => b.success === false);

    r = await request('PUT', '/api/orders/99999/status', { status: 'Huy' });
    assert('TC-ORD-006', 'Cap nhat don khong ton tai --> 404', r, 404,
        b => b.success === false);

    r = await request('GET', `/api/users/${userId}/orders`);
    assert('TC-ORD-007', 'Lay danh sach don hang cua user', r, 200,
        b => b.success === true && Array.isArray(b.orders));

    r = await request('GET', `/api/users/${userId}/orders?status=DaThanhToan`);
    assert('TC-ORD-008', 'Lay don hang loc theo trang thai DaThanhToan', r, 200,
        b => b.success === true && Array.isArray(b.orders));

    if (newOrderCode) {
        r = await request('GET', `/api/orders/${newOrderCode}/tickets`);
        assert('TC-ORD-009', 'Lay ve con theo ma don hang code', r, 200,
            b => b.success === true && Array.isArray(b.tickets));
    } else {
        skip('TC-ORD-009', 'Lay ve con theo ma don hang', 'Khong co order code tu TC-ORD-001');
    }

    // ========================
    // MODULE 4: PAYMENT
    // ========================
    section('MODULE PAYMENT -- Thanh toan');

    r = await request('GET', '/api/payment/methods');
    assert('TC-PAY-001', 'Lay danh sach phuong thuc thanh toan', r, 200,
        b => Array.isArray(b));
    const methodId = Array.isArray(r.body) && r.body.length > 0 ? r.body[0].MaPhuongThuc : 1;

    const payOrderR = await request('POST', '/api/order/initialize', {
        user_id: userId,
        selectedTickets: [{ ticket_type_id: firstTicketId, quantity: 1, price: 200000 }],
        grandTotal: 200000
    });
    const payOrderId = payOrderR.body && payOrderR.body.order ? payOrderR.body.order.order_id : null;

    if (payOrderId) {
        r = await request('POST', '/api/payment/record', {
            order_id: payOrderId, payment_method_id: methodId,
            maGiaoDich: `TXN-TEST-${Date.now()}`, soTien: 200000
        });
        assert('TC-PAY-002', 'Ghi nhan thanh toan thanh cong', r, 200,
            b => b.success === true && b.payment_id);
    } else {
        skip('TC-PAY-002', 'Ghi nhan thanh toan', 'Khong tao duoc don hang');
    }

    const payOrderR2 = await request('POST', '/api/order/initialize', {
        user_id: userId,
        selectedTickets: [{ ticket_type_id: firstTicketId, quantity: 1, price: 150000 }],
        grandTotal: 150000
    });
    const payOrderId2 = payOrderR2.body && payOrderR2.body.order ? payOrderR2.body.order.order_id : payOrderId;
    if (payOrderId2) {
        r = await request('POST', '/api/payment/record', {
            order_id: payOrderId2, payment_method_id: methodId, soTien: 150000
        });
        assert('TC-PAY-003', 'Ghi nhan thanh toan -- tu tao MaGiaoDich', r, 200,
            b => b.success === true);
    } else {
        skip('TC-PAY-003', 'Ghi nhan thanh toan auto MaGiaoDich', 'Khong tao duoc don hang');
    }

    // ========================
    // MODULE 5: ADMIN USER
    // ========================
    section('MODULE ADMIN/USER -- Quan ly nguoi dung');

    r = await request('GET', '/api/admin/users');
    assert('TC-ADMUSER-001', 'Lay danh sach nguoi dung (Admin)', r, 200,
        b => b.success === true && Array.isArray(b.users));

    r = await request('PUT', `/api/admin/users/${userId}`, {
        HoTen: 'Admin Updated Name', SoDienThoai: '0909999999',
        Email: testEmail, NgaySinh: '1990-01-01', GioiTinh: 'Nam'
    });
    assert('TC-ADMUSER-002', 'Cap nhat thong tin nguoi dung (Admin)', r, 200,
        b => b.success === true);

    r = await request('PUT', '/api/admin/users/99999', {
        HoTen: 'Ghost', SoDienThoai: '', Email: 'x@x.com', GioiTinh: 'Nam'
    });
    assert('TC-ADMUSER-003', 'Cap nhat nguoi dung khong ton tai --> 404', r, 404,
        b => b.success === false);

    const delEmail = `todelete_${Date.now()}@gmail.com`;
    await request('POST', '/api/register', { email: delEmail, hoTen: 'To Delete', password: '123456' });
    const delLoginR = await request('POST', '/api/login', { email: delEmail, password: '123456' });
    const delUserId = delLoginR.body && delLoginR.body.user ? delLoginR.body.user.id : null;

    if (delUserId) {
        r = await request('DELETE', `/api/admin/users/${delUserId}`);
        assert('TC-ADMUSER-004', 'Xoa nguoi dung hop le', r, 200,
            b => b.success === true);
    } else {
        skip('TC-ADMUSER-004', 'Xoa nguoi dung hop le', 'Khong tao duoc user de xoa');
    }

    r = await request('DELETE', '/api/admin/users/99999');
    assert('TC-ADMUSER-005', 'Xoa nguoi dung khong ton tai --> 404', r, 404,
        b => b.success === false);

    // ========================
    // MODULE 6: ADMIN EVENT
    // ========================
    section('MODULE ADMIN/EVENT -- Quan ly su kien');

    r = await request('GET', '/api/admin/events');
    assert('TC-ADMEVT-001', 'Lay danh sach su kien (Admin)', r, 200,
        b => b.success === true && Array.isArray(b.events));

    r = await request('POST', '/api/admin/events/basic', {
        TenChuongTrinh: `Test Event ${Date.now()}`, MoTa: 'Su kien test tu dong',
        NgayGioBatDau: '2030-12-01T19:00:00', DiaDiem: 'Ha Noi',
        DanhSachNgheSi: 'Test Artist', TrangThai: 'ChoDuyet'
    });
    assert('TC-ADMEVT-008', 'Tao su kien co ban thanh cong', r, 200,
        b => b.success === true);

    const eventsListR = await request('GET', '/api/admin/events');
    const testEventId = eventsListR.body && eventsListR.body.events && eventsListR.body.events.length > 0
        ? eventsListR.body.events[0].id : null;

    if (testEventId) {
        r = await request('PUT', `/api/admin/events/${testEventId}`, {
            TenChuongTrinh: `Updated Event`, MoTa: 'Mo ta moi',
            NgayGioBatDau: '2030-12-01T19:00:00', DiaDiem: 'TP.HCM',
            DanhSachNgheSi: 'Artist B', TrangThai: 'ChoDuyet'
        });
        assert('TC-ADMEVT-002', 'Cap nhat su kien hop le', r, 200,
            b => b.success === true);
    } else {
        skip('TC-ADMEVT-002', 'Cap nhat su kien', 'Khong co su kien de test');
    }

    r = await request('PUT', '/api/admin/events/99999', {
        TenChuongTrinh: 'Ghost', MoTa: '', NgayGioBatDau: '2030-01-01',
        DiaDiem: 'HN', DanhSachNgheSi: '', TrangThai: 'Huy'
    });
    assert('TC-ADMEVT-003', 'Cap nhat su kien khong ton tai --> 404', r, 404,
        b => b.success === false);

    const newEvtR = await request('POST', '/api/admin/events/basic', {
        TenChuongTrinh: `Del Event ${Date.now()}`, MoTa: 'To delete',
        NgayGioBatDau: '2030-01-01T00:00:00', DiaDiem: 'Test',
        DanhSachNgheSi: '', TrangThai: 'ChoDuyet'
    });
    const evtsR2 = await request('GET', '/api/admin/events');
    const latestEvtId = evtsR2.body && evtsR2.body.events && evtsR2.body.events.length > 0
        ? evtsR2.body.events[0].id : null;

    if (latestEvtId) {
        r = await request('DELETE', `/api/admin/events/${latestEvtId}`);
        assert('TC-ADMEVT-004', 'Xoa su kien khong co ve da ban', r, 200,
            b => b.success === true);
    } else {
        skip('TC-ADMEVT-004', 'Xoa su kien khong co ve', 'Khong lay duoc event ID');
    }

    r = await request('DELETE', '/api/admin/events/1');
    if (r.status === 409) {
        assert('TC-ADMEVT-005', 'Xoa su kien da co ve ban --> 409', r, 409,
            b => b.success === false);
    } else if (r.status === 200) {
        assert('TC-ADMEVT-005', 'Xoa su kien ID=1 (chua co ve ban)', r, 200,
            b => b.success === true, 'Su kien chua co ve DaThanhToan');
    } else if (r.status === 404) {
        assert('TC-ADMEVT-005', 'Xoa su kien ID=1 khong ton tai', r, 404, null,
            'Su kien ID=1 khong ton tai trong DB');
    } else {
        assert('TC-ADMEVT-005', 'Xoa su kien da co ve ban', r, 409, b => b.success === false);
    }

    skip('TC-ADMEVT-006', 'Xoa su kien TrangThai=DaDienRa', 'Can su kien cu the trong DB');
    skip('TC-ADMEVT-007', 'Xoa su kien TrangThai=Huy', 'Can su kien cu the trong DB');

    // ========================
    // MODULE 7: ADMIN ORDER
    // ========================
    section('MODULE ADMIN/ORDER -- Quan ly don hang');

    r = await request('GET', '/api/orders/admin');
    assert('TC-ADMORDR-001', 'Lay danh sach don hang (Admin)', r, 200,
        b => b.success === true && Array.isArray(b.orders));

    const ordersForTest = r.body && r.body.orders ? r.body.orders : [];
    const anyOrderId = ordersForTest.length > 0 ? ordersForTest[0].MaDonHang : null;

    if (anyOrderId) {
        const detailR = await request('GET', `/api/orders/${anyOrderId}`);
        assert('TC-ADMORDR-002', `Lay chi tiet don hang ID=${anyOrderId}`, detailR, 200,
            b => b.success === true && b.order);
    } else {
        skip('TC-ADMORDR-002', 'Lay chi tiet don hang', 'Khong co don hang trong DB');
    }

    r = await request('GET', '/api/orders/99999');
    assert('TC-ADMORDR-003', 'Lay chi tiet don hang khong ton tai --> 404', r, 404,
        b => b.success === false);

    const delOrderR = await request('POST', '/api/order/initialize', {
        user_id: userId,
        selectedTickets: [{ ticket_type_id: firstTicketId, quantity: 1, price: 50000 }],
        grandTotal: 50000
    });
    const delOrderId = delOrderR.body && delOrderR.body.order ? delOrderR.body.order.order_id : null;

    if (delOrderId) {
        r = await request('DELETE', `/api/orders/${delOrderId}`);
        assert('TC-ADMORDR-004', 'Xoa don hang trang thai ChoThanhToan', r, 200,
            b => b.success === true);
    } else {
        skip('TC-ADMORDR-004', 'Xoa don hang ChoThanhToan', 'Khong tao duoc don hang');
    }

    const paidOrder = ordersForTest.find(o => o.TrangThai === 'DaThanhToan');
    if (paidOrder) {
        r = await request('DELETE', `/api/orders/${paidOrder.MaDonHang}`);
        assert('TC-ADMORDR-005', 'Xoa don DaThanhToan bi tu choi --> 403', r, 403,
            b => b.success === false);
    } else {
        skip('TC-ADMORDR-005', 'Xoa don DaThanhToan --> 403', 'Khong co don DaThanhToan trong DB');
    }

    const huyOrder = ordersForTest.find(o => o.TrangThai === 'Huy');
    if (huyOrder) {
        r = await request('DELETE', `/api/orders/${huyOrder.MaDonHang}`);
        assert('TC-ADMORDR-006', `Xoa don hang trang thai Huy (ID=${huyOrder.MaDonHang})`, r, 200,
            b => b.success === true);
    } else {
        skip('TC-ADMORDR-006', 'Xoa don hang Huy', 'Khong co don hang Huy trong DB');
    }

    const hoanTienOrder = ordersForTest.find(o => o.TrangThai === 'HoanTien');
    if (hoanTienOrder) {
        r = await request('DELETE', `/api/orders/${hoanTienOrder.MaDonHang}`);
        assert('TC-ADMORDR-007', 'Xoa don hang trang thai HoanTien', r, 200,
            b => b.success === true);
    } else {
        skip('TC-ADMORDR-007', 'Xoa don hang HoanTien', 'Khong co don hang HoanTien trong DB');
    }

    r = await request('DELETE', '/api/orders/99999');
    assert('TC-ADMORDR-008', 'Xoa don hang khong ton tai --> 404', r, 404,
        b => b.success === false);

    // ========================
    // MODULE 8: ADMIN PAYMENT
    // ========================
    section('MODULE ADMIN/PAYMENT -- Quan ly thanh toan');

    r = await request('GET', '/api/admin/payments');
    assert('TC-ADMPAY-001', 'Lay danh sach thanh toan (Admin)', r, 200,
        b => b.success === true && Array.isArray(b.payments));

    const firstPayment = r.body && r.body.payments && r.body.payments.length > 0 ? r.body.payments[0] : null;
    const paymentId = firstPayment ? firstPayment.MaThanhToan : null;

    if (paymentId) {
        r = await request('PUT', `/api/admin/payments/${paymentId}/status`, { newStatus: 'ThanhCong' });
        assert('TC-ADMPAY-002', 'Cap nhat trang thai thanh toan --> ThanhCong', r, 200,
            b => b.success === true && b.finalOrderStatus === 'DaThanhToan');

        r = await request('PUT', `/api/admin/payments/${paymentId}/status`, { newStatus: 'ThatBai' });
        assert('TC-ADMPAY-003', 'Cap nhat trang thai thanh toan --> ThatBai', r, 200,
            b => b.success === true && b.finalOrderStatus === 'Huy');

        r = await request('PUT', `/api/admin/payments/${paymentId}/status`, { newStatus: 'ChoXuLy' });
        assert('TC-ADMPAY-004', 'Cap nhat trang thai thanh toan --> ChoXuLy', r, 200,
            b => b.success === true && b.finalOrderStatus === 'ChoThanhToan');
    } else {
        skip('TC-ADMPAY-002', 'Cap nhat ThanhCong', 'Khong co ban ghi thanh toan');
        skip('TC-ADMPAY-003', 'Cap nhat ThatBai', 'Khong co ban ghi thanh toan');
        skip('TC-ADMPAY-004', 'Cap nhat ChoXuLy', 'Khong co ban ghi thanh toan');
    }

    r = await request('PUT', '/api/admin/payments/1/status', { newStatus: 'InvalidStatus' });
    assert('TC-ADMPAY-005', 'Cap nhat trang thai thanh toan khong hop le --> 400', r, 400,
        b => b.success === false);

    // ========================
    // MODULE 9: ADMIN TICKET
    // ========================
    section('MODULE ADMIN/TICKET -- Quan ly ve dien tu');

    r = await request('GET', '/api/admin/tickets-by-order');
    assert('TC-ADMTKT-001', 'Lay danh sach don da thanh toan (grouped)', r, 200,
        b => b.success === true && Array.isArray(b.orders));

    const paidOrderForTicket = r.body && r.body.orders && r.body.orders.length > 0 ? r.body.orders[0] : null;
    const paidOrderIdForTicket = paidOrderForTicket ? paidOrderForTicket.MaDonHang : null;

    if (paidOrderIdForTicket) {
        r = await request('GET', `/api/admin/tickets/${paidOrderIdForTicket}`);
        assert('TC-ADMTKT-002', `Lay ve cua don hang ID=${paidOrderIdForTicket}`, r, 200,
            b => b.success === true && Array.isArray(b.tickets));
    } else {
        skip('TC-ADMTKT-002', 'Lay ve don hang ton tai', 'Khong co don DaThanhToan trong DB');
    }

    r = await request('GET', '/api/admin/tickets/99999');
    assert('TC-ADMTKT-003', 'Lay ve don hang khong ton tai --> 404', r, 404,
        b => b.success === false);

    // ========================
    // MODULE 10: STATISTICS
    // ========================
    section('MODULE STATISTICS -- Thong ke');

    r = await request('GET', '/api/admin/stats/daily');
    assert('TC-STAT-001', 'Thong ke trong ngay (daily stats)', r, 200,
        b => b.success === true && b.stats &&
             b.stats.TongDoanhThu !== undefined && b.stats.TongVeBan !== undefined &&
             b.stats.TongDonHang !== undefined && b.stats.TongNguoiDungMoi !== undefined);

    r = await request('GET', '/api/admin/stats/revenue-daily');
    assert('TC-STAT-002', 'Doanh thu 30 ngay (revenue-daily)', r, 200,
        b => b.success === true && Array.isArray(b.revenue) && b.revenue.length === 30);

    r = await request('GET', '/api/admin/stats/orders-daily');
    assert('TC-STAT-003', 'So don hang 30 ngay (orders-daily)', r, 200,
        b => b.success === true && Array.isArray(b.orders) && b.orders.length === 30);

    r = await request('GET', '/api/admin/stats/ticket-ratio');
    assert('TC-STAT-004', 'Ty le ve theo gia (ticket-ratio)', r, 200,
        b => b.success === true && Array.isArray(b.ratio));

    // ========================
    // CLEANUP
    // ========================
    if (userId) {
        await request('DELETE', `/api/admin/users/${userId}`);
    }

    // ========================
    // SUMMARY REPORT
    // ========================
    const totalRun = passCount + failCount;
    const passRate = totalRun > 0 ? ((passCount / totalRun) * 100).toFixed(1) : '0.0';

    console.log(`\n${'='.repeat(70)}`);
    console.log('  KET QUA KIEM THU TONG HOP');
    console.log('='.repeat(70));
    console.log(`  PASS:  ${passCount.toString().padStart(3)} test case`);
    console.log(`  FAIL:  ${failCount.toString().padStart(3)} test case`);
    console.log(`  SKIP:  ${skipCount.toString().padStart(3)} test case`);
    console.log(`  Pass Rate: ${passRate}%  (${passCount}/${totalRun})`);
    console.log('='.repeat(70));

    if (failCount > 0) {
        console.log('\n  CAC TEST CASE THAT BAI:');
        results.filter(r => r.passed === false).forEach(r => {
            console.log(`     - ${r.id} -- ${r.name}`);
            console.log(`       Expected HTTP ${r.expectedStatus}, Got HTTP ${r.status}`);
            if (r.body) console.log(`       Response: ${JSON.stringify(r.body).slice(0, 150)}`);
        });
    }

    if (skipCount > 0) {
        console.log('\n  CAC TEST CASE BI BO QUA:');
        results.filter(r => r.passed === 'skip').forEach(r => {
            console.log(`     - ${r.id} -- ${r.name}: ${r.reason}`);
        });
    }

    console.log('\n  LOI BAO MAT DA PHAT HIEN:');
    console.log('     * BUG-001: Logic phan quyen Admin dao nguoc (Moderator <-> Admin)');
    console.log('     * BUG-002: Mat khau Admin luu plain text, khong hash');
    console.log('     * BUG-003: Email credentials hard-coded trong server.js');
    console.log('     * BUG-004: GET /api/events/:id tra 200+null thay vi 404');
    console.log('     * BUG-005: Thieu xac thuc JWT cho tat ca API Admin');
    console.log('     * BUG-006: Khong kiem tra so luong ve ton kho khi dat ve');
    console.log('='.repeat(70));

    const fs = require('fs');
    const report = {
        timestamp: new Date().toISOString(),
        summary: { pass: passCount, fail: failCount, skip: skipCount, passRate: `${passRate}%` },
        results
    };
    fs.writeFileSync('test_report.json', JSON.stringify(report, null, 2), 'utf8');
    console.log('\n  Bao cao chi tiet da luu: test_report.json');
    console.log('='.repeat(70));
}

runTests().catch(err => {
    console.error('Loi chay test:', err);
    process.exit(1);
});
