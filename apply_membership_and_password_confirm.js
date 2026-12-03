#!/usr/bin/env node
/**
 * FitHub Installer:
 * 1. Đồng bộ số buổi PT ở thanh bên (NavigateBar) từ backend qua MembershipContext.
 *    - Loại bỏ việc tự tính hoặc cộng trừ sessionDelta cục bộ trong AppDataContext.
 *    - Sidebar tải membership hiện tại khi vào app hoặc đổi tài khoản.
 *    - Cập nhật profileName hiển thị tên thật của hội viên từ phiên đăng nhập.
 * 2. Nhân viên phải nhập mật khẩu để xác nhận thu tiền:
 *    - Modal riêng hiển thị mã hóa đơn, hội viên, số tiền và ô nhập mật khẩu.
 *    - Gửi mật khẩu lên backend để xác minh với tài khoản nhân viên đang đăng nhập.
 *    - Sai mật khẩu thì trả lỗi và giữ nguyên trạng thái PENDING.
 *    - Đúng mật khẩu mới cập nhật PAID và kích hoạt/gia hạn gói tập.
 *
 * Cách sử dụng:
 *   node apply_membership_and_password_confirm.js --dry-run   # Xem trước các thay đổi
 *   node apply_membership_and_password_confirm.js             # Áp dụng thay đổi (tự động sao lưu .bak)
 *   node apply_membership_and_password_confirm.js --restore   # Khôi phục lại trạng thái ban đầu
 */

const fs = require('fs');
const path = require('path');

const isDryRun = process.argv.includes('--dry-run');
const isRestore = process.argv.includes('--restore');

console.log(`\n======================================================`);
console.log(`   FitHub: PT Session Sidebar Sync & Password Payment Confirm`);
console.log(`   Dry run: ${isDryRun} | Restore: ${isRestore}`);
console.log(`======================================================\n`);

const filesToBackup = [
  'backend/src/main/java/com/fitness/fitness_backend/controller/StaffPaymentController.java',
  'backend/src/main/java/com/fitness/fitness_backend/service/StaffPaymentService.java',
  'frontend/src/services/http.js',
  'frontend/src/context/AppDataContext.js',
  'frontend/src/components/NavigateBar.jsx',
  'frontend/src/pages/staff/StaffDashboard.jsx'
];

const filesCreated = [
  'backend/src/main/java/com/fitness/fitness_backend/dto/request/ConfirmStaffPaymentRequest.java'
];

if (isRestore) {
  console.log('🔄 Đang khôi phục các tệp từ bản sao lưu .bak...');
  let restored = 0;
  for (const rel of filesToBackup) {
    const full = path.resolve(rel);
    const bak = full + '.bak';
    if (fs.existsSync(bak)) {
      if (!isDryRun) {
        fs.copyFileSync(bak, full);
        fs.unlinkSync(bak);
      }
      console.log(`  [RESTORED] ${rel}`);
      restored++;
    }
  }
  for (const rel of filesCreated) {
    const full = path.resolve(rel);
    if (fs.existsSync(full)) {
      if (!isDryRun) fs.unlinkSync(full);
      console.log(`  [REMOVED CREATED FILE] ${rel}`);
    }
  }
  console.log(`\nHoàn tất khôi phục (${restored} tệp).`);
  process.exit(0);
}

function backupFile(rel) {
  const full = path.resolve(rel);
  if (!fs.existsSync(full)) return false;
  const bak = full + '.bak';
  if (!fs.existsSync(bak) && !isDryRun) {
    fs.copyFileSync(full, bak);
    console.log(`  [BACKUP] ${rel} -> ${rel}.bak`);
  }
  return true;
}

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir) && !isDryRun) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ---------------------------------------------------------------------
// 1. Tạo DTO ConfirmStaffPaymentRequest.java
// ---------------------------------------------------------------------
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/dto/request/ConfirmStaffPaymentRequest.java';
  const full = path.resolve(rel);
  ensureDir(full);
  const content = `package com.fitness.fitness_backend.dto.request;

public record ConfirmStaffPaymentRequest(String password) {}
`;
  if (!isDryRun) {
    fs.writeFileSync(full, content, 'utf-8');
  }
  console.log(`  [CREATED] ${rel}`);
}

