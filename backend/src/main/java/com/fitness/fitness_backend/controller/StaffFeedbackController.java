package com.fitness.fitness_backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.response.FeedbackThreadSummaryDto;
import com.fitness.fitness_backend.entity.FeedbackMessage;
import com.fitness.fitness_backend.security.AuthPrincipal;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.FeedbackService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/staff/feedback")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
@RequiredArgsConstructor
public class StaffFeedbackController {

	private final FeedbackService feedbackService;

	@GetMapping("/threads")
	public ResponseEntity<List<FeedbackThreadSummaryDto>> getThreads(
			@RequestParam(defaultValue = "MEMBER") String role) {
		return ResponseEntity.ok(feedbackService.getThreadsByRole(role));
	}

	@GetMapping("/threads/{accountId}/messages")
	public ResponseEntity<List<FeedbackMessage>> getThreadMessages(
			@PathVariable Long accountId) {
		return ResponseEntity.ok(feedbackService.getThreadMessages(accountId));
	}

	@PostMapping("/threads/{accountId}/messages")
	public ResponseEntity<FeedbackMessage> replyMessage(
			@PathVariable Long accountId,
			@RequestBody Map<String, String> body) {
		AuthPrincipal staff = CurrentUser.require();
		String content = body.get("content");
		return ResponseEntity.ok(feedbackService.sendStaffReply(accountId, staff.accountId(), staff.role(), content));
	}
}
