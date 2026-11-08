package com.fitness.fitness_backend.dto.response;

public record RegisterMembershipResponse(MembershipDto membership, PurchaseDto purchase, boolean extended) {
}