// ---------------------------------------------------------------------
// 2. Cập nhật StaffPaymentController.java
// ---------------------------------------------------------------------
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/controller/StaffPaymentController.java';
  const full = path.resolve(rel);
  if (fs.existsSync(full)) {
    backupFile(rel);
    const content = `package com.fitness.fitness_backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.ConfirmStaffPaymentRequest;
import com.fitness.fitness_backend.dto.response.StaffPaymentDto;
import com.fitness.fitness_backend.service.StaffPaymentService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/staff/payments")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
@RequiredArgsConstructor
public class StaffPaymentController {

\tprivate final StaffPaymentService staffPaymentService;

\t@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PLANS')")
\t@GetMapping
\tpublic ResponseEntity<List<StaffPaymentDto>> listPayments(@RequestParam(required = false) String status) {
\t\treturn ResponseEntity.ok(staffPaymentService.listPayments(status));
\t}

\t@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PLANS')")
\t@PutMapping("/{id}/confirm")
\tpublic ResponseEntity<StaffPaymentDto> confirmPayment(
\t\t\t@PathVariable Long id,
\t\t\t@RequestBody(required = false) ConfirmStaffPaymentRequest request) {
\t\tString password = request != null ? request.password() : null;
\t\treturn ResponseEntity.ok(staffPaymentService.confirmPaymentWithPassword(id, password));
\t}

\t@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PLANS')")
\t@PutMapping("/{id}/refund")
\tpublic ResponseEntity<StaffPaymentDto> refundPayment(
\t\t\t@PathVariable Long id,
\t\t\t@RequestBody(required = false) Map<String, String> body) {
\t\tString reason = body != null && body.get("reason") != null ? body.get("reason").trim() : "Khách yêu cầu hoàn tiền tại quầy";
\t\treturn ResponseEntity.ok(staffPaymentService.refundPayment(id, reason));
\t}
}
`;
    if (!isDryRun) {
      fs.writeFileSync(full, content, 'utf-8');
    }
    console.log(`  [UPDATED] ${rel} (nhận mật khẩu xác nhận từ client)`);
  }
}

