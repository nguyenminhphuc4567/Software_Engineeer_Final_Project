package com.fitness.fitness_backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.fitness.fitness_backend.dto.request.LoginRequest;
import com.fitness.fitness_backend.dto.request.RegisterRequest;
import com.fitness.fitness_backend.dto.response.AuthResponse;
import com.fitness.fitness_backend.dto.response.UserDto;
import com.fitness.fitness_backend.exception.ApiException;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository;
import com.fitness.fitness_backend.repository.jdbc.AccountJdbcRepository.AccountRow;
import com.fitness.fitness_backend.security.LoginThrottle;
import com.fitness.fitness_backend.security.TokenCodec;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-09T00:00:00Z");
    private static final String EMAIL = "member@fithub.vn";

    @Mock AccountJdbcRepository accounts;

    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private TokenCodec tokens;
    private AuthService service;

    @BeforeEach
    void setUp() {
        tokens = new TokenCodec("0123456789abcdef0123456789abcdef", 3600, clock);
        service = new AuthService(accounts, encoder, tokens, new LoginThrottle(3, 900, clock), clock);
    }

    // ---------- helper ----------

    private AccountRow account(String status) {
        return new AccountRow(1L, EMAIL, "0912345678", encoder.encode("Password1"), "MEMBER", status);
    }

    private UserDto profile() {
        return new UserDto(1L, EMAIL, "0912345678", "MEMBER", "ACTIVE", "Hội viên A", null, null, null, null);
    }

    private void assertStatus(ThrowingCallable call, HttpStatus expected) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.getStatus()).isEqualTo(expected));
    }

    // ---------- đăng nhập ----------

    @Test
    void loginByEmailSucceedsAndNormalizesEmail() {
        when(accounts.findByEmail(EMAIL)).thenReturn(Optional.of(account("ACTIVE")));
        when(accounts.findProfile(1L)).thenReturn(Optional.of(profile()));

        AuthResponse res = service.login(new LoginRequest("  Member@FitHub.vn ", "Password1"));

        assertThat(res.user().id()).isEqualTo(1L);
        assertThat(res.expiresAt()).isEqualTo(NOW.plusSeconds(3600));
        TokenCodec.Verified v = tokens.verify(res.token()).orElseThrow();
        assertThat(v.accountId()).isEqualTo(1L);
        assertThat(v.role()).isEqualTo("MEMBER");
    }

    @Test
    void loginByPhoneSucceeds() {
        when(accounts.findByPhone("0912345678")).thenReturn(Optional.of(account("ACTIVE")));
        when(accounts.findProfile(1L)).thenReturn(Optional.of(profile()));

        AuthResponse res = service.login(new LoginRequest("0912345678", "Password1"));

        assertThat(res.token()).isNotBlank();
    }

    @Test
    void wrongPasswordGivesGenericUnauthorized() {
        when(accounts.findByEmail(EMAIL)).thenReturn(Optional.of(account("ACTIVE")));

        assertThatThrownBy(() -> service.login(new LoginRequest(EMAIL, "Wrong123")))
                .isInstanceOfSatisfying(ApiException.class, e -> {
                    assertThat(e.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(e.getMessage()).isEqualTo(AuthService.INVALID_CREDENTIALS);
                });
    }

    @Test
    void unknownEmailGivesSameMessageAsWrongPassword() {
        // findByEmail mặc định trả Optional.empty()
        assertThatThrownBy(() -> service.login(new LoginRequest("nobody@fithub.vn", "Password1")))
                .isInstanceOfSatisfying(ApiException.class, e -> {
                    assertThat(e.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(e.getMessage()).isEqualTo(AuthService.INVALID_CREDENTIALS); // không lộ email có tồn tại
                });
    }

    @Test
    void blockedAfterThreeWrongAttemptsEvenWithCorrectPassword() {
        when(accounts.findByEmail(EMAIL)).thenReturn(Optional.of(account("ACTIVE")));
        LoginRequest bad = new LoginRequest(EMAIL, "Wrong123");

        for (int i = 0; i < 3; i++) {
            assertStatus(() -> service.login(bad), HttpStatus.UNAUTHORIZED);
        }
        assertStatus(() -> service.login(new LoginRequest(EMAIL, "Password1")), HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    void successfulLoginResetsFailureCounter() {
        when(accounts.findByEmail(EMAIL)).thenReturn(Optional.of(account("ACTIVE")));
        when(accounts.findProfile(1L)).thenReturn(Optional.of(profile()));
        LoginRequest bad = new LoginRequest(EMAIL, "Wrong123");

        assertStatus(() -> service.login(bad), HttpStatus.UNAUTHORIZED);
        assertStatus(() -> service.login(bad), HttpStatus.UNAUTHORIZED);
        service.login(new LoginRequest(EMAIL, "Password1"));            // đúng: xóa bộ đếm

        for (int i = 0; i < 3; i++) {                                    // 3 lần sai tiếp theo vẫn là 401
            assertStatus(() -> service.login(bad), HttpStatus.UNAUTHORIZED);
        }
    }

    @Test
    void lockedAccountIsForbidden() {
        when(accounts.findByEmail(EMAIL)).thenReturn(Optional.of(account("LOCKED")));
        assertStatus(() -> service.login(new LoginRequest(EMAIL, "Password1")), HttpStatus.FORBIDDEN);
    }

    @Test
    void notActivatedAccountIsForbidden() {
        when(accounts.findByEmail(EMAIL)).thenReturn(Optional.of(account("PENDING_VERIFICATION")));
        assertStatus(() -> service.login(new LoginRequest(EMAIL, "Password1")), HttpStatus.FORBIDDEN);
    }

    @Test
    void missingFieldsGiveBadRequest() {
        assertStatus(() -> service.login(null), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.login(new LoginRequest(null, "Password1")), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.login(new LoginRequest("   ", "Password1")), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.login(new LoginRequest(EMAIL, null)), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.login(new LoginRequest(EMAIL, "")), HttpStatus.BAD_REQUEST);
    }

    @Test
    void oversizedInputGivesUnauthorizedWithoutTouchingDatabase() {
        assertStatus(() -> service.login(new LoginRequest("a".repeat(256), "Password1")), HttpStatus.UNAUTHORIZED);
        assertStatus(() -> service.login(new LoginRequest(EMAIL, "P1".repeat(101))), HttpStatus.UNAUTHORIZED);
        verify(accounts, never()).findByEmail(anyString());
    }

    // ---------- đăng ký ----------

    @Test
    void registerRejectsInvalidInputWithFieldErrors() {
        RegisterRequest req = new RegisterRequest("A", "123", "bad", "weak");

        assertThatThrownBy(() -> service.register(req)).isInstanceOfSatisfying(ApiException.class, e -> {
            assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(e.getFieldErrors()).containsKeys("fullName", "phone", "email", "password");
        });
        verify(accounts, never()).insertAccount(any(), any(), any(), any());
    }

    @Test
    void registerRejectsDuplicateEmailWithConflict() {
        when(accounts.existsByEmail("new@fithub.vn")).thenReturn(true);
        RegisterRequest req = new RegisterRequest("Nguyễn Văn A", "0912345678", "New@FitHub.vn", "Password1");

        assertThatThrownBy(() -> service.register(req)).isInstanceOfSatisfying(ApiException.class, e -> {
            assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT);
            assertThat(e.getFieldErrors()).containsKey("email");
        });
        verify(accounts, never()).insertAccount(any(), any(), any(), any());
    }

    @Test
    void registerCreatesMemberWithHashedPassword() {
        when(accounts.insertAccount(eq("new@fithub.vn"), eq("0912345678"), anyString(), eq("MEMBER"))).thenReturn(7L);
        when(accounts.findProfile(7L)).thenReturn(Optional.of(
                new UserDto(7L, "new@fithub.vn", "0912345678", "MEMBER", "ACTIVE", "Nguyễn Văn A", null, null, null, null)));

        UserDto user = service.register(
                new RegisterRequest("  Nguyễn   Văn A ", "0912345678", "New@FitHub.vn", "Password1"));

        assertThat(user.id()).isEqualTo(7L);
        ArgumentCaptor<String> hash = ArgumentCaptor.forClass(String.class);
        verify(accounts).insertAccount(eq("new@fithub.vn"), eq("0912345678"), hash.capture(), eq("MEMBER"));
        assertThat(hash.getValue()).isNotEqualTo("Password1");                       // không lưu mật khẩu thô
        assertThat(encoder.matches("Password1", hash.getValue())).isTrue();
        verify(accounts).insertMemberProfile(7L, "Nguyễn Văn A");                    // tên đã chuẩn hóa
    }
}