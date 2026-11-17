package com.fitness.fitness_backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.entity.FeedbackMessage;
import com.fitness.fitness_backend.security.AuthPrincipal;
import com.fitness.fitness_backend.security.CurrentUser;
import com.fitness.fitness_backend.service.FeedbackService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/feedback")
@RequiredArgsConstructor
public class FeedbackController {

	private final FeedbackService feedbackService;

	@GetMapping("/messages")
	public ResponseEntity<List<FeedbackMessage>> getMyMessages() {
		AuthPrincipal user = CurrentUser.require();
		return ResponseEntity.ok(feedbackService.getMessagesForCurrentUser(user.accountId()));
	}

	@PostMapping("/messages")
	public ResponseEntity<FeedbackMessage> sendMessage(@RequestBody Map<String, String> body) {
		AuthPrincipal user = CurrentUser.require();
		String content = body.get("content");
		return ResponseEntity.ok(feedbackService.sendUserMessage(user.accountId(), user.role(), content));
	}
}