// ---------------------------------------------------------------------
// 3. Cập nhật StaffPaymentService.java
// ---------------------------------------------------------------------
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/service/StaffPaymentService.java';
  const full = path.resolve(rel);
  if (fs.existsSync(full)) {
    backupFile(rel);
    const content = `package com.fitness.fitness_backend.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fitness.fitness_backend.dto.response.PlanDto;
import com.fitness.fitness_backend.dto.response.StaffPaymentDto;
import com.fitness.fitness_backend.entity.AuditAction;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository.AccountRow;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository.InvoiceRow;
import com.fitness.fitness_backend.repository.jdbc.MembershipJdbcRepository.Row;
import com.fitness.fitness_backend.repository.jdbc.PlanJdbcRepository;
import com.fitness.fitness_backend.security.AuthPrincipal;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.payment.PaymentGateway;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StaffPaymentService {

\tprivate final MembershipJdbcRepository memberships;
\tprivate final PlanJdbcRepository plans;
\tprivate final AuditService auditService;
\tprivate final PaymentGateway paymentGateway;
\tprivate final Clock clock;
\tprivate final AccountJdbcRepository accounts;
\tprivate final PasswordEncoder passwordEncoder;

\t@Transactional(readOnly = true)
\tpublic List<StaffPaymentDto> listPayments(String status) {
\t\treturn memberships.findAllStaffInvoices(status).stream()
\t\t\t\t.map(r -> new StaffPaymentDto(
\t\t\t\t\t\tr.id(),
\t\t\t\t\t\tString.format("PAY-%06d", r.id()),
\t\t\t\t\t\tr.membershipId(),
\t\t\t\t\t\tr.memberId(),
\t\t\t\t\t\tr.memberName(),
\t\t\t\t\t\tr.memberPhone(),
\t\t\t\t\t\tr.planName(),
\t\t\t\t\t\tr.amount(),
\t\t\t\t\t\tr.method(),
\t\t\t\t\t\tr.status(),
\t\t\t\t\t\tr.createdDate(),
\t\t\t\t\t\tr.paidDate()
\t\t\t\t))
\t\t\t\t.toList();
\t}

\t@Transactional
\tpublic StaffPaymentDto confirmPaymentWithPassword(long invoiceId, String password) {
\t\tif (password == null || password.isBlank()) {
\t\t\tthrow ApiException.badRequest("Vui lòng nhập mật khẩu xác nhận của nhân viên.",
\t\t\t\t\tMap.of("password", "Mật khẩu không được để trống."));
\t\t}

\t\tAuthPrincipal current = CurrentUser.require();
\t\tAccountRow staffAccount = accounts.findById(current.accountId())
\t\t\t\t.orElseThrow(() -> ApiException.unauthorized("Tài khoản nhân viên không hợp lệ."));

\t\tif (!passwordEncoder.matches(password, staffAccount.passwordHash())) {
\t\t\tthrow ApiException.badRequest("Mật khẩu xác nhận không chính xác. Hóa đơn vẫn giữ trạng thái chờ thu.",
\t\t\t\t\tMap.of("password", "Mật khẩu không chính xác."));
\t\t}

\t\treturn confirmPayment(invoiceId);
\t}

\t@Transactional
\tpublic StaffPaymentDto confirmPayment(long invoiceId) {
\t\tInvoiceRow invoice = memberships.findInvoiceForUpdate(invoiceId)
\t\t\t\t.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn " + invoiceId));

\t\tif (!"PENDING".equalsIgnoreCase(invoice.status())) {
\t\t\tthrow new ResponseStatusException(HttpStatus.CONFLICT,
\t\t\t\t\t"Hóa đơn #" + invoiceId + " không ở trạng thái PENDING (hiện tại: " + invoice.status() + ")");
\t\t}

\t\tRow mm = memberships.findMembershipForUpdate(invoice.membershipId())
\t\t\t\t.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy gói tập của hóa đơn"));

\t\tPlanDto plan = plans.findActiveById(mm.planId())
\t\t\t\t.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy gói tập"));

\t\tLocalDate today = LocalDate.now(clock);

\t\tif ("PENDING".equalsIgnoreCase(mm.status())) {
\t\t\tLocalDate endDate = today.plus(plan.durationDays(), ChronoUnit.DAYS);
\t\t\tmemberships.activateMembership(mm.id(), today, endDate);
\t\t} else if ("ACTIVE".equalsIgnoreCase(mm.status())) {
\t\t\tLocalDate newEnd = mm.endDate().isBefore(today) ? today.plus(plan.durationDays(), ChronoUnit.DAYS)
\t\t\t\t\t: mm.endDate().plus(plan.durationDays(), ChronoUnit.DAYS);
\t\t\tmemberships.extend(mm.id(), plan.id(), newEnd, plan.ptSessions());
\t\t}

\t\tmemberships.updateInvoiceStatus(invoiceId, "PAID", true);

\t\tString actor = "system";
\t\ttry {
\t\t\tactor = CurrentUser.require().email();
\t\t} catch (Exception ignored) {
\t\t}

\t\tauditService.logChange("payment_invoice", invoiceId, AuditAction.UPDATE,
\t\t\t\tMap.of("status", "PENDING", "confirmed_by", actor),
\t\t\t\tMap.of("status", "PAID", "paid_at", today.toString(), "confirmed_by", actor));

\t\treturn getStaffPayment(invoiceId);
\t}

\t@Transactional
\tpublic StaffPaymentDto refundPayment(long invoiceId, String reason) {
\t\tInvoiceRow invoice = memberships.findInvoiceForUpdate(invoiceId)
\t\t\t\t.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn " + invoiceId));

\t\tif ("REFUNDED".equalsIgnoreCase(invoice.status())) {
\t\t\tthrow new ResponseStatusException(HttpStatus.CONFLICT, "Hóa đơn này đã được hoàn tiền trước đó.");
\t\t}
\t\tif (!"PAID".equalsIgnoreCase(invoice.status())) {
\t\t\tthrow new ResponseStatusException(HttpStatus.CONFLICT,
\t\t\t\t\t"Chỉ có thể hoàn tiền cho hóa đơn đã thanh toán (PAID). Trạng thái hiện tại: " + invoice.status());
\t\t}

\t\tmemberships.findMembershipForUpdate(invoice.membershipId())
\t\t\t\t.ifPresent(m -> memberships.cancel(m.id()));

\t\tpaymentGateway.refund(invoiceId, invoice.amount(), reason);

\t\tmemberships.updateInvoiceStatus(invoiceId, "REFUNDED", false);

\t\tauditService.logChange("payment_invoice", invoiceId, AuditAction.UPDATE,
\t\t\t\tMap.of("status", "PAID"),
\t\t\t\tMap.of("status", "REFUNDED", "reason", reason != null ? reason : "Staff refund"));

\t\treturn getStaffPayment(invoiceId);
\t}

\tprivate StaffPaymentDto getStaffPayment(long invoiceId) {
\t\treturn memberships.findAllStaffInvoices(null).stream()
\t\t\t\t.filter(r -> r.id() == invoiceId)
\t\t\t\t.findFirst()
\t\t\t\t.map(r -> new StaffPaymentDto(
\t\t\t\t\t\tr.id(),
\t\t\t\t\t\tString.format("PAY-%06d", r.id()),
\t\t\t\t\t\tr.membershipId(),
\t\t\t\t\t\tr.memberId(),
\t\t\t\t\t\tr.memberName(),
\t\t\t\t\t\tr.memberPhone(),
\t\t\t\t\t\tr.planName(),
\t\t\t\t\t\tr.amount(),
\t\t\t\t\t\tr.method(),
\t\t\t\t\t\tr.status(),
\t\t\t\t\t\tr.createdDate(),
\t\t\t\t\t\tr.paidDate()
\t\t\t\t))
\t\t\t\t.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hóa đơn vừa cập nhật"));
\t}
}
`;
    if (!isDryRun) {
      fs.writeFileSync(full, content, 'utf-8');
    }
    console.log(`  [UPDATED] ${rel} (xác thực mật khẩu nhân viên qua PasswordEncoder)`);
  }
}

