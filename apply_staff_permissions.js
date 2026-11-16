/**
 * Script cập nhật kiểm tra quyền chi tiết (PERM_*) cho Staff tại backend Spring Boot.
 * Tương thích hoàn toàn với Windows (CRLF, tab, spaces) và có tính năng idempotent
 * (tự động phát hiện các file đã được sửa từ lần chạy trước để không báo lỗi trùng lặp).
 *
 * Cách chạy:
 *   node apply_staff_permissions.js
 *
 * Tùy chọn:
 *   node apply_staff_permissions.js --dry-run   (Chạy thử nghiệm kiểm tra, không ghi file)
 *   node apply_staff_permissions.js --restore   (Khôi phục lại file gốc từ các file .bak)
 */
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const dryRun = process.argv.includes('--dry-run');
const restore = process.argv.includes('--restore');

const updated = [];
const skipped = [];

const TARGET_FILES = [
  'backend/src/main/java/com/fitness/fitness_backend/repository/jdbc/AccountJdbcRepository.java',
  'backend/src/main/java/com/fitness/fitness_backend/security/TokenAuthFilter.java',
  'backend/src/main/java/com/fitness/fitness_backend/config/SecurityConfig.java',
  'backend/src/main/java/com/fitness/fitness_backend/controller/StaffOperationController.java',
  'backend/src/main/java/com/fitness/fitness_backend/controller/StaffController.java',
  'backend/src/main/java/com/fitness/fitness_backend/controller/AdminPlanController.java',
  'backend/src/main/java/com/fitness/fitness_backend/controller/AdminEmployeeController.java'
];

if (restore) {
  console.log('--- Khôi phục từ bản sao lưu .bak ---');
  let restoredCount = 0;
  for (const rel of TARGET_FILES) {
    const full = path.join(root, rel);
    const backup = `${full}.bak`;
    if (fs.existsSync(backup)) {
      fs.copyFileSync(backup, full);
      console.log(`Đã khôi phục: ${rel}`);
      restoredCount++;
    }
  }
  console.log(`Hoàn tất khôi phục ${restoredCount} file.`);
  process.exit(0);
}

