package com.fitness.fitness_backend.security;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.Optional;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository.AccountRow;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Đọc "Authorization: Bearer ...", xác thực chữ ký + hạn, rồi tra DB để chắc tài khoản còn ACTIVE và role không đổi.
 * Token sai/hết hạn thì request đi tiếp như chưa đăng nhập (đường dẫn cần đăng nhập sẽ trả 401).
 */
public class TokenAuthFilter extends OncePerRequestFilter {

	private static final String PREFIX = "Bearer ";

	private final TokenCodec tokens;

	private final AccountJdbcRepository accounts;

	public TokenAuthFilter(TokenCodec tokens, AccountJdbcRepository accounts) {
		this.tokens = tokens;
		this.accounts = accounts;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		String header = request.getHeader("Authorization");
		if (header != null && header.startsWith(PREFIX)) {
			Optional<TokenCodec.Verified> verified = tokens.verify(header.substring(PREFIX.length()).trim());
			if (verified.isPresent()) {
				Optional<AccountRow> account = accounts.findById(verified.get().accountId());
				if (account.isPresent() && "ACTIVE".equals(account.get().status())
						&& account.get().role().equals(verified.get().role())) {
					List<GrantedAuthority> authorities = new ArrayList<>();
					authorities.add(new SimpleGrantedAuthority("ROLE_" + account.get().role()));
					if ("ADMIN".equalsIgnoreCase(account.get().role())) {
						for (String permission : Set.of("members", "pts", "plans", "bookings", "reports", "payroll")) {
							authorities.add(new SimpleGrantedAuthority("PERM_" + permission.toUpperCase(Locale.ROOT)));
						}
					} else if ("STAFF".equalsIgnoreCase(account.get().role())) {
						Set<String> allowed = Set.of("members", "pts", "plans", "bookings", "reports", "payroll");
						List<String> perms = accounts.findPermissionsByAccountId(account.get().id());
						for (String permission : perms) {
							if (permission != null && allowed.contains(permission.trim().toLowerCase(Locale.ROOT))) {
								authorities.add(new SimpleGrantedAuthority("PERM_" + permission.trim().toUpperCase(Locale.ROOT)));
							}
						}
					}
					AuthPrincipal principal = new AuthPrincipal(account.get().id(), account.get().role(),
							account.get().email());
					UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(principal, null,
							authorities);
					SecurityContextHolder.getContext().setAuthentication(auth);
				}
			}
		}
		chain.doFilter(request, response);
	}
}