// ---------------------------------------------------------------------
// 4. Cập nhật frontend/src/services/http.js
// ---------------------------------------------------------------------
{
  const rel = 'frontend/src/services/http.js';
  const full = path.resolve(rel);
  if (fs.existsSync(full)) {
    backupFile(rel);
    let c = fs.readFileSync(full, 'utf-8');
    const oldConfirm = "confirmStaffPayment: (invoiceId) => request('PUT', `/api/staff/payments/${invoiceId}/confirm`),";
    const newConfirm = "confirmStaffPayment: (invoiceId, password) => request('PUT', `/api/staff/payments/${invoiceId}/confirm`, { body: { password } }),";
    if (c.includes(oldConfirm)) {
      c = c.replace(oldConfirm, newConfirm);
      if (!isDryRun) fs.writeFileSync(full, c, 'utf-8');
      console.log(`  [UPDATED] ${rel} (gửi password trong confirmStaffPayment)`);
    } else {
      console.log(`  [OK] ${rel} đã hỗ trợ confirmStaffPayment với mật khẩu`);
    }
  }
}

// ---------------------------------------------------------------------
// 5. Cập nhật frontend/src/context/AppDataContext.js
// ---------------------------------------------------------------------
{
  const rel = 'frontend/src/context/AppDataContext.js';
  const full = path.resolve(rel);
  if (fs.existsSync(full)) {
    backupFile(rel);
    let c = fs.readFileSync(full, 'utf-8');
    const targetDelta = `  const sessionDelta = (data.sessionDeltas || {})[CURRENT_MEMBER.id] || 0
  // Gói và ngày hiệu lực do server quyết định; lượt PT trừ cục bộ của luồng đặt lịch demo cộng thêm vào
  const membership = {
    ...apiMembership,
    remainingSessions: Math.max(
      0,
      Math.min(apiMembership.totalSessions, apiMembership.remainingSessions + sessionDelta),
    ),
  }`;

    const replacementDelta = `  // Gói, ngày hiệu lực và số buổi PT do server quyết định (không tự tính qua sessionDelta)
  const membership = {
    ...apiMembership,
    remainingSessions: apiMembership.remainingSessions,
  }`;

    if (c.includes(targetDelta)) {
      c = c.replace(targetDelta, replacementDelta);
      if (!isDryRun) fs.writeFileSync(full, c, 'utf-8');
      console.log(`  [UPDATED] ${rel} (loại bỏ sessionDelta cục bộ)`);
    } else {
      console.log(`  [OK] ${rel} đã được cập nhật trước đó`);
    }
  }
}