function read(rel) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Không tìm thấy file: ${rel}\nHãy đảm bảo bạn đang đứng ở thư mục gốc của dự án Software_Engineeer_Final_Project.`);
  }
  return fs.readFileSync(full, 'utf8');
}

function write(rel, original, next) {
  if (original === next) {
    skipped.push(rel);
    return;
  }
  if (!dryRun) {
    const full = path.join(root, rel);
    const backup = `${full}.bak`;
    if (!fs.existsSync(backup)) {
      fs.copyFileSync(full, backup);
    }
    fs.writeFileSync(full, next, 'utf8');
  }
  updated.push(rel);
}

// 1. AccountJdbcRepository.java
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/repository/jdbc/AccountJdbcRepository.java';
  const original = read(rel);
  if (original.includes('findPermissionsByAccountId')) {
    skipped.push(rel);
  } else {
    let next = original;
    if (!next.includes('import java.util.List;')) {
      next = next.replace(/(import java\.util\.Optional;\r?\n)/, 'import java.util.List;\n$1');
    }
    const methodRegex = /([ \t]*)(public long insertAccount\s*\()/;
    if (!methodRegex.test(next)) {
      throw new Error(`${rel}: Không tìm thấy phương thức insertAccount để chèn findPermissionsByAccountId`);
    }
    next = next.replace(methodRegex, (match, indent) => {
      return `${indent}public List<String> findPermissionsByAccountId(long accountId) {\n` +
        `${indent}\treturn jdbc.query("SELECT permission_code FROM staff_permission WHERE account_id = :id",\n` +
        `${indent}\t\t\tnew MapSqlParameterSource("id", accountId), (rs, i) -> rs.getString("permission_code"));\n` +
        `${indent}}\n\n${match}`;
    });
    write(rel, original, next);
  }
}

// 2. TokenAuthFilter.java
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/security/TokenAuthFilter.java';
  const original = read(rel);
  if (original.includes('findPermissionsByAccountId') || original.includes('PERM_')) {
    skipped.push(rel);
  } else {
    let next = original;
    if (!next.includes('import java.util.ArrayList;')) {
      next = next.replace(/(import java\.util\.List;\r?\n)/, 'import java.util.ArrayList;\nimport java.util.List;\nimport java.util.Locale;\nimport java.util.Set;\n');
    }
    if (!next.includes('import org.springframework.security.core.GrantedAuthority;')) {
      next = next.replace(/(import org\.springframework\.security\.core\.authority\.SimpleGrantedAuthority;\r?\n)/, 'import org.springframework.security.core.GrantedAuthority;\n$1');
    }

    const blockRegex = /AuthPrincipal\s+principal\s*=\s*new\s+AuthPrincipal\s*\([^;]+;\s*UsernamePasswordAuthenticationToken\s+auth\s*=\s*new\s+UsernamePasswordAuthenticationToken\s*\(\s*principal\s*,\s*null\s*,\s*List\.of\s*\(\s*new\s+SimpleGrantedAuthority\s*\(\s*"ROLE_"\s*\+\s*principal\.role\(\)\s*\)\s*\)\s*\);/;
    if (!blockRegex.test(next)) {
      throw new Error(`${rel}: Không tìm thấy khối xác thực UsernamePasswordAuthenticationToken`);
    }

    const replacement =
      `List<GrantedAuthority> authorities = new ArrayList<>();\n` +
      `\t\t\t\t\tauthorities.add(new SimpleGrantedAuthority("ROLE_" + account.get().role()));\n` +
      `\t\t\t\t\tif ("ADMIN".equalsIgnoreCase(account.get().role())) {\n` +
      `\t\t\t\t\t\tfor (String permission : Set.of("members", "pts", "plans", "bookings", "reports", "payroll")) {\n` +
      `\t\t\t\t\t\t\tauthorities.add(new SimpleGrantedAuthority("PERM_" + permission.toUpperCase(Locale.ROOT)));\n` +
      `\t\t\t\t\t\t}\n` +
      `\t\t\t\t\t} else if ("STAFF".equalsIgnoreCase(account.get().role())) {\n` +
      `\t\t\t\t\t\tSet<String> allowed = Set.of("members", "pts", "plans", "bookings", "reports", "payroll");\n` +
      `\t\t\t\t\t\tfor (String permission : accounts.findPermissionsByAccountId(account.get().id())) {\n` +
      `\t\t\t\t\t\t\tif (permission != null && allowed.contains(permission.trim().toLowerCase(Locale.ROOT))) {\n` +
      `\t\t\t\t\t\t\t\tauthorities.add(new SimpleGrantedAuthority("PERM_" + permission.trim().toUpperCase(Locale.ROOT)));\n` +
      `\t\t\t\t\t\t\t}\n` +
      `\t\t\t\t\t\t}\n` +
      `\t\t\t\t\t}\n` +
      `\t\t\t\t\tAuthPrincipal principal = new AuthPrincipal(account.get().id(), account.get().role(), account.get().email());\n` +
      `\t\t\t\t\tUsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);`;

    next = next.replace(blockRegex, replacement);
    write(rel, original, next);
  }
}

// 3. SecurityConfig.java
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/config/SecurityConfig.java';
  const original = read(rel);
  if (original.includes('/api/admin/plans/**') || original.includes('/api/admin/payroll/**')) {
    skipped.push(rel);
  } else {
    const regex = /([ \t]*)(\.requestMatchers\s*\(\s*["']\/api\/admin\/\*\*["']\s*\)\s*\.hasRole\s*\(\s*["']ADMIN["']\s*\))/;
    if (!regex.test(original)) {
      throw new Error(`${rel}: Không tìm thấy khớp .requestMatchers("/api/admin/**").hasRole("ADMIN")`);
    }
    const next = original.replace(regex, (match, indent, rule) => {
      return `${indent}.requestMatchers("/api/admin/plans/**", "/api/admin/payroll/**").hasAnyRole("ADMIN", "STAFF")\n${indent}${rule}`;
    });
    write(rel, original, next);
  }
}

// 4. StaffOperationController.java
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/controller/StaffOperationController.java';
  const original = read(rel);
  if (original.includes('PERM_PTS') || original.includes('PERM_MEMBERS')) {
    skipped.push(rel);
  } else {
    let next = original;
    const mappings = [
      { regex: /([ \t]*)(@GetMapping\s*\(\s*["']\/pts["']\s*\))/, perm: 'PTS' },
      { regex: /([ \t]*)(@PutMapping\s*\(\s*["']\/pts\/\{id\}\/status["']\s*\))/, perm: 'PTS' },
      { regex: /([ \t]*)(@GetMapping\s*\(\s*["']\/members["']\s*\))/, perm: 'MEMBERS' },
      { regex: /([ \t]*)(@PostMapping\s*\(\s*["']\/members["']\s*\))/, perm: 'MEMBERS' },
      { regex: /([ \t]*)(@PutMapping\s*\(\s*["']\/members\/\{id\}\/status["']\s*\))/, perm: 'MEMBERS' },
    ];
    for (const item of mappings) {
      if (!item.regex.test(next)) {
        throw new Error(`${rel}: Không tìm thấy endpoint khớp cho quyền ${item.perm}`);
      }
      next = next.replace(item.regex, (match, indent, ann) => {
        return `${indent}@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_${item.perm}')")\n${indent}${ann}`;
      });
    }
    write(rel, original, next);
  }
}

