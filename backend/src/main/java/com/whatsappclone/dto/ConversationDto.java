package com.whatsappclone.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ConversationDto(
        UUID id,
        String type,
        String title,
        String avatar,
        boolean online,
        Instant lastSeen,
        MessageDto lastMessage,
        int unreadCount,
        boolean pinned,
        UserDto otherUser
) {}