// ---------------------------------------------------------------------
// 6. Cập nhật frontend/src/components/NavigateBar.jsx
// ---------------------------------------------------------------------
{
  const rel = 'frontend/src/components/NavigateBar.jsx';
  const full = path.resolve(rel);
  if (fs.existsSync(full)) {
    backupFile(rel);
    let c = fs.readFileSync(full, 'utf-8');
    let modified = false;

    // 6.1 Import useMembership
    if (!c.includes("from ../context/MembershipContext")) {
      if (c.includes("import { useAppData, CURRENT_MEMBER } from ../context/AppDataContext")) {
        c = c.replace(
          "import { useAppData, CURRENT_MEMBER } from ../context/AppDataContext",
          "import { useAppData } from ../context/AppDataContext\nimport { useMembership, EMPTY_MEMBERSHIP } from ../context/MembershipContext"
        );
      } else if (c.includes("import { useAppData } from ../context/AppDataContext")) {
        c = c.replace(
          "import { useAppData } from ../context/AppDataContext",
          "import { useAppData } from ../context/AppDataContext\nimport { useMembership, EMPTY_MEMBERSHIP } from ../context/MembershipContext"
        );
      }
      modified = true;
    }

    // 6.2 Lấy membership từ useMembership
    if (c.includes("  const { membership } = useAppData()")) {
      c = c.replace(
        "  const { membership } = useAppData()",
        "  const { membership: memberMembership, refresh: refreshMembership } = useMembership()\n  const membership = memberMembership || EMPTY_MEMBERSHIP"
      );
      modified = true;
    }

    // 6.3 profileName hiển thị tên thật từ phiên
    const oldName = `  const profileName =\n    role === 'PT' ? user?.fullName || user?.email || 'Huấn luyện viên' : CURRENT_MEMBER.name`;
    const newName = `  const profileName =\n    role === 'PT'\n      ? user?.fullName || user?.email || 'Huấn luyện viên'\n      : user?.fullName || user?.email || 'Hội viên'`;
    if (c.includes(oldName)) {
      c = c.replace(oldName, newName);
      modified = true;
    }

    // 6.4 Tải membership khi vào app hoặc đổi tài khoản
    if (!c.includes("refreshMembership().catch(() => {})")) {
      const targetEffect = "  useEffect(() => {\n    if (role !== 'PT') {\n      setPendingCount(0)\n      return undefined\n    }";
      const replacementEffect = "  useEffect(() => {\n    if (role === 'MEMBER') {\n      refreshMembership().catch(() => {})\n    }\n  }, [role, user?.id, refreshMembership])\n\n  useEffect(() => {\n    if (role !== 'PT') {\n      setPendingCount(0)\n      return undefined\n    }";
      if (c.includes(targetEffect)) {
        c = c.replace(targetEffect, replacementEffect);
        modified = true;
      }
    }

    // 6.5 Hiển thị số buổi từ context
    if (c.includes("PT: <strong>{membership.remainingSessions}</strong> buổi còn lại")) {
      c = c.replace(
        "PT: <strong>{membership.remainingSessions}</strong> buổi còn lại",
        "PT: <strong>{membership?.remainingSessions ?? 0}</strong> buổi còn lại"
      );
      modified = true;
    }

    if (modified && !isDryRun) fs.writeFileSync(full, c, 'utf-8');
    if (modified) console.log(`  [UPDATED] ${rel} (đồng bộ số buổi PT từ backend vào sidebar)`);
  }
}