// 5. StaffController.java
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/controller/StaffController.java';
  const original = read(rel);
  if (original.includes('PERM_BOOKINGS')) {
    skipped.push(rel);
  } else {
    const regex = /([ \t]*)(@PutMapping\s*\(\s*["']\/bookings\/\{bookingId\}\/cancel["']\s*\))/;
    if (!regex.test(original)) {
      throw new Error(`${rel}: Không tìm thấy @PutMapping("/bookings/{bookingId}/cancel")`);
    }
    const next = original.replace(regex, (match, indent, ann) => {
      return `${indent}@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_BOOKINGS')")\n${indent}${ann}`;
    });
    write(rel, original, next);
  }
}

// 6. AdminPlanController.java
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/controller/AdminPlanController.java';
  const original = read(rel);
  if (original.includes('PERM_PLANS')) {
    skipped.push(rel);
  } else {
    const regex = /@PreAuthorize\s*\(\s*["']hasAnyRole\('ADMIN',\s*'STAFF'\)["']\s*\)/;
    if (!regex.test(original)) {
      throw new Error(`${rel}: Không tìm thấy @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")`);
    }
    const next = original.replace(regex, '@PreAuthorize("hasRole(\'ADMIN\') or hasAuthority(\'PERM_PLANS\')")');
    write(rel, original, next);
  }
}

// 7. AdminEmployeeController.java
{
  const rel = 'backend/src/main/java/com/fitness/fitness_backend/controller/AdminEmployeeController.java';
  const original = read(rel);
  if (original.includes('PERM_PAYROLL')) {
    skipped.push(rel);
  } else {
    let next = original;
    const classAuthRegex = /@PreAuthorize\s*\(\s*["']hasRole\('ADMIN'\)["']\s*\)\r?\n(?=[ \t]*@RequiredArgsConstructor\r?\n[ \t]*public class AdminEmployeeController)/;
    if (classAuthRegex.test(next)) {
      next = next.replace(classAuthRegex, '');
    } else {
      next = next.replace(/@PreAuthorize\s*\(\s*["']hasRole\('ADMIN'\)["']\s*\)\s*/, '');
    }

    const mappings = [
      { regex: /([ \t]*)(@GetMapping\s*\(\s*["']\/employees["']\s*\))/, expr: "hasRole('ADMIN')" },
      { regex: /([ \t]*)(@PostMapping\s*\(\s*["']\/employees["']\s*\))/, expr: "hasRole('ADMIN')" },
      { regex: /([ \t]*)(@PutMapping\s*\(\s*["']\/employees\/\{id\}["']\s*\))/, expr: "hasRole('ADMIN')" },
      { regex: /([ \t]*)(@GetMapping\s*\(\s*["']\/payroll["']\s*\))/, expr: "hasRole('ADMIN') or hasAuthority('PERM_PAYROLL')" },
      { regex: /([ \t]*)(@PostMapping\s*\(\s*["']\/payroll["']\s*\))/, expr: "hasRole('ADMIN') or hasAuthority('PERM_PAYROLL')" },
    ];
    for (const item of mappings) {
      if (!item.regex.test(next)) {
        throw new Error(`${rel}: Không tìm thấy endpoint khớp cho ${item.expr}`);
      }
      next = next.replace(item.regex, (match, indent, ann) => {
        return `${indent}@PreAuthorize("${item.expr}")\n${indent}${ann}`;
      });
    }
    write(rel, original, next);
  }
}

console.log('----------------------------------------------------');
if (dryRun) {
  console.log('[DRY RUN] Kiểm tra hoàn tất:');
  console.log(` - File sẵn sàng cập nhật: ${updated.length}`);
  console.log(` - File đã có sẵn cấu hình: ${skipped.length}`);
} else {
  console.log(`[THÀNH CÔNG] Đã cập nhật ${updated.length} file, giữ nguyên ${skipped.length} file đã có sẵn:`);
  for (const rel of updated) {
    console.log(`  + Đã cập nhật: ${rel} (tạo .bak)`);
  }
  for (const rel of skipped) {
    console.log(`  = Đã cập nhật trước đó: ${rel}`);
  }
  console.log('----------------------------------------------------');
  console.log('Tất cả các file đều an toàn. Bạn có thể khởi động lại backend để kiểm tra.');
}