// ---------------------------------------------------------------------
// 7. Cập nhật frontend/src/pages/staff/StaffDashboard.jsx
// ---------------------------------------------------------------------
{
  const rel = 'frontend/src/pages/staff/StaffDashboard.jsx';
  const full = path.resolve(rel);
  if (fs.existsSync(full)) {
    backupFile(rel);
    let c = fs.readFileSync(full, 'utf-8');
    let modified = false;

    // 7.1 Thêm state cho confirmModal
    const targetState = "  const [refundModal, setRefundModal] = useState(null)\n  const [refundReason, setRefundReason] = useState('')";
    const replacementState = `  const [refundModal, setRefundModal] = useState(null)\n  const [refundReason, setRefundReason] = useState('')\n  const [confirmModal, setConfirmModal] = useState(null)\n  const [confirmPassword, setConfirmPassword] = useState('')\n  const [confirmError, setConfirmError] = useState('')`;
    if (c.includes(targetState) && !c.includes('const [confirmModal, setConfirmModal]')) {
      c = c.replace(targetState, replacementState);
      modified = true;
    }

    // 7.2 Thay handleConfirmPayment
    const oldHandleConfirm = `  const handleConfirmPayment = async (inv) => {
    if (
      !window.confirm(
        \`Xác nhận đã thu \${money(inv.amount)} cho hóa đơn \${inv.code} của hội viên \${inv.memberName}?\`,
      )
    )
      return
    setPaymentActionLoading(true)
    try {
      await api.confirmStaffPayment(inv.id)
      alert(\`Đã xác nhận thu tiền thành công cho hóa đơn \${inv.code}! Gói tập đã được kích hoạt.\`)
      await loadPayments()
    } catch (err) {
      alert(\`Lỗi xác nhận: \${err.message || 'Không thể xác nhận'}\`)
    } finally {
      setPaymentActionLoading(false)
    }
  }`;

    const newHandleConfirm = `  const handleOpenConfirmModal = (inv) => {
    setConfirmModal(inv)
    setConfirmPassword('')
    setConfirmError('')
  }

  const handleConfirmPaymentSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!confirmModal) return
    if (!confirmPassword.trim()) {
      setConfirmError('Vui lòng nhập mật khẩu tài khoản của bạn để xác nhận thu tiền.')
      return
    }
    setPaymentActionLoading(true)
    setConfirmError('')
    try {
      await api.confirmStaffPayment(confirmModal.id, confirmPassword)
      alert(\`Đã xác nhận thu tiền thành công cho hóa đơn \${confirmModal.code}! Gói tập đã được kích hoạt.\`)
      setConfirmModal(null)
      setConfirmPassword('')
      await loadPayments()
    } catch (err) {
      setConfirmError(err.message || 'Mật khẩu không chính xác hoặc lỗi hệ thống.')
    } finally {
      setPaymentActionLoading(false)
    }
  }`;

    if (c.includes(oldHandleConfirm)) {
      c = c.replace(oldHandleConfirm, newHandleConfirm);
      modified = true;
    }

    // 7.3 Nút mở modal xác nhận
    if (c.includes('onClick={() => handleConfirmPayment(p)}')) {
      c = c.replace('onClick={() => handleConfirmPayment(p)}', 'onClick={() => handleOpenConfirmModal(p)}');
      modified = true;
    }

    // 7.4 Thêm modal nhập mật khẩu
    const targetRefundModalEnd = `                      <div className="mt-6 flex justify-end gap-3">
                        <button
                          className="btn-secondary text-sm px-4 py-2"
                          onClick={() => setRefundModal(null)}
                          disabled={paymentActionLoading}
                        >
                          Hủy bỏ
                        </button>
                        <button
                          className="btn-primary text-sm px-4 py-2 bg-rose-600 hover:bg-rose-500"
                          onClick={handleRefundPayment}
                          disabled={paymentActionLoading}
                        >
                          {paymentActionLoading ? 'Đang xử lý…' : 'Xác nhận hoàn tiền'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}`;

    const modalAddition = `                      <div className="mt-6 flex justify-end gap-3">
                        <button
                          className="btn-secondary text-sm px-4 py-2"
                          onClick={() => setRefundModal(null)}
                          disabled={paymentActionLoading}
                        >
                          Hủy bỏ
                        </button>
                        <button
                          className="btn-primary text-sm px-4 py-2 bg-rose-600 hover:bg-rose-500"
                          onClick={handleRefundPayment}
                          disabled={paymentActionLoading}
                        >
                          {paymentActionLoading ? 'Đang xử lý…' : 'Xác nhận hoàn tiền'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Modal xác nhận thu tiền với mật khẩu nhân viên */}
                {confirmModal && (
                  <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <span className="text-emerald-400">💵</span> Xác nhận thu tiền
                        </h3>
                        <span className="font-mono-code text-xs px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                          {confirmModal.code}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2 text-sm text-slate-300 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Hội viên:</span>
                          <strong className="text-white">{confirmModal.memberName}</strong>
                        </div>
                        {confirmModal.memberPhone && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Số điện thoại:</span>
                            <span className="font-mono-code text-slate-200">{confirmModal.memberPhone}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-slate-400">Gói tập:</span>
                          <span className="text-white font-medium">{confirmModal.planName}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-800/80 pt-2">
                          <span className="text-slate-400">Số tiền cần thu:</span>
                          <strong className="text-emerald-400 font-mono-code text-base">{money(confirmModal.amount)}</strong>
                        </div>
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Phương thức:</span>
                          <span>{confirmModal.method === 'CASH' ? 'Tiền mặt tại quầy' : confirmModal.method}</span>
                        </div>
                      </div>

                      <form onSubmit={handleConfirmPaymentSubmit} className="mt-4">
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider font-mono-code">
                          Mật khẩu tài khoản nhân viên <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="password"
                          autoFocus
                          autoComplete="current-password"
                          required
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="Nhập mật khẩu tài khoản của bạn để xác thực..."
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value)
                            setConfirmError('')
                          }}
                        />
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          🔒 Thao tác yêu cầu mật khẩu để xác thực quyền thu ngân và ghi nhận vào nhật ký hệ thống.
                        </p>

                        {confirmError && (
                          <div role="alert" className="mt-3 p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs font-mono-code flex items-start gap-2">
                            <span>⚠️</span>
                            <span className="flex-1 leading-relaxed">{confirmError}</span>
                          </div>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                          <button
                            type="button"
                            className="btn-secondary text-sm px-4 py-2"
                            onClick={() => {
                              setConfirmModal(null)
                              setConfirmPassword('')
                              setConfirmError('')
                            }}
                            disabled={paymentActionLoading}
                          >
                            Hủy bỏ
                          </button>
                          <button
                            type="submit"
                            className="btn-primary text-sm px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                            disabled={paymentActionLoading || !confirmPassword.trim()}
                          >
                            {paymentActionLoading ? 'Đang xác thực…' : 'Xác nhận đã thu'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}`;

    if (c.includes(targetRefundModalEnd) && !c.includes('confirmModal && (')) {
      c = c.replace(targetRefundModalEnd, modalAddition);
      modified = true;
    }

    if (modified && !isDryRun) fs.writeFileSync(full, c, 'utf-8');
    if (modified) console.log(`  [UPDATED] ${rel} (popup xác nhận thu tiền kèm mật khẩu)`);
  }
}

console.log(`\n======================================================`);
console.log(`✅ Hoàn tất thiết lập tính năng.`);
if (isDryRun) {
  console.log(`ℹ️ Đây là chế độ dry-run, chưa có tệp nào bị thay đổi.`);
} else {
  console.log(`👉 Bạn có thể khởi động lại backend và frontend để trải nghiệm.`);
}
console.log(`======================================================\n`);
